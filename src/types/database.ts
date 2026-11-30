// Database types matching the Exponential API responses (ADR-0078).
// A Database is a typed set of Rows inside a Page: a schema of Properties and
// one or more named views (ADR-0089), owned by the page that holds its block. Rows are pages
// (`KnowledgePage` with `databaseId`), so a row has a URL, a body, comments and
// history of its own — and access, placement and publishing follow the holding
// page.

export type PropertyType =
  | 'title'
  | 'text'
  | 'number'
  | 'select'
  | 'multiSelect'
  | 'date'
  | 'checkbox'
  | 'url'
  | 'person'
  | 'relation'
  | 'createdTime'
  | 'lastEditedTime'
  | 'createdBy'
  | 'formula';

/** Select-option colours are palette names, never hex. */
export type PillColor =
  | 'gray'
  | 'red'
  | 'pink'
  | 'grape'
  | 'violet'
  | 'indigo'
  | 'blue'
  | 'cyan'
  | 'teal'
  | 'green'
  | 'lime'
  | 'yellow'
  | 'orange';

export type RelationTargetKind =
  | 'ROW'
  | 'TICKET'
  | 'PROJECT'
  | 'FEATURE'
  | 'GOAL'
  | 'KEY_RESULT'
  | 'PAGE';

export interface SelectOption {
  /** Stable: a renamed option keeps its id, so rows never need rewriting. */
  id: string;
  name: string;
  color: PillColor;
}

export interface RelationConfig {
  targetKind: RelationTargetKind;
  /** The other database, for `ROW` targets. */
  targetDatabaseId?: string;
  /** Set on the auto-created reverse column of a two-way database relation. */
  inverseOf?: { databaseId: string; propertyId: string };
  many: boolean;
}

/** One column of a database. Ids are stable; names are free to change. */
export interface PropertyDef {
  id: string;
  name: string;
  type: PropertyType;
  description?: string;
  /** `select` / `multiSelect` only. */
  options?: SelectOption[];
  /** `relation` only (written from V3). */
  relation?: RelationConfig;
  /**
   * `formula` only: a number computed from the row's number (or formula)
   * properties. `text` is the formula with the properties' current names,
   * e.g. `prop("Price") * prop("Qty")`; `expression` is the same by id.
   */
  formula?: { expression: FormulaAst; text?: string };
}

/** A parsed formula: numbers, property ids, unary minus and `+ - * /`. */
export type FormulaAst =
  | { kind: 'num'; value: number }
  | { kind: 'prop'; id: string }
  | { kind: 'neg'; arg: FormulaAst }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/'; left: FormulaAst; right: FormulaAst };

export type FilterOp =
  | 'eq'
  | 'neq'
  | 'contains'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'gt'
  | 'lt'
  | 'before'
  | 'after'
  | 'anyOf';

export interface DatabaseFilter {
  propertyId: string;
  op: FilterOp;
  /**
   * Checked against the property like a written value: a select may be
   * named by option name or id; `anyOf` takes a list (or a comma-separated
   * string); `gt`/`lt` a number; `before`/`after` an ISO date.
   */
  value?: unknown;
}

/** What a view shows: sort, filters, hidden columns, column order and widths. */
export interface DatabaseViewSettings {
  sort?: { propertyId: string; direction: 'asc' | 'desc' };
  filters: DatabaseFilter[];
  hiddenPropertyIds: string[];
  /** Column order by property id; properties missing here follow in definition order. */
  propertyOrder: string[];
  /** Column widths in px by property id (table block only). */
  columnWidths?: Record<string, number>;
}

/** A view's layout. Only `table` can be saved until board (V7) and gallery (V8) ship. */
export type ViewLayout = 'table' | 'board' | 'gallery';

/**
 * One named view of a database (ADR-0089). A database has one or more; each
 * block on the holding page shows one — the block's marker names it
 * (`<!-- database:<id> view:<viewId> -->`), and a marker without a view shows
 * the first. Deleting a view a block shows makes that block show the first.
 */
export interface NamedDatabaseView extends DatabaseViewSettings {
  id: string;
  name: string;
  layout: ViewLayout;
  /**
   * Column totals by property id, over every row the view's filters match:
   * `count` on any column; `sum`, `avg`, `min`, `max` on a number or formula.
   */
  totals?: Record<string, TotalFunction>;
}

/** A column total. */
export type TotalFunction = 'count' | 'sum' | 'avg' | 'min' | 'max';

/**
 * A view's settings — the shape callers built and sent before named views.
 * Kept constructible (no `id`/`name`/`layout`) so existing code compiles;
 * same as {@link DatabaseViewSettings}. A stored view is a {@link NamedDatabaseView}.
 */
