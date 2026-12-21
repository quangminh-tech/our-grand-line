-- Independent login-greeting configuration; no updates to existing letters or diary.
CREATE TABLE IF NOT EXISTS greeting_settings (
 owner TEXT PRIMARY KEY,
 config TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS greeting_claims (
 recipient TEXT NOT NULL,
 scope_key TEXT NOT NULL,
 claimed_at INTEGER NOT NULL,
 PRIMARY KEY(recipient,scope_key)
);
CREATE INDEX IF NOT EXISTS greeting_claims_age ON greeting_claims(claimed_at);
