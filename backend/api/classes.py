"""
api/classes.py — API quản lý lớp học phần.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User, Course, Student, Grade
from schemas import CourseOut, StudentWithGrade, PaginatedCourseResponse
from api.auth import get_current_user

router = APIRouter(prefix="/api/classes", tags=["Classes"])


@router.get("", response_model=PaginatedCourseResponse)
def get_my_classes(
    page: int = 1,
    limit: int = 10,
    search: str = "",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Lấy danh sách lớp học phần của giảng viên đang đăng nhập (có phân trang & tìm kiếm).
    """
    query = db.query(Course)

    if current_user.role != "admin":
        query = query.filter(Course.giang_vien_id == current_user.id)

    if search:
        query = query.filter(
            (Course.ma_lop_hp.ilike(f"%{search}%"))
            | (Course.ten_mon_hoc.ilike(f"%{search}%"))
        )

    total = query.count()
    pages = (total + limit - 1) // limit

    courses = query.offset((page - 1) * limit).limit(limit).all()

    return {"items": courses, "total": total, "page": page, "pages": pages}


@router.get("/{class_id}/students", response_model=List[StudentWithGrade])
def get_class_students(
    class_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Lấy danh sách sinh viên + điểm hiện tại của 1 lớp học phần.
    Giảng viên chỉ xem được lớp của mình.
    """
    # Kiểm tra lớp tồn tại
    course = db.query(Course).filter(Course.id == class_id).first()
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Khong tim thay lop hoc phan",
        )

    # Kiểm tra quyền: giảng viên chỉ xem lớp mình dạy
    if current_user.role != "admin" and course.giang_vien_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ban khong co quyen xem lop nay",
        )

    # Lấy tất cả sinh viên có điểm trong lớp này (LEFT JOIN)
    results = (
        db.query(Student, Grade)
        .outerjoin(
            Grade, (Grade.student_id == Student.id) & (Grade.course_id == class_id)
        )
        .filter(Grade.course_id == class_id)
        .order_by(Student.ma_sv)
        .all()
    )

    students_out = []
    for student, grade in results:
        students_out.append(
            StudentWithGrade(
                id=student.id,
                ma_sv=student.ma_sv,
                ho_ten=student.ho_ten,
                lop=student.lop,
                diem_tp1=grade.diem_tp1 if grade else None,
                diem_tp2=grade.diem_tp2 if grade else None,
                diem_tp3=grade.diem_tp3 if grade else None,
                diem_tb=grade.diem_tb if grade else None,
                thang_diem_4=grade.thang_diem_4 if grade else None,
            )
        )

    return students_out
