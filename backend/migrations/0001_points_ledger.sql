-- AI Content Team points foundation. Apply only to a newly created/staging D1 database first.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_users (
  id TEXT PRIMARY KEY,
  access_subject TEXT NOT NULL UNIQUE,
  email TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended'))
);

CREATE TABLE IF NOT EXISTS daily_allowances (
  user_id TEXT NOT NULL REFERENCES app_users(id),
  allowance_date TEXT NOT NULL,
  granted_points INTEGER NOT NULL CHECK (granted_points >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, allowance_date)
);

CREATE TABLE IF NOT EXISTS point_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES app_users(id),
  delta INTEGER NOT NULL CHECK (delta <> 0),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('daily_grant','purchase','reservation','charge','refund','admin_adjustment')),
  reference_id TEXT,
  description TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (transaction_type, reference_id)
);

CREATE INDEX IF NOT EXISTS idx_point_ledger_user_created
  ON point_ledger(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS render_jobs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES app_users(id),
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('quoted','awaiting_approval','reserved','submitted','processing','succeeded','failed','cancelled')),
  estimated_points INTEGER NOT NULL CHECK (estimated_points >= 0),
  charged_points INTEGER NOT NULL DEFAULT 0 CHECK (charged_points >= 0),
  provider_job_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS render_approvals (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL UNIQUE REFERENCES render_jobs(id),
  user_id TEXT NOT NULL REFERENCES app_users(id),
  approved_points INTEGER NOT NULL CHECK (approved_points > 0),
  approved_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  status TEXT NOT NULL CHECK (status IN ('approved','revoked','consumed'))
);

CREATE INDEX IF NOT EXISTS idx_render_jobs_user_created
  ON render_jobs(user_id, created_at DESC);
