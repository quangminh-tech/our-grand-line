-- Private scheduled cards. Separate from the shared diary and its exports.
CREATE TABLE IF NOT EXISTS surprise_letters (
 id TEXT PRIMARY KEY,
 sender TEXT NOT NULL,
 recipient TEXT NOT NULL,
 title TEXT NOT NULL,
 message TEXT NOT NULL,
 theme TEXT NOT NULL CHECK(theme IN ('rose','ocean','gold')),
 repeat_mode TEXT NOT NULL CHECK(repeat_mode IN ('once','monthly')),
 due_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL,
 opened_occurrence INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS surprise_letters_recipient_due ON surprise_letters(recipient,due_at);
CREATE INDEX IF NOT EXISTS surprise_letters_sender ON surprise_letters(sender,created_at);
