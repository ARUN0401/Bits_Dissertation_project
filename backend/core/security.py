"""
Authentication and authorization utilities.

JWT-based security with role-based access control (RBAC).
Three roles are supported:
  - customer  : can browse, search, order, and chat
  - seller    : customer permissions + product management + analytics
  - admin     : full platform access including all agent controls

Token format:  {"sub": "<user_id>", "role": "<role>", "exp": <timestamp>}
Algorithm:     HS256 (configurable in settings)
Token expiry:  ACCESS_TOKEN_EXPIRE_MINUTES (default 30 min, see config.py)
"""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from core.config import settings
from core.database import get_db

# Password hashing — sha256_crypt as primary, bcrypt as fallback for legacy hashes
pwd_context = CryptContext(schemes=["sha256_crypt", "bcrypt"], deprecated="auto")

# Bearer token extractor — reads the Authorization: Bearer <token> header
security = HTTPBearer()


def hash_password(password: str) -> str:
    """Hash a plaintext password using the configured hashing scheme."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against its stored hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Create a signed JWT access token.

    Args:
        data: Payload dict — must include "sub" (user ID) and "role".
        expires_delta: Custom expiry. Defaults to ACCESS_TOKEN_EXPIRE_MINUTES.

    Returns:
        Signed JWT string.
    """
    to_encode = data.copy()
    expire = datetime.utcnow() + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    """
    Decode and validate a JWT token.

    Raises:
        HTTPException 401 if the token is invalid, expired, or tampered.
    """
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    """
    FastAPI dependency — resolves the authenticated user from the Bearer token.
    Use on any route that requires a logged-in user (any role).
    """
    from models.user import User

    payload = decode_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


async def get_current_admin(current_user=Depends(get_current_user)):
    """
    FastAPI dependency — requires the authenticated user to have the 'admin' role.
    Raises HTTP 403 if the user is a customer or seller.
    """
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


async def get_current_seller(current_user=Depends(get_current_user)):
    """
    FastAPI dependency — requires 'seller' or 'admin' role.
    Sellers can manage their own products and view their analytics.
    Admins can access all seller routes for oversight.
    """
    if current_user.role not in ("seller", "admin"):
        raise HTTPException(status_code=403, detail="Seller access required")
    return current_user
