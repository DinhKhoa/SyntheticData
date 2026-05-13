"""
database.py — Cấu hình kết nối SQLite với SQLAlchemy.
Database file nằm tại storage/database.db (cùng cấp với thư mục backend).
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Đường dẫn tuyệt đối tới file database
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(BASE_DIR, "storage", "database_v4.db")

# Đảm bảo thư mục storage tồn tại
os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)

# Tạo engine SQLite — check_same_thread=False cho phép dùng đa luồng
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class cho tất cả models
Base = declarative_base()


def get_db():
    """Dependency: tạo và đóng DB session cho mỗi request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
