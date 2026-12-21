-- Per-account appearance only. Existing private diary and credentials untouched.
CREATE TABLE IF NOT EXISTS account_appearance (
 email TEXT PRIMARY KEY,
 prefs TEXT NOT NULL
);
