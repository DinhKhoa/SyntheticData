import sys
import os
import pandas as pd
import pickle

# Them duong dan goc vao sys.path de import duoc module model
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../../")))

from model.ctabgan import CTABGAN

def train_and_save():
    # 1. Load du lieu
    data_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../diem_sv_clean.csv"))
    if not os.path.exists(data_path):
        # Tranh in ky tu dac biet de khong bi loi encoding tren terminal
        print("Error: Data file not found at project root.")
        return

    df = pd.read_csv(data_path)
    
    # Tien xu ly nhe
    # Tim cot 'Điểm Tp1' (co the co unicode)
    tp1_col = next((c for c in df.columns if 'Tp1' in c), None)
    tp2_col = next((c for c in df.columns if 'Tp2' in c), None)
    
    if tp1_col:
        df[tp1_col] = pd.to_numeric(df[tp1_col], errors='coerce')
    if tp2_col:
        df[tp2_col] = pd.to_numeric(df[tp2_col], errors='coerce')
        
    df = df.fillna(0)

    categorical_columns = [
        "Ngành", "Lớp", "Mã học phần", "Tên học phần", "Lớp học phần"
    ]

    ctabgan = CTABGAN(
        df=df,
        categorical_columns=categorical_columns,
        epochs=1,
        batch_size=500
    )

    print("--- Start Training (1 Epoch Test) ---")
    ctabgan.fit()

    save_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../storage/models/ctabgan_model.pkl"))
    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    
    with open(save_path, "wb") as f:
        pickle.dump(ctabgan, f)
    
    print(f"Success: Saved model to storage/models/ctabgan_model.pkl")

if __name__ == "__main__":
    train_and_save()