export type DatabaseView = DatabaseViewSettings;

export interface Database {
  id: string;
  /** The page whose body holds the block, and which decides access to every row. */
  pageId: string;
  workspaceId: string;
  name: string;
  properties: PropertyDef[];
  /** The named views, first one the default. */
  views: NamedDatabaseView[];
  /**
   * @deprecated The first of `views`, kept for callers from before named
   * views. Read `views[0]` instead; removed in the next major (2.0.0).
   */
  view: NamedDatabaseView;
  /** The id of the `title` property; its value is each row page's title. */
  titlePropertyId: string;
  /**
   * Set while the block is out of the page body. A detached database keeps
   * its rows until it is deleted, its page is deleted, or the daily purge
   * takes it after 30 days; writing its marker back into the body re-attaches it.
   */
  detachedAt: Date | null;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  page: { id: string; title: string };
  /**
   * The marker line that stands for the block in the page's Markdown body:
   * `<!-- database:<id> -->` (showing the first view). Append it to the body (through `pages.update`)
   * to place a database you created; reads expand it into the table.
   */
  marker?: string;
  /** Present on `get` and `list`. */
  rowCount?: number;
}

/**
 * A stored cell value: `title`/`text`/`url` a string, `number` a number,
 * `select` an option id, `multiSelect` option ids, `date` an ISO 8601 string,
 * `checkbox` a boolean, `person` user ids.
 */
export type PropertyValue = string | number | boolean | string[];

/** A row: a page of the database with its typed values keyed by property id. */
export interface DatabaseRow {
  id: string;
  /** The title property's value — the row page's title. */
  title: string;
  databaseId: string | null;
  /** Values keyed by **property id** (not name); the title is not among them. */
  values: Record<string, PropertyValue | null>;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DatabaseRowsPage {
  rows: DatabaseRow[];
  /** Pass back as `cursor` for the next page; null on the last one. */
  nextCursor: string | null;
  /** The visible property ids in view order. Rows still carry hidden values. */
  columns: string[];
  /**
   * The view's column totals by property id (when it has any), over every
   * matching row — not just this page. Null when there is nothing to total.
   */
  totals?: Record<string, number | null>;
}

/**
 * Why a write was refused: the property it names and the reason, in plain
 * words. Arrives as `error.data.property` on a `BAD_REQUEST`.
 */
export interface PropertyRejection {
  /** Null when the write named a property that does not exist. */
  propertyId: string | null;
  propertyName: string;
  reason: string;
}

export interface DeletedDatabase {
  id: string;
  /** Rows deleted with it. */
  rowCount: number;
}

// ── CSV import (V4) ─────────────────────────────────────────────────────────

/** Where one CSV column lands: skipped, an existing property (by id), or a new property. */
export type CsvColumnTarget =
  | { kind: 'skip' }
  | { kind: 'property'; propertyId: string }
  | { kind: 'new'; name: string; type: PropertyType };

/** Column header (as in the file) → target. Headers left out are skipped. */
export type CsvMapping = Record<string, CsvColumnTarget>;

/** A cell the property's type refused: where it sits and why. */
export interface CsvCellError {
  header: string;
  propertyName: string;
  reason: string;
}

/** One file row, typed. `values` are keyed by property id, or `new:<name>` for a column not created yet. */
export interface CsvPreviewRow {
  /** 0-based among the data rows (the header line is not counted). */
  index: number;
  title: string | undefined;
  values: Record<string, PropertyValue | null>;
  /** Empty when the row would be created. */
  errors: CsvCellError[];
}

export interface CsvPreviewColumn {
  header: string;
  target: CsvColumnTarget;
  propertyName: string | null;
  type: PropertyType | null;
}

export interface CsvPreview {
  headers: string[];
  /** The mapping used — the one passed, or the suggestion by header name. Pass it back to `commitCsv`. */
  mapping: CsvMapping;
  columns: CsvPreviewColumn[];
  rows: CsvPreviewRow[];
  total: number;
  /** Rows with no cell error — what a commit creates. */
  importable: number;
  /**
   * Select / multi-select option names the file uses that the property
   * lacks, by column definition id (`new:<name>` for a new column). The
   * commit creates them; cells naming them hold the name until then.
   */
  newOptions: Record<string, string[]>;
}

export interface CsvCommitResult {
  /** The new row ids, in file order. */
  created: string[];
  /** Rows left uncreated, each with the cells that did not fit. */
  skipped: { index: number; errors: CsvCellError[] }[];
  /** Properties the import added (the `new` columns), with their minted ids. */
  properties: PropertyDef[];
  total: number;
}
