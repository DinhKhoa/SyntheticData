"""
api/grades.py — API nhập/cập nhật điểm sinh viên.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User, Course, Grade
from schemas import GradesBulkRequest, GradesBulkResponse
from api.auth import get_current_user

router = APIRouter(prefix="/api/grades", tags=["Grades"])


@router.post("", response_model=GradesBulkResponse)
def upsert_grades(
    body: GradesBulkRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Tạo mới hoặc cập nhật điểm sinh viên (upsert).
    Nếu grade đã tồn tại (theo student_id + course_id) → cập nhật.
    Nếu chưa có → tạo mới.
    """
    # Kiểm tra lớp tồn tại
    course = db.query(Course).filter(Course.id == body.course_id).first()
    if not course:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Khong tim thay lop hoc phan",
        )

    # Kiểm tra quyền
    if current_user.role != "admin" and course.giang_vien_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ban khong co quyen chinh sua diem lop nay",
        )

    created_count = 0
    updated_count = 0

    for g in body.grades:
        # Tìm grade hiện có
        existing = (
            db.query(Grade)
            .filter(Grade.student_id == g.student_id, Grade.course_id == body.course_id)
            .first()
        )

        # Tự động tính toán Điểm TB và Thang 4 dựa trên TP1, TP2, TP3
        tp1 = g.diem_tp1 if g.diem_tp1 is not None else 0
        tp2 = g.diem_tp2 if g.diem_tp2 is not None else 0
        tp3 = g.diem_tp3 if g.diem_tp3 is not None else 0
        
        # Công thức: 20% - 30% - 50%
        diem_tb = round((tp1 * 0.2 + tp2 * 0.3 + tp3 * 0.5), 1)
        
        # Quy đổi thang 4
        t4 = 0.0
        if diem_tb >= 8.5: t4 = 4.0
        elif diem_tb >= 8.0: t4 = 3.5
        elif diem_tb >= 7.0: t4 = 3.0
        elif diem_tb >= 6.5: t4 = 2.5
        elif diem_tb >= 5.5: t4 = 2.0
        elif diem_tb >= 5.0: t4 = 1.5
        elif diem_tb >= 4.0: t4 = 1.0
        else: t4 = 0.0

        if existing:
            # Cập nhật điểm hiện có
            existing.diem_tp1 = g.diem_tp1
            existing.diem_tp2 = g.diem_tp2
            existing.diem_tp3 = g.diem_tp3
            existing.diem_tb = diem_tb
            existing.thang_diem_4 = t4
            updated_count += 1
        else:
            # Tạo grade mới
            new_grade = Grade(
                student_id=g.student_id,
                course_id=body.course_id,
                diem_tp1=g.diem_tp1,
                diem_tp2=g.diem_tp2,
                diem_tp3=g.diem_tp3,
                diem_tb=diem_tb,
                thang_diem_4=t4,
            )
            db.add(new_grade)
            created_count += 1

    db.commit()

    return GradesBulkResponse(
        message="Cap nhat diem thanh cong",
        updated=updated_count,
        created=created_count,
    )
