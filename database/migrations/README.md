# Database Migrations

Alembic migrations are managed from the **backend** package:

```
backend/
├── alembic/
│   ├── env.py
│   └── versions/
│       └── 0001_initial_schema.py
├── alembic.ini
└── scripts/db_setup.py
```

## Commands

Run from `backend/`:

```bash
alembic upgrade head
alembic downgrade -1
python scripts/db_setup.py --seed
```

See [docs/database.md](../docs/database.md) for the full schema reference.
