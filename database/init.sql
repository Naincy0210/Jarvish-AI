-- =====================================================
-- Jarvish AI Database Bootstrap
-- Executed on first PostgreSQL container startup
-- Initializes required extensions and database settings
-- =====================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable cryptographic functions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Set default timezone
SET TIME ZONE 'UTC';

-- Add database description
COMMENT ON DATABASE jarvish_ai IS 'Jarvish AI Educational Assistant Database';

-- =====================================================
-- Future tables will be created by SQLAlchemy (Module 2)
-- This file is only for initial database configuration.
-- =====================================================