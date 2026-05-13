
import sqlite3
import os

db_path = r"d:\Đại học\NCKH\TKTH\storage\database.db"
if not os.path.exists(db_path):
    print(f"Error: Database file not found at {db_path}")
    exit(1)

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

print("--- Tables ---")
cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
print(cursor.fetchall())

print("\n--- Courses (first 3) ---")
cursor.execute("SELECT * FROM courses LIMIT 3;")
print(cursor.fetchall())

print("\n--- Grades (first 3) ---")
cursor.execute("SELECT * FROM grades LIMIT 3;")
print(cursor.fetchall())

conn.close()
