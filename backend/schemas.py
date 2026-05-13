"""
schemas.py — Pydantic schemas cho request/response validation.
"""

from typing import List, Optional
from pydantic import BaseModel


# ──────────────── Auth ────────────────

class LoginRequest(BaseModel):
    """Body cho POST /api/auth/login"""
    username: str
    password: str


class LoginResponse(BaseModel):
    """Response từ POST /api/auth/login"""
    access_token: str
    token_type: str = "bearer"
    ho_ten: str


class TokenData(BaseModel):
    """Dữ liệu được encode trong JWT token."""
    user_id: int
    username: str
    role: str


# ──────────────── Course ────────────────

class CourseOut(BaseModel):
    """Response cho thông tin lớp học phần."""
    id: int
    ma_lop_hp: str
    ten_mon_hoc: str
    nhom: Optional[str] = None
    so_tin_chi: int
    so_sv: int

    model_config = {"from_attributes": True}


class PaginatedCourseResponse(BaseModel):
    """Response phân trang cho danh sách lớp."""
    items: List[CourseOut]
    total: int
    page: int
    pages: int


# ──────────────── Student + Grade ────────────────

class GradeInfo(BaseModel):
    """Thông tin điểm của 1 sinh viên."""
    diem_tp1: Optional[float] = None
    diem_tp2: Optional[float] = None
    diem_tp3: Optional[float] = None
    diem_tb: Optional[float] = None
    thang_diem_4: Optional[float] = None


class StudentWithGrade(BaseModel):
    """Response cho sinh viên kèm điểm."""
    id: int
    ma_sv: str
    ho_ten: str
    lop: Optional[str] = None
    diem_tp1: Optional[float] = None
    diem_tp2: Optional[float] = None
    diem_tp3: Optional[float] = None
    diem_tb: Optional[float] = None
    thang_diem_4: Optional[float] = None


# ──────────────── Grade Input ────────────────

class GradeInput(BaseModel):
    """Điểm của 1 sinh viên trong request POST /api/grades."""
    student_id: int
    diem_tp1: Optional[float] = None
    diem_tp2: Optional[float] = None
    diem_tp3: Optional[float] = None
    diem_tb: Optional[float] = None
    thang_diem_4: Optional[float] = None


class GradesBulkRequest(BaseModel):
    """Body cho POST /api/grades — cập nhật điểm hàng loạt."""
    course_id: int
    grades: List[GradeInput]


class GradesBulkResponse(BaseModel):
    """Response từ POST /api/grades."""
    message: str
    updated: int
    created: int


# ──────────────── Generate ────────────────

class GenerateRequest(BaseModel):
    """Body cho POST /api/generate."""
    n_samples: int = 0
    course_id: int
    preview_only: bool = False


class GenerateResponse(BaseModel):
    """Response tu POST /api/generate."""
    message: str
    n_samples: int
    data: list


class ModelStatusResponse(BaseModel):
    """Response tu GET /api/model/status."""
    loaded: bool
