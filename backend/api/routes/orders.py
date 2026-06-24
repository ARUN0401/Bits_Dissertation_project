"""Order management routes."""

import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.database import get_db
from core.security import get_current_user
from models.order import CartItem, Order, OrderItem
from models.product import Product
from models.user import User

router = APIRouter()


class CheckoutRequest(BaseModel):
    shipping_address: str
    payment_method: str = "demo"


@router.post("/checkout")
async def checkout(
    request: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart_items = db.query(CartItem).filter(CartItem.user_id == current_user.id).all()
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    total = 0
    order_items = []
    for item in cart_items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product:
            subtotal = product.price * item.quantity
            total += subtotal
            order_items.append((item.product_id, item.quantity, product.price, subtotal))

    order = Order(
        user_id=current_user.id,
        order_number=f"ORD-{uuid.uuid4().hex[:8].upper()}",
        total_amount=total,
        shipping_address=request.shipping_address,
        payment_method=request.payment_method,
        status="confirmed",
        payment_status="paid",
    )
    db.add(order)
    db.flush()

    for prod_id, qty, unit_price, total_price in order_items:
        db.add(OrderItem(
            order_id=order.id,
            product_id=prod_id,
            quantity=qty,
            unit_price=unit_price,
            total_price=total_price,
        ))

    # Track purchase behavior
    from models.analytics import UserBehavior
    for item in cart_items:
        db.add(UserBehavior(
            user_id=current_user.id,
            product_id=item.product_id,
            action="purchase",
        ))

    # Clear cart
    db.query(CartItem).filter(CartItem.user_id == current_user.id).delete()
    db.commit()
    db.refresh(order)

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "total": total,
        "status": order.status,
        "message": "Order placed successfully!",
    }


@router.get("/my-orders")
async def get_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return {"orders": [
        {
            "id": o.id,
            "order_number": o.order_number,
            "status": o.status,
            "total": o.total_amount,
            "created_at": o.created_at.isoformat(),
        }
        for o in orders
    ]}
