"""Authentication routes."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from core.database import get_db
from core.security import create_access_token, hash_password, verify_password
from models.user import User
from schemas.auth import TokenResponse, UserLogin, UserRegister, SellerRegister, UserResponse

router = APIRouter()


@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(user_data: UserRegister, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(User.username == user_data.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")

    user = User(
        email=user_data.email,
        username=user_data.username,
        full_name=user_data.full_name,
        hashed_password=hash_password(user_data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Account is deactivated")

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(lambda: None)):
    from core.security import get_current_user
    return current_user


@router.post("/register-seller", response_model=TokenResponse, status_code=201)
async def register_seller(seller_data: SellerRegister, db: Session = Depends(get_db)):
    """Register a new seller account."""
    if db.query(User).filter(User.email == seller_data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(User).filter(User.username == seller_data.username).first():
        raise HTTPException(status_code=400, detail="Username already taken")

    user = User(
        email=seller_data.email,
        username=seller_data.username,
        full_name=seller_data.full_name,
        hashed_password=hash_password(seller_data.password),
        role="seller",
        business_name=seller_data.business_name,
        business_description=seller_data.business_description,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))


@router.post("/demo-login", response_model=TokenResponse)
async def demo_login(role: str = "customer", db: Session = Depends(get_db)):
    """Demo login for dissertation showcase."""
    # Seller demo → GameZone Pro
    DEMO_EMAILS = {
        "seller":   "gamezone@shopieee.com",
        "customer": "demo_customer@shopai.com",
        "admin":    "demo_admin@shopai.com",
    }
    email = DEMO_EMAILS.get(role, f"demo_{role}@shopai.com")
    user = db.query(User).filter(User.email == email).first()
    if not user:
        defaults = {
            "customer": {"full_name": "Demo Customer", "business_name": None},
            "seller":   {"full_name": "GameZone Pro",  "business_name": "GameZone Pro"},
            "admin":    {"full_name": "Admin User",     "business_name": None},
        }.get(role, {"full_name": f"Demo {role.capitalize()}", "business_name": None})
        user = User(
            email=email,
            username=f"demo_{role}",
            full_name=defaults["full_name"],
            hashed_password=hash_password("demo123"),
            role=role if role in ["customer", "seller", "admin"] else "customer",
            business_name=defaults["business_name"],
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserResponse.model_validate(user))
