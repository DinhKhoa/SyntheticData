"""
CTABGAN for Student Score Dataset (Vietnamese columns)
"""

import pandas as pd
import time
from model.pipeline.data_preparation import DataPrep
from model.synthesizer.ctabgan_synthesizer import CTABGANSynthesizer
import warnings

warnings.filterwarnings("ignore")


class CTABGAN():

    def __init__(self,
                 raw_csv_path="diem_sv_clean.csv",
                 test_ratio=0.2,
                 df=None,

                 # ✅ CỘT PHÂN LOẠI (string)
                 categorical_columns=[
                     "Ngành",
                     "Lớp",
                     "Mã học phần",
                     "Tên học phần",
                     "Lớp học phần"
                 ],

                 # ✅ KHÔNG DÙNG LOG
                 log_columns=[],

                 # ✅ KHÔNG CÓ MIXED
                 mixed_columns={},

                 # ✅ CỘT SỐ LIÊN TỤC
                 general_columns=[
                     "Điểm Tp1",
                     "Điểm Tp2",
                     "Điểm Tp3",
                     "Điểm TB",
                     "Thang điểm 4"
                 ],

                 # ✅ KHÔNG CẦN
                 non_categorical_columns=[],

                 # ✅ CỘT SỐ NGUYÊN
                 integer_columns=[
                     "Số tín chỉ"
                 ],

                 # ❗ KHÔNG PHẢI CLASSIFICATION → để None
                 problem_type=None,
                 batch_size=200,
                 epochs=250,
                 critic_iters=4,
                 gp_every=1,
                 gm_n_clusters=10,
                 gm_max_iter=100,
                 use_gradient_penalty=True,
                 device=None
                 ):

        self.__name__ = 'CTABGAN'

        self.synthesizer = CTABGANSynthesizer(
            batch_size=batch_size,
            epochs=epochs,
            critic_iters=critic_iters,
            gp_every=gp_every,
            gm_n_clusters=gm_n_clusters,
            gm_max_iter=gm_max_iter,
            use_gradient_penalty=use_gradient_penalty,
            device=device
        )
        self.raw_df = df if df is not None else pd.read_csv(raw_csv_path)

        self.test_ratio = test_ratio
        self.categorical_columns = categorical_columns
        self.log_columns = log_columns
        self.mixed_columns = mixed_columns
        self.general_columns = general_columns
        self.non_categorical_columns = non_categorical_columns
        self.integer_columns = integer_columns
        self.problem_type = problem_type

    def fit(self):

        start_time = time.time()

        self.data_prep = DataPrep(
            self.raw_df,
            self.categorical_columns,
            self.log_columns,
            self.mixed_columns,
            self.general_columns,
            self.non_categorical_columns,
            self.integer_columns,
            self.problem_type,
            self.test_ratio
        )

        self.synthesizer.fit(
            train_data=self.data_prep.df,
            categorical=self.data_prep.column_types["categorical"],
            mixed=self.data_prep.column_types["mixed"],
            general=self.data_prep.column_types["general"],
            non_categorical=self.data_prep.column_types["non_categorical"],
            type=self.problem_type
        )

        end_time = time.time()
        print("Finished training in", end_time - start_time, "seconds.")

    def generate_samples(self, n_samples=None):

        if n_samples is None:
            n_samples = len(self.raw_df)

        sample = self.synthesizer.sample(n_samples)

        sample_df = self.data_prep.inverse_prep(sample)

        return sample_df
