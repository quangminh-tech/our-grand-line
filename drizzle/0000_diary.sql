CREATE TABLE diary_versions (
  owner TEXT NOT NULL,
  rev TEXT NOT NULL,
  meta TEXT NOT NULL CHECK(json_valid(meta)),
  created_at TEXT NOT NULL,
  PRIMARY KEY(owner,rev)
);
--> statement-breakpoint
CREATE TABLE diary_heads (
  owner TEXT PRIMARY KEY,
  rev TEXT NOT NULL,
  FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev)
);
--> statement-breakpoint
CREATE TABLE wish_items (
  owner TEXT NOT NULL, rev TEXT NOT NULL, id TEXT NOT NULL,
  title TEXT NOT NULL, target_vnd INTEGER NOT NULL DEFAULT 0 CHECK(target_vnd>=0),
  target_date TEXT, payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE fund_entries (
  owner TEXT NOT NULL, rev TEXT NOT NULL, id TEXT NOT NULL, goal_id TEXT,
  date TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('Đóng góp','Chi từ quỹ')),
  amount INTEGER NOT NULL CHECK(amount>0), person TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE,
  FOREIGN KEY(owner,rev,goal_id) REFERENCES wish_items(owner,rev,id)
);
--> statement-breakpoint
CREATE TABLE fund_allocations (
  owner TEXT NOT NULL, rev TEXT NOT NULL, id TEXT NOT NULL, goal_id TEXT NOT NULL,
  date TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0),
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE,
  FOREIGN KEY(owner,rev,goal_id) REFERENCES wish_items(owner,rev,id)
);
--> statement-breakpoint
CREATE TABLE health_cases (
  owner TEXT NOT NULL, rev TEXT NOT NULL, id TEXT NOT NULL, title TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE prescriptions (
  owner TEXT NOT NULL, rev TEXT NOT NULL, id TEXT NOT NULL, case_id TEXT NOT NULL,
  title TEXT NOT NULL, start_date TEXT, end_date TEXT,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE,
  FOREIGN KEY(owner,rev,case_id) REFERENCES health_cases(owner,rev,id)
);
--> statement-breakpoint
CREATE TABLE medication_logs (
  owner TEXT NOT NULL, rev TEXT NOT NULL, id TEXT NOT NULL, medication_id TEXT NOT NULL,
  date TEXT NOT NULL, time TEXT, status TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE,
  FOREIGN KEY(owner,rev,medication_id) REFERENCES prescriptions(owner,rev,id)
);
--> statement-breakpoint
CREATE TABLE health_records (
  owner TEXT NOT NULL, rev TEXT NOT NULL, kind TEXT NOT NULL,
  id TEXT NOT NULL, case_id TEXT, medication_id TEXT, date TEXT,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,kind,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE,
  FOREIGN KEY(owner,rev,case_id) REFERENCES health_cases(owner,rev,id),
  FOREIGN KEY(owner,rev,medication_id) REFERENCES prescriptions(owner,rev,id)
);
--> statement-breakpoint
CREATE TABLE diary_records (
  owner TEXT NOT NULL, rev TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  PRIMARY KEY(owner,rev,kind,id), FOREIGN KEY(owner,rev) REFERENCES diary_versions(owner,rev) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE INDEX fund_goal_idx ON fund_entries(owner,rev,goal_id);
--> statement-breakpoint
CREATE INDEX health_case_idx ON health_records(owner,rev,case_id);
--> statement-breakpoint
CREATE INDEX medication_case_idx ON prescriptions(owner,rev,case_id);
