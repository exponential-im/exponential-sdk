import type { TrpcClient } from './client.js';
import type {
  CsvCommitResult,
  CsvMapping,
  CsvPreview,
  Database,
  DatabaseRow,
  DatabaseRowsPage,
  DatabaseViewSettings,
  NamedDatabaseView,
  DeletedDatabase,
  PillColor,
  PropertyDef,
  PropertyType,
  RelationTargetKind,
} from './types/database.js';

export interface DatabaseCreateInput {
  /** The page whose body will hold the block; you need edit access to it. */
  pageId: string;
  name: string;
}

export interface DatabaseUpdateInput {
  id: string;
  name?: string;
  /**
   * @deprecated Replaces the **first** view's settings whole. Kept for one
   * release after named views; use `databases.views.update`.
   */
  view?: DatabaseViewSettings;
}

export interface ViewAddInput {
  /** The database. */
  id: string;
  name: string;
  /** Defaults to `table` (the only layout until board and gallery ship). */
  layout?: NamedDatabaseView['layout'];
  /** Another view of this database to copy settings from. */
  copyFrom?: string;
  /** Settings laid over the copy (or over an empty table view). */
  view?: Partial<DatabaseViewSettings>;
}

/** Fields of one view to change; the rest keep their value. */
export interface ViewPatch {
  name?: string;
  layout?: NamedDatabaseView['layout'];
  /** `null` clears the sort. */
  sort?: DatabaseViewSettings['sort'] | null;
  filters?: DatabaseViewSettings['filters'];
  hiddenPropertyIds?: string[];
  propertyOrder?: string[];
  columnWidths?: Record<string, number>;
}

export interface ViewUpdateInput {
  /** The database. */
  id: string;
  viewId: string;
  patch: ViewPatch;
}

export interface ViewUpdateResult {
  view: NamedDatabaseView;
  database: Database;
}

export interface ViewAddResult {
  view: NamedDatabaseView;
  /** The marker for a block showing this view: `<!-- database:<id> view:<viewId> -->`. */
  marker: string;
  database: Database;
}

/** A select option to add or keep. Pass `id` to rename or recolour an existing one. */
export interface SelectOptionInput {
  id?: string;
  name: string;
  /** Defaults to the next palette colour. */
  color?: PillColor;
}

/**
 * Types a property can be changed to: everything but `title` (one per
 * database) and `relation` (a relation is created with its target and keeps
 * it).
 */
export type AddablePropertyType = Exclude<PropertyType, 'title' | 'relation'>;

/** Where a new relation property points. */
export interface RelationInput {
  /** `ROW` relates rows of a database; the other kinds name a native entity type. */
  targetKind: RelationTargetKind;
  /** The related database, for `ROW` (same workspace). A relation to another database is two-way: its reverse column is created there. */
  targetDatabaseId?: string;
  /** Whether a cell holds several targets (default true). */
  many?: boolean;
}

export interface PropertyAddInput {
  /** The database. */
  id: string;
  name: string;
  /** Any type but `title`; `relation` needs `relation`. */
  type: AddablePropertyType | 'relation';
  description?: string;
  /** `select` / `multiSelect` only. */
  options?: SelectOptionInput[];
  /** `relation` only: what it points at. */
  relation?: RelationInput;
}

/** A row or native entity a relation cell may hold (`searchTargets`). */
export interface RelationTargetResult {
  kind: RelationTargetKind;
  id: string;
  title: string;
  /** Where the target opens in the app. */
  href?: string;
  status?: string | null;
  deleted?: boolean;
}

export interface PropertyUpdateInput {
  /** The database. */
  id: string;
  /** The property, by id or by (unique, case-insensitive) name. */
  propertyId: string;
  name?: string;
  /** Null clears it. */
  description?: string | null;
  type?: AddablePropertyType;
  /**
   * The full option list: options left out are removed (rows keep the old
   * id, which then reads as its raw text). Options with an `id` keep it.
   */
  options?: SelectOptionInput[];
}

export interface RowListOptions {
  /** A named view to read through; absent (or deleted) reads the first view. */
  viewId?: string;
  /**
   * Whole view settings to read through instead of any saved view — for
   * example a single filter. Every property it names must exist.
   */
  view?: DatabaseViewSettings;
  /** Rows per page (1–200, server default 50). */
  limit?: number;
  /** `nextCursor` from the previous page. */
  cursor?: string;
}

