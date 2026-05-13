
import sqlite3
import os

db_path = r"d:\Đại học\NCKH\TKTH\storage\database_v2.db"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

print("--- Columns in 'grades' ---")
cursor.execute("PRAGMA table_info(grades);")
for col in cursor.fetchall():
    print(col)

print("\n--- Columns in 'courses' ---")
cursor.execute("PRAGMA table_info(courses);")
for col in cursor.fetchall():
    print(col)

conn.close()
