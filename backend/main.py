"""
main.py — Entry point cho FastAPI backend.
Khoi tao app, dang ky routers, tao bang + seed data khi chay lan dau.

Chay: cd backend && uvicorn main:app --reload --port 8000
"""

import os
import sys
import logging
from contextlib import asynccontextmanager

# Thêm thư mục backend vào sys.path (để import models, database, v.v.)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from database import engine, Base, SessionLocal
from models import User, Course, Student, Grade

# Load biến môi trường
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

# Logger — tránh lỗi encoding trên Windows console
logger = logging.getLogger("uvicorn.error")


# ──────────────── Seed data ────────────────

def generate_vn_name():
    import random
    ho = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Phan", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"]
    dem_nam = ["Văn", "Hữu", "Đức", "Thành", "Minh", "Quang", "Hải", "Anh", "Bảo", "Công", "Duy"]
    dem_nu = ["Thị", "Ngọc", "Diệu", "Quỳnh", "Mai", "Phương", "Linh", "Hương", "Kim", "Trà"]
    ten_nam = ["Anh", "Bình", "Cường", "Dũng", "Duy", "Giang", "Hải", "Hiếu", "Hoàng", "Huy", "Hùng", "Khoa", "Lâm", "Long", "Minh", "Nam", "Nghĩa", "Phong", "Quân", "Quang", "Quốc", "Sơn", "Thái", "Thành", "Thiên", "Thịnh", "Tiến", "Trung", "Tuấn", "Tùng", "Việt", "Vinh"]
    ten_nu = ["Anh", "Chi", "Diệp", "Dung", "Hà", "Hoa", "Hương", "Hạnh", "Huyền", "Lan", "Linh", "Liên", "Mai", "Ngọc", "Nga", "Nhi", "Nhung", "Oanh", "Phương", "Quỳnh", "Thảo", "Trang", "Trâm", "Tuyết", "Vy", "Yến"]
    
    if random.random() > 0.5:
        return f"{random.choice(ho)} {random.choice(dem_nam)} {random.choice(ten_nam)}"
    else:
        return f"{random.choice(ho)} {random.choice(dem_nu)} {random.choice(ten_nu)}"

def seed_database():
    """
    Seed toan bo du lieu tu file CSV diem_sv_clean.csv
    """
    from api.auth import hash_password
    import csv
    import os

    db = SessionLocal()
    try:
        # Kiem tra neu da co du lieu thi thoi
        if db.query(User).filter(User.username == "thuthaotran@due.udn.vn").first():
            logger.info("Admin user da ton tai, bo qua seed.")
            return

        logger.info("Bat dau seed du lieu (4000+ records)...")

        # 1. Tao giang vien mac dinh
        gv = User(
            username="thuthaotran@due.udn.vn",
            password_hash=hash_password("123456"),
            ho_ten="Trần Thị Thu Thảo",
            role="giang_vien",
        )
        db.add(gv)
        db.flush()

        # 2. Doc file CSV
        csv_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "diem_sv_clean.csv")
        if not os.path.exists(csv_path):
            logger.error(f"Khong tim thay file CSV tai {csv_path}")
            return

        courses_map = {} 
        sv_count = 0

        with open(csv_path, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            # Bat dau transaction lon
            for row in reader:
                ma_lop_hp = row.get("Lớp học phần")
                if not ma_lop_hp: continue

                if ma_lop_hp not in courses_map:
                    try:
                        stc = int(row.get("Số tín chỉ", 0)) if row.get("Số tín chỉ") else 0
                    except: stc = 0
                        
                    course = Course(
                        ma_lop_hp=ma_lop_hp,
                        ten_mon_hoc=row.get("Tên học phần", "Chưa rõ"),
                        nhom=row.get("Lớp", "N/A"),
                        so_tin_chi=stc,
                        giang_vien_id=gv.id,
                        so_sv=0
                    )
                    db.add(course)
                    db.flush()
                    courses_map[ma_lop_hp] = course

                sv_count += 1
                ma_sv = f"22112150{sv_count:04d}"
                
                student = Student(
                    ma_sv=ma_sv,
                    ho_ten=generate_vn_name(),
                    lop=row.get("Lớp")
                )
                db.add(student)
                db.flush() # Bat buoc flush de lay student.id
                
                try:
                    d1 = float(row.get("Điểm Tp1", 0)) if row.get("Điểm Tp1") else 0
                    d2 = float(row.get("Điểm Tp2", 0)) if row.get("Điểm Tp2") else 0
                    d3 = float(row.get("Điểm Tp3", 0)) if row.get("Điểm Tp3") else 0
                    
                    # Tu dong tinh toan thay vi doc tu CSV
                    dtb = round((d1 * 0.2 + d2 * 0.3 + d3 * 0.5), 1)
                    
                    d4 = 0.0
                    if dtb >= 8.5: d4 = 4.0
                    elif dtb >= 8.0: d4 = 3.5
                    elif dtb >= 7.0: d4 = 3.0
                    elif dtb >= 6.5: d4 = 2.5
                    elif dtb >= 5.5: d4 = 2.0
                    elif dtb >= 5.0: d4 = 1.5
                    elif dtb >= 4.0: d4 = 1.0
                    else: d4 = 0.0
                except:
                    d1, d2, d3, dtb, d4 = 0, 0, 0, 0, 0

                grade = Grade(
                    student_id=student.id,
                    course_id=courses_map[ma_lop_hp].id,
                    diem_tp1=d1,
                    diem_tp2=d2,
                    diem_tp3=d3,
                    diem_tb=dtb,
                    thang_diem_4=d4
                )
                db.add(grade)
                courses_map[ma_lop_hp].so_sv += 1

                if sv_count % 500 == 0:
                    db.commit()
                    logger.info(f"Da seed {sv_count} sinh vien...")

        db.commit()
        logger.info(f"Seed hoan tat! Tong: {sv_count} sinh vien.")

    except Exception as e:
        db.rollback()
        logger.error(f"Loi seed: {e}")
    finally:
        db.close()


# ──────────────── Lifespan ────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Khoi tao DB + seed data khi app start."""
    logger.info("Dang khoi tao database...")
    Base.metadata.create_all(bind=engine)
    seed_database()
    logger.info("Server san sang!")
    yield


# ──────────────── Khởi tạo FastAPI app ────────────────

app = FastAPI(
    title="CTAB-GAN+ API",
    description="Backend API cho he thong quan ly diem dai hoc",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — cho phep tat ca origins (development)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ──────────────── Dang ky API routers ────────────────

from api.auth import router as auth_router
from api.classes import router as classes_router
from api.grades import router as grades_router
from api.generate import router as generate_router

app.include_router(auth_router)
app.include_router(classes_router)
app.include_router(grades_router)
app.include_router(generate_router)


# ──────────────── Root endpoint ────────────────

@app.get("/")
def root():
    """Health check."""
    return {"status": "ok", "message": "CTAB-GAN+ API is running"}