/**
 * Cell values to write, keyed by property **id or name** (the CLI's
 * `--set Status=Tracked` is a name). Each is checked against the property's
 * type: a select takes an option name or id, a multiSelect a list (or a
 * comma-separated string), a date an ISO string, a checkbox a boolean or
 * "yes"/"no", a person a user id or list of them. `null` clears a cell.
 * The title property's value becomes the row page's title.
 */
export type RowValuesInput = Record<string, unknown>;

export interface RowWriteOptions {
  /** Why — recorded on the row page's revision. Always send one from an agent. */
  note?: string;
}

/** The reverse column a two-way relation added to (or took from) the other database. */
export interface ReversePropertyResult {
  databaseId: string;
  property: PropertyDef;
}

/**
 * What a property write returns: only the property it changed (and, for a
 * relation to another database, the reverse column there). Read the whole
 * database with `get` when you need it.
 */
export interface DatabasePropertyResult {
  property: PropertyDef;
  /** Set by `addProperty` and `removeProperty` (null when there is no reverse column); absent from `updateProperty`. */
  reverse?: ReversePropertyResult | null;
}

/**
 * Databases (ADR-0078): typed tables inside pages. The database is a block in
 * a page's body, owned by that page; each row is a page of its own, hidden
 * from the Pages list and reached through the database.
 *
 * **Writes are typed.** Values are checked against the property's type and a
 * bad one is refused naming the property (`error.data.property`). Reads of
 * the holding page (`pages.get`) show the table; this API is for the writes
 * and for reading rows as data. Values in responses are keyed by property id;
 * writes accept names too.
 *
 * Not a work tracker: a database may point at a Ticket, Project, Feature,
 * Goal, Key result or Page through a relation property, but never stands in
 * for one. A relation cell is written as a list of target ids under the
 * property's name or id in `values`; find the ids with `searchTargets`.
 */
export class DatabasesApi {
  /** Named views (ADR-0089): each block on the holding page shows one. */
  readonly views: DatabaseViewsApi;

  constructor(private client: TrpcClient) {
    this.views = new DatabaseViewsApi(client);
  }

  /**
   * Create a database on a page with a title property. Then put its
   * `marker` into the page body (`pages.update` with the body plus the
   * marker on its own line) so the page shows it.
   */
  async create(input: DatabaseCreateInput): Promise<Database> {
    return await this.client.database.create.mutate(input) as Database;
  }

  /** One database: definition, view, row count and holding page. */
  async get(id: string): Promise<Database> {
    return await this.client.database.get.query({ id }) as Database;
  }

  /** The databases a page holds, detached ones included, with row counts. */
  async list(pageId: string): Promise<Database[]> {
    return await this.client.database.list.query({ pageId }) as Database[];
  }

  /** Rename. (`view` still replaces the first view's settings for one release; prefer `views.update`.) */
  async update(input: DatabaseUpdateInput): Promise<Database> {
    return await this.client.database.update.mutate(input) as Database;
  }

  /** Delete the database and every row with it. Removing the block from the page only detaches; this is the delete. */
  async delete(id: string): Promise<DeletedDatabase> {
    return await this.client.database.delete.mutate({ id }) as DeletedDatabase;
  }

  // ── Properties ─────────────────────────────────────────────────────────────

  /** Add a property. New select options get ids and palette colours; the column goes last in the view. */
  async addProperty(input: PropertyAddInput): Promise<DatabasePropertyResult> {
    return await this.client.database.addProperty.mutate(input) as DatabasePropertyResult;
  }

  /** Rename, describe, retype or re-option a property. Ids stay; no row is rewritten. */
  async updateProperty(input: PropertyUpdateInput): Promise<DatabasePropertyResult> {
    return await this.client.database.updateProperty.mutate(input) as DatabasePropertyResult;
  }

  /**
   * What a relation cell may be set to: rows of the related database, or
   * entities of the target kind in the workspace, matching `query` by title.
   */
  async searchTargets(
    databaseId: string,
    propertyId: string,
    options: { query?: string; limit?: number } = {},
  ): Promise<RelationTargetResult[]> {
    return await this.client.database.searchTargets.query({
      id: databaseId,
      propertyId,
      ...options,
    }) as RelationTargetResult[];
  }

