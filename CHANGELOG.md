# Changelog

Changes to `exponential-sdk` that callers need to act on. Releases before this
file existed are described in their pull requests.

## 1.46.0 — 2026-11-30

### Added

- **Named views for databases** (ADR-0089). `Database.views` lists a database's
  views; each block on the holding page shows one, and its marker names it:
  `<!-- database:<id> view:<viewId> -->`. New: `databases.views.add`,
  `databases.views.update`, `databases.views.remove`, `databases.views.reorder`,
  and `viewId` on `databases.listRows`.
- Types: `NamedDatabaseView` (a stored view: settings plus `id`, `name`,
  `layout`) and `DatabaseViewSettings`. `DatabaseView` is unchanged — still
  the settings shape you can build and send.

### Deprecated — removed in the next release

- `Database.view`: now the first of `Database.views`. Read `views[0]`.
- `databases.update({ view })`: now replaces the **first** view's settings.
  Use `databases.views.update`.

Both stay for one release so callers built before named views keep working
while the SDK, MCP server and app update one after another. The release after
this one removes them.
