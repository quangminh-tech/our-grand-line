-- Additive upgrade; existing scheduled letters, accounts and diary are preserved.
ALTER TABLE surprise_letters ADD COLUMN cadence TEXT CHECK(cadence IN ('once','weekly','monthly','yearly'));
ALTER TABLE surprise_letters ADD COLUMN occasion TEXT NOT NULL DEFAULT 'custom';
CREATE TABLE IF NOT EXISTS letter_push_subscriptions (
 endpoint TEXT PRIMARY KEY,
 recipient TEXT NOT NULL,
 credential_id TEXT NOT NULL,
 last_attempt INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS letter_push_receipts (
 endpoint TEXT NOT NULL REFERENCES letter_push_subscriptions(endpoint) ON DELETE CASCADE,
 letter_id TEXT NOT NULL REFERENCES surprise_letters(id) ON DELETE CASCADE,
 occurrence INTEGER NOT NULL,
 PRIMARY KEY(endpoint,letter_id)
);
