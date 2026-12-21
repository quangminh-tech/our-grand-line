## V28
- Explicit contribution pledges, confirmed cash, due/overdue reminders, original planned date and actual date.
- Goal progress projected vs actual; all ledger, chart, per-person and withdrawal totals exclude unconfirmed pledges.
- Legacy future records remain pending after due date; preserved unfunded legacy allocations; no migration.
- Regression tests for due-day rollover, confirmation, duplicate/CAS protection and approved withdrawal availability.

## V27
- Nhã-only withdrawal approval; atomic ledger posting, protected approval history, reject/cancel, shared pending and decision reminders.
- Date-specific daily care with heart completion, daily history, CRUD and legacy task preservation.
- Exclude future-dated deposits from withdrawable cash; preserve existing ledger and D1 schema.

## V26
- Fix conflicting upcoming-event grid rules and flex wrapping. Prevent dashboard card stretching. Add empty care-task state.

## V25
- Editable daily care requests, preserving IDs and completion; history edit/delete and note clearing.
- Edit meal logs, medication logs, discomfort and fund allocations; guarded deletion, source calendar actions.
- Regression tests for identity preservation, account-shared edits and ledger invariants.
- Remove D1 header badge for both accounts; keep database status in settings.

## V24
- D1-first authenticated startup, removes manual diary sync/restore controls.
- Conditional revision requests, no idle diary polling, backoff and conflict-aware merge.
- Local recovery copies for legacy unsent data, preserved member export.

## V23
- Appearance: stable direct controls, account-specific persistent theme/intensity/motion/avatar, new themes, sidebar/drawer fixes.
- Shared diary: foreground 20-second sync, fresh-device join, visible state, no silent overwrite of dirty data.
- Additive 0006_appearance migration; existing auth, diary, greeting and venue schemas retained.

## V21
- Direct password reset from an authenticated administrator session, no old password prompt.
- Explicit separate reset action and short-lived session/target-bound ticket; legacy reauthentication APIs remain supported.
- Independent reset rate bucket, same credential storage, no new migration.
- Tests validate reset authorization, ticket/session binding, CSRF, concurrent reset, session invalidation and preserved data.

## V20
- Editable password and confirmation fields for both managed accounts, optional random generation.
- Browser PBKDF2 + server pepper; versioned verifier in existing credential table, legacy sign-in remains compatible.
- Retains admin-only reauthentication and target-specific session invalidation; no new migration.
- Tests cover custom password reset/login for both accounts and regression of V19.

## V19
- Administrator-only two-account management, self-rotation and recipient reset with administrator password verification.
- Target-bound tickets and atomic actor/session/target verification; only the changed account's old sessions are invalidated.
- No new migrations; reuses V18 credential storage and retains prior owner password.
- Push subscriptions reflect current credentials; recipient may explicitly re-enable their device after reset.
- Extended API, SQLite and client tests.

## V18
- Owner-only self-service rotation of generated high-entropy passwords, current password confirmation, session-bound expiring tickets and atomic credential replacement.
- Additive 0005 migration; invalidates only the owner's old sessions and password, without changing recipient credentials or diary/cards.
- Retains V17 independent greetings and event popups; no account-wide reset or recovery UI.

## V17
- Independent entry greeting popup, default once per login session, configurable daily/per-period frequency.
- 25 Vietnamese time-aware editable templates and owner-only settings with stale revision guard.
- Event envelope opens after login greeting; explicit read, no duplicate dialogs; event popup and push switches independent.
- Additive 0004 migration; existing letters, D1 diary, accounts and credentials unchanged.
- Tests cover independent claims, config access, concurrent dedupe, ordering and push pause.

## V16
- Reader popup separates scrollable card from fixed close and action controls.
- Correct Quang Minh signature and account display; legacy finance keys preserved.
- Editable occasion presets, weekly/monthly/yearly schedules, welcome priority.
- Optional recipient-authorized Web Push, five-minute Cron, generic lock-screen alert, dedupe and device unsubscribe.
- Additive migration 0003; existing diary, letters and credentials retained.

## V15
- Sender-only secret card settings, enforced on Worker sessions.
- Scheduled/sent-now/recurring cards, preview, editing before release and delete.
- Recipient-only due-card inbox, explicit read receipt and animated romantic popup.
- New additive D1 migration 0002_letters.sql; existing diary and auth unchanged.
- Automated tests cover permission bypass attempts, future cards, read receipt, monthly rollover and CSRF.

## V14
- Fixed original app icon and private illustrated crew portrait.
- Device-local backgrounds, layout settings, motion and avatar choices.
- Shared per-phase checklist editor, preserved history, template validation.
- Reuses existing authentication and D1 migrations; no database reconfiguration.
- New asset gating and snapshot regression checks.

# Changelog
## 13.0.0
- Email + password riêng cho hai tài khoản, không phụ thuộc Cloudflare Access.
- Salted hashes của password ngẫu nhiên trong Worker secret; server-side session D1, cookie HttpOnly/Secure/SameSite, thời hạn và logout.
- Giới hạn nhập sai theo IP, kiểm tra Origin, bảo vệ endpoint và asset riêng tư.
- Login responsive với artwork của dự án; nhận diện tài khoản đang dùng, tên người sửa cuối trong metadata.
- Giữ nguyên shared owner, D1 binding, migration V12 và quy trình CI/CD.
- Migration 0001_auth thêm bảng xác thực; không xóa bảng nhật ký.
## 12.0.0
- GitHub CI/CD, Wrangler config sinh từ secrets, migration có kiểm duyệt.
