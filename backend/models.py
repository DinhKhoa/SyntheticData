"""
models.py — Định nghĩa các bảng trong database.
Bảng: users, courses, students, grades
"""

from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    """Bảng người dùng (admin / giảng viên)."""
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    ho_ten = Column(String(100), nullable=False)
    role = Column(String(20), nullable=False, default="giang_vien")  # admin | giang_vien

    # Quan hệ: 1 giảng viên -> nhiều lớp học phần
    courses = relationship("Course", back_populates="giang_vien")


class Course(Base):
    """Bảng lớp học phần."""
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ma_lop_hp = Column(String(50), nullable=False, index=True)
    ten_mon_hoc = Column(String(200), nullable=False)
    nhom = Column(String(20), nullable=True)
    so_tin_chi = Column(Integer, default=0)
    so_sv = Column(Integer, default=0)
    giang_vien_id = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Quan hệ
    giang_vien = relationship("User", back_populates="courses")
    grades = relationship("Grade", back_populates="course")


class Student(Base):
    """Bảng sinh viên."""
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    ma_sv = Column(String(20), unique=True, nullable=False, index=True)
    ho_ten = Column(String(100), nullable=False)
    lop = Column(String(20), nullable=True)

    # Quan hệ
    grades = relationship("Grade", back_populates="student")


class Grade(Base):
    """Bảng điểm sinh viên theo từng lớp học phần."""
    __tablename__ = "grades"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    diem_tp1 = Column(Float, nullable=True)
    diem_tp2 = Column(Float, nullable=True)
    diem_tp3 = Column(Float, nullable=True)
    diem_tb = Column(Float, nullable=True)
    thang_diem_4 = Column(Float, nullable=True)

    # Quan hệ
    student = relationship("Student", back_populates="grades")
    course = relationship("Course", back_populates="grades")
