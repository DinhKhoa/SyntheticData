"""
api/auth.py — Xac thuc nguoi dung (Login + JWT).
Dung bcrypt truc tiep (khong dung passlib vi khong tuong thich bcrypt 5.x).
"""

import os
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from jose import JWTError, jwt
import bcrypt
from fastapi.security import OAuth2PasswordBearer
from dotenv import load_dotenv

from database import get_db
from models import User
from schemas import LoginRequest, LoginResponse, TokenData

# Load bien moi truong
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".env"))

SECRET_KEY = os.getenv("SECRET_KEY", "fallback-secret-key-change-me")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))

# OAuth2 scheme
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """So sanh mat khau goc voi mat khau da hash."""
    return bcrypt.checkpw(
        plain_password.encode("utf-8"),
        hashed_password.encode("utf-8"),
    )


def hash_password(password: str) -> str:
    """Hash mat khau bang bcrypt."""
    return bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt(),
    ).decode("utf-8")


def create_access_token(data: dict, expires_delta: timedelta | None = None) -> str:
    """Tao JWT access token."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    """Dependency: xac thuc token va tra ve user hien tai."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token khong hop le hoac da het han",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: int = payload.get("user_id")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception
    return user


# ──────────────── Endpoints ────────────────

@router.post("/login", response_model=LoginResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    """
    Dang nhap bang username/password.
    Tra ve JWT access token neu thanh cong.
    """
    # Tim user theo username
    user = db.query(User).filter(User.username == body.username).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sai ten dang nhap hoac mat khau",
        )

    # Kiem tra mat khau
    if not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sai ten dang nhap hoac mat khau",
        )

    # Tao token
    access_token = create_access_token(
        data={"user_id": user.id, "username": user.username, "role": user.role}
    )

    return LoginResponse(
        access_token=access_token,
        ho_ten=user.ho_ten,
    )
