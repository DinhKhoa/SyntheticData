"""
services/model_service.py — Load va su dung CTAB-GAN+ model.

Model file: storage/models/ctabgan_model.pkl
Model class: CTABGAN (tu model/ctabgan.py)
Ham generate goc: model.generate_samples(n_samples) -> DataFrame
"""

import sys
import os
import pickle
import logging

logger = logging.getLogger("uvicorn.error")

# Them duong dan goc vao sys.path de import duoc module model (CTAB-GAN-Plus-main)
# Cau truc: root/backend/services/model_service.py -> root la ../../
ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, ROOT_DIR)

# Duong dan toi file model pkl
MODEL_PATH = os.path.join(ROOT_DIR, "storage", "models", "ctabgan_model.pkl")

# Model instance — load 1 lan khi module duoc import
_model = None


def _load_model():
    """Load model tu file pkl. Goi 1 lan khi module duoc import."""
    global _model

    if not os.path.exists(MODEL_PATH):
        logger.warning(f"Model file not found: {MODEL_PATH}. Please train model first.")
        _model = None
        return

    try:
        with open(MODEL_PATH, "rb") as f:
            _model = pickle.load(f)
        logger.info(f"CTAB-GAN+ model loaded from: {MODEL_PATH}")
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        _model = None


# Auto-load khi module duoc import lan dau
_load_model()


def is_model_loaded() -> bool:
    """Kiem tra model da duoc load chua."""
    return _model is not None


def generate(n_samples: int) -> list:
    """
    Sinh du lieu tong hop bang CTAB-GAN+.

    Goi ham goc: model.generate_samples(n_samples)
    Ket qua tra ve: list[dict] (da convert tu DataFrame)

    Raises:
        RuntimeError: neu model chua duoc load.
    """
    if _model is None:
        raise RuntimeError("Model chua duoc train. Vui long train model truoc.")

    logger.info(f"Generating {n_samples} synthetic samples...")

    # Goi dung ham generate goc cua CTABGAN class
    df_generated = _model.generate_samples(n_samples)

    # Convert DataFrame -> list[dict] de serialize JSON
    result = df_generated.to_dict(orient="records")

    logger.info(f"Generated {len(result)} samples successfully.")
    return result
