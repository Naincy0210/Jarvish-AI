# Jarvish AI — Database bootstrap
# Executed on first PostgreSQL container start via docker-entrypoint-initdb.d
# Full ORM models are defined in Module 2 (backend/app/models).

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Schema created by SQLAlchemy at application startup.
-- This file ensures extensions and a useful default timezone.

SET timezone = 'UTC';

-- Helpful comment for operators
COMMENT ON DATABASE jarvish_ai IS 'Jarvish AI educational assistant database';
