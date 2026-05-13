
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from main import seed_database, engine, Base
import logging

logging.basicConfig(level=logging.INFO)

# database.py now points to v4
Base.metadata.create_all(bind=engine)
seed_database()
