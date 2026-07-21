#!/usr/bin/env python3
"""
Apply Alembic migrations and optionally seed demo data.

Usage (from backend/):
    python scripts/db_setup.py
    python scripts/db_setup.py --seed
"""

import argparse
import sys
from pathlib import Path

# Ensure backend root is on sys.path
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from alembic import command
from alembic.config import Config

from app.core.database import SessionLocal, check_database_connection
from app.services.seed import seed_demo_data


def run_migrations() -> None:
    alembic_cfg = Config(str(BACKEND_ROOT / "alembic.ini"))
    command.upgrade(alembic_cfg, "head")


def main() -> None:
    parser = argparse.ArgumentParser(description="Jarvish AI database setup")
    parser.add_argument(
        "--seed",
        action="store_true",
        help="Insert demo user and sample records after migrations",
    )
    args = parser.parse_args()

    if not check_database_connection():
        print("ERROR: Cannot connect to PostgreSQL. Check DATABASE_URL in .env")
        sys.exit(1)

    print("Applying Alembic migrations...")
    run_migrations()
    print("Migrations applied successfully.")

    if args.seed:
        print("Seeding demo data...")
        db = SessionLocal()
        try:
            seed_demo_data(db)
            print("Demo data ready: demo@jarvish.ai / DemoPass123!")
        finally:
            db.close()


if __name__ == "__main__":
    main()
