# Changelog

## 12.0.0
- Repository-ready: Git ignore, version metadata, CI and gated production deployment.
- Generate ignored Wrangler configuration from an explicit existing D1 UUID; preserve dashboard variables.
- Test build, authentication, relational integrity and conflict handling before deployment.
- Refuse deployment if reviewed schema migrations have not been applied; manual opt-in for migration.
- Fix local preview default port and build paths with spaces.
- No new schema, no intentional UI or data migration changes from V11.
