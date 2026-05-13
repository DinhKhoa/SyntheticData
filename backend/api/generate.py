from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
import io
import pandas as pd
from typing import List

from models import User, Course
from database import SessionLocal
from schemas import GenerateRequest, GenerateResponse, ModelStatusResponse
from api.auth import get_current_user
from services import model_service

router = APIRouter(tags=["Generate"])


# ──────────────── Model Status ────────────────

@router.get("/api/model/status", response_model=ModelStatusResponse)
def get_model_status():
    """Kiem tra model CTAB-GAN+ da duoc load chua."""
    return ModelStatusResponse(loaded=model_service.is_model_loaded())


# ──────────────── Generate ────────────────

@router.post("/api/generate")
def generate_synthetic_data(
    body: GenerateRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Sinh du lieu tong hop bang model CTAB-GAN+.
    Tra ve file CSV hoac JSON preview.
    """
    # 1. Kiem tra model
    if not model_service.is_model_loaded():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model chua duoc train. Vui long train model truoc.",
        )

    # 2. Lay thong tin lop hoc
    db = SessionLocal()
    course = db.query(Course).filter(Course.id == body.course_id).first()
    db.close()
    
    if not course:
        raise HTTPException(status_code=404, detail="Lop hoc khong ton tai")

    # Sinh toàn bộ dữ liệu của lớp (không giới hạn 5 dòng khi preview nữa)
    n_to_gen = body.n_samples if body.n_samples > 0 else course.so_sv
    
    if n_to_gen <= 0: n_to_gen = 50

    try:
        # 3. Sinh du lieu
        data = model_service.generate(n_to_gen)
        df = pd.DataFrame(data)
        
        # Mapping lai cac cot de trung khop voi format DUE
        df['Lớp học phần'] = course.ma_lop_hp
        df['Tên học phần'] = course.ten_mon_hoc
        
        # Làm tròn điểm đến 1 chữ số thập phân
        for col in ['Điểm Tp1', 'Điểm Tp2', 'Điểm Tp3', 'Điểm TB', 'Thang điểm 4']:
            if col in df.columns:
                df[col] = df[col].astype(float).round(1)
        
        # Reorder columns cho dep
        cols = df.columns.tolist()
        preferred_order = ['Lớp học phần', 'Tên học phần']
        other_cols = [c for c in cols if c not in preferred_order]
        df = df[preferred_order + other_cols]

        if body.preview_only:
            return {
                "message": "Preview data",
                "n_samples": n_to_gen,
                "data": df.to_dict(orient="records")
            }

        # 4. Xuat file CSV (UTF-8 with BOM cho Excel)
        stream = io.BytesIO()
        df.to_csv(stream, index=False, encoding='utf-8-sig')
        stream.seek(0)

        filename = f"Synthetic_Data_{course.ma_lop_hp}.csv"
        return StreamingResponse(
            stream,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error: {str(e)}",
        )
