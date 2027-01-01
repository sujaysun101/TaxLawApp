-- Standalone PostgreSQL 17 audit schema for Filex (TaxLawApp). No SSN columns.
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'member', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS estimate_snapshots (
    id UUID PRIMARY KEY,
    owner_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tax_year INTEGER NOT NULL CHECK (tax_year >= 2024),
    filing_status TEXT NOT NULL CHECK (filing_status IN ('SINGLE', 'MARRIED_FILING_JOINTLY')),
    wages_cents BIGINT NOT NULL CHECK (wages_cents >= 0),
    withholding_cents BIGINT NOT NULL CHECK (withholding_cents >= 0),
    estimated_tax_cents BIGINT NOT NULL CHECK (estimated_tax_cents >= 0),
    transmit_status TEXT NOT NULL DEFAULT 'not_configured' CHECK (transmit_status IN ('not_configured', 'pending', 'accepted', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_estimates_owner_year
    ON estimate_snapshots (owner_user_id, tax_year, created_at DESC);
