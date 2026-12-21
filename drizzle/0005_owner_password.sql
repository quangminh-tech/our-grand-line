-- Only the preconfigured owner can rotate their own credential.
-- No changes to other users, diary, event letters, or greeting settings.
CREATE TABLE IF NOT EXISTS auth_owner_password (
 email TEXT PRIMARY KEY,
 bootstrap_id TEXT NOT NULL,
 salt TEXT NOT NULL,
 hash TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