  /**
   * Remove a property (by id or name) from the schema and view. Never the
   * title. Returns the removed property, and the reverse column that went
   * with it for a two-way relation.
   */
  async removeProperty(databaseId: string, propertyId: string): Promise<DatabasePropertyResult> {
    return await this.client.database.removeProperty.mutate({ id: databaseId, propertyId }) as DatabasePropertyResult;
  }

  /** Set the column order; `propertyIds` must name every property exactly once. */
  async reorderProperties(databaseId: string, propertyIds: string[]): Promise<Database> {
    return await this.client.database.reorderProperties.mutate({ id: databaseId, propertyIds }) as Database;
  }

  // ── Rows ───────────────────────────────────────────────────────────────────

  /** The rows through a named view (`options.viewId`, else the first), or through `options.view`; paged by cursor. */
  async listRows(databaseId: string, options: RowListOptions = {}): Promise<DatabaseRowsPage> {
    return await this.client.database.listRows.query({ id: databaseId, ...options }) as DatabaseRowsPage;
  }

  /** Add a row with typed values. Placed where the holding page is. */
  async createRow(
    databaseId: string,
    values: RowValuesInput = {},
    options: RowWriteOptions = {},
  ): Promise<DatabaseRow> {
    return await this.client.database.createRow.mutate({ id: databaseId, values, ...options }) as DatabaseRow;
  }

  /** Write some of a row's values; cells not named are kept, `null` clears one. Records a revision on the row page. */
  async updateRow(
    rowId: string,
    values: RowValuesInput,
    options: RowWriteOptions = {},
  ): Promise<DatabaseRow> {
    return await this.client.database.updateRow.mutate({ rowId, values, ...options }) as DatabaseRow;
  }

  /** Delete a row — the page and its search chunks. */
  async deleteRow(rowId: string): Promise<{ id: string; databaseId: string }> {
    return await this.client.database.deleteRow.mutate({ rowId }) as { id: string; databaseId: string };
  }

  // ── CSV import ─────────────────────────────────────────────────────────────

  /**
   * Type a CSV against the database before anything is created: columns
   * resolved through `mapping` (or suggested by header name), every row
   * checked, each cell that does not fit named. Writes nothing.
   */
  async previewCsv(databaseId: string, csv: string, mapping?: CsvMapping): Promise<CsvPreview> {
    return await this.client.database.previewCsv.mutate({ id: databaseId, csv, ...(mapping ? { mapping } : {}) }) as CsvPreview;
  }

  /**
   * Import a CSV: new columns become properties, then every row with no
   * cell error becomes a row with a `create` revision; the rest are reported
   * and left uncreated. Up to 2,000 rows a time.
   */
  async commitCsv(
    databaseId: string,
    csv: string,
    mapping: CsvMapping,
    options: RowWriteOptions = {},
  ): Promise<CsvCommitResult> {
    return await this.client.database.commitCsv.mutate({ id: databaseId, csv, mapping, ...options }) as CsvCommitResult;
  }
}

/**
 * A database's named views. Show one on the holding page by putting its
 * marker (`<!-- database:<id> view:<viewId> -->`) into the page body with
 * `pages.update`; the same database can appear several times, each block
 * showing a different view.
 */
export class DatabaseViewsApi {
  constructor(private client: TrpcClient) {}

  /** Add a named view, last. Returns it and the marker for a block that shows it. */
  async add(input: ViewAddInput): Promise<ViewAddResult> {
    return await this.client.database.addView.mutate(input) as ViewAddResult;
  }

  /** Rename one view or change its settings; fields left out keep their value. Other views are untouched. */
  async update(input: ViewUpdateInput): Promise<ViewUpdateResult> {
    return await this.client.database.updateView.mutate(input) as ViewUpdateResult;
  }

  /**
   * Remove a view. A block showing it shows the first view from then on.
   * The last view cannot be removed.
   */
  async remove(databaseId: string, viewId: string): Promise<Database> {
    return await this.client.database.removeView.mutate({ id: databaseId, viewId }) as Database;
  }

  /** Set the view order; `viewIds` must name every view exactly once. The first is the default. */
  async reorder(databaseId: string, viewIds: string[]): Promise<Database> {
    return await this.client.database.reorderViews.mutate({ id: databaseId, viewIds }) as Database;
  }
}
