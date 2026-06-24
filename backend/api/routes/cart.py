"""Shopping cart routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.database import get_db
from core.security import get_current_user
from models.order import CartItem
from models.product import Product
from models.user import User

router = APIRouter()


class AddToCartRequest(BaseModel):
    product_id: int
    quantity: int = 1


@router.get("")
async def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    cart_data = []
    total = 0
    for item in items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product:
            subtotal = product.price * item.quantity
            total += subtotal
            cart_data.append({
                "cart_item_id": item.id,
                "product": {
                    "id": product.id,
                    "name": product.name,
                    "brand": product.brand,
                    "price": product.price,
                    "image_url": product.image_url,
                    "category": product.category,
                },
                "quantity": item.quantity,
                "subtotal": subtotal,
            })
    return {"items": cart_data, "total": total, "item_count": len(cart_data)}


@router.post("/add")
async def add_to_cart(
    request: AddToCartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(Product.id == request.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    existing = db.query(CartItem).filter(
        CartItem.user_id == current_user.id,
        CartItem.product_id == request.product_id,
    ).first()

    if existing:
        existing.quantity += request.quantity
    else:
        cart_item = CartItem(
            user_id=current_user.id,
            product_id=request.product_id,
            quantity=request.quantity,
        )
        db.add(cart_item)

    # Track behavior
    from models.analytics import UserBehavior
    behavior = UserBehavior(
        user_id=current_user.id,
        product_id=request.product_id,
        action="add_to_cart",
    )
    db.add(behavior)
    db.commit()
    return {"message": "Added to cart", "product_id": request.product_id}


class UpdateCartRequest(BaseModel):
    quantity: int


@router.put("/{cart_item_id}")
async def update_cart_item(
    cart_item_id: int,
    request: UpdateCartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(CartItem).filter(
        CartItem.id == cart_item_id,
        CartItem.user_id == current_user.id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    if request.quantity <= 0:
        db.delete(item)
    else:
        item.quantity = request.quantity
    db.commit()
    return {"message": "Cart updated", "quantity": request.quantity}


@router.delete("/{cart_item_id}")
async def remove_from_cart(
    cart_item_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(CartItem).filter(
        CartItem.id == cart_item_id,
        CartItem.user_id == current_user.id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    db.delete(item)
    db.commit()
    return {"message": "Removed from cart"}


@router.delete("")
async def clear_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(CartItem).filter(CartItem.user_id == current_user.id).delete()
    db.commit()
    return {"message": "Cart cleared"}
