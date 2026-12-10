# Changelog

Changes to `exponential-sdk` that callers need to act on. Releases before this
file existed are described in their pull requests.

## 1.49.0 — 2026-12-10

### Added

- **Project updates**: `client.projectUpdates.list|add|delete`, the short
  posted status shown at the top of the Status card on a project's Overview
  tab. `add` takes `{ projectId, content, health }`, where `projectId` is the
  project's cuid and `health` is `on-track`, `at-risk` or `off-track`.
  Reading needs view access to the project, posting needs edit access, and
  only the author deletes an update. Types: `ProjectUpdate`,
  `ProjectUpdateHealth`. Needs an app release that has the `projectUpdate`
  router.

## 1.48.0 — 2026-12-10

### Added

- **Decision comments**: `client.decisionComments.list|create|update|delete`,
  a flat Markdown thread per Decision. `list` and `create` take
  `{ workspaceId, decisionId }`, where `decisionId` is a row id or a label
  (`D-0042`). Whoever can read a decision can comment; editing and deleting
  are author-only. Type: `DecisionComment`. Needs an app release that has the
  `decisionComment` router.

## 1.47.0 — 2026-11-30

### Added

- **Formula properties** (ADR-0089 §4). `PropertyType` gains `formula`.
  `addProperty({ type: 'formula', formula: 'prop("Price") * prop("Qty")' })`
  and `updateProperty({ formula })`; `PropertyDef.formula` carries the
  `expression` (by property id) and its `text` with current names. Values
  are computed when read and cannot be written.
- **Column totals**: `NamedDatabaseView.totals`, `views.update({ patch:
  { totals } })`, and `DatabaseRowsPage.totals` over every matching row.
- Types: `FormulaAst`, `TotalFunction`.

### Deprecated

- `DatabasePropertyResult.database`: since the app's agent-API-parity
  release the server returns only the changed property (and `reverse` for
  two-way relations), so it can be absent at runtime. It stays typed as
  present until the next major (2.0.0); read the database with `get`.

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

### Deprecated

- `Database.view`: now the first of `Database.views`. Read `views[0]`.
- `databases.update({ view })`: now replaces the **first** view's settings.
  Use `databases.views.update`.

Both keep working so callers built before named views keep working while the
SDK, MCP server and app update one after another. Removing them from the SDK
is a breaking change, so it waits for the next major release (2.0.0). Move to
`views` and `databases.views.update` now.
