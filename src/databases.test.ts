import { describe, it, expect, vi } from 'vitest';
import { DatabasesApi } from './databases.js';
import type { TrpcClient } from './client.js';
import type { DatabaseView, NamedDatabaseView } from './types/database.js';

function makeClient() {
  const create = vi.fn().mockResolvedValue({ id: 'db1', marker: '<!-- database:db1 -->' });
  const get = vi.fn().mockResolvedValue({ id: 'db1', rowCount: 2 });
  const list = vi.fn().mockResolvedValue([{ id: 'db1' }]);
  const update = vi.fn().mockResolvedValue({ id: 'db1' });
  const del = vi.fn().mockResolvedValue({ id: 'db1', rowCount: 2 });
  const addProperty = vi.fn().mockResolvedValue({ property: { id: 'p1' }, database: { id: 'db1' } });
  const updateProperty = vi.fn().mockResolvedValue({ property: { id: 'p1' }, database: { id: 'db1' } });
  const removeProperty = vi.fn().mockResolvedValue({ id: 'db1' });
  const reorderProperties = vi.fn().mockResolvedValue({ id: 'db1' });
  const listRows = vi.fn().mockResolvedValue({ rows: [], nextCursor: null, columns: [] });
  const createRow = vi.fn().mockResolvedValue({ id: 'r1', values: {} });
  const previewCsv = vi.fn().mockResolvedValue({ rows: [], importable: 0 });
  const commitCsv = vi.fn().mockResolvedValue({ created: [], skipped: [] });
  const updateRow = vi.fn().mockResolvedValue({ id: 'r1', values: {} });
  const deleteRow = vi.fn().mockResolvedValue({ id: 'r1', databaseId: 'db1' });
  const updateView = vi.fn().mockResolvedValue({ view: { id: 'v2' }, database: { id: 'db1' } });
  const removeView = vi.fn().mockResolvedValue({ id: 'db1' });
  const reorderViews = vi.fn().mockResolvedValue({ id: 'db1' });
  const addView = vi.fn().mockResolvedValue({ view: { id: 'v2' }, marker: '<!-- database:db1 view:v2 -->', database: { id: 'db1' } });
  const client = {
    database: {
      create: { mutate: create },
      get: { query: get },
      list: { query: list },
      update: { mutate: update },
      delete: { mutate: del },
      addProperty: { mutate: addProperty },
      updateProperty: { mutate: updateProperty },
      removeProperty: { mutate: removeProperty },
      reorderProperties: { mutate: reorderProperties },
      listRows: { query: listRows },
      createRow: { mutate: createRow },
      previewCsv: { mutate: previewCsv },
      commitCsv: { mutate: commitCsv },
      updateRow: { mutate: updateRow },
      deleteRow: { mutate: deleteRow },
      addView: { mutate: addView },
      updateView: { mutate: updateView },
      removeView: { mutate: removeView },
      reorderViews: { mutate: reorderViews },
    },
  } as unknown as TrpcClient;
  return {
    client,
    create,
    get,
    list,
    update,
    del,
    addProperty,
    updateProperty,
    removeProperty,
    reorderProperties,
    listRows,
    createRow,
    previewCsv,
    commitCsv,
    updateRow,
    deleteRow,
    addView,
    updateView,
    removeView,
    reorderViews,
  };
}

describe('DatabasesApi — the database', () => {
  it('create, get, list, update and delete map to database.*', async () => {
    const m = makeClient();
    const api = new DatabasesApi(m.client);
    const created = await api.create({ pageId: 'page1', name: 'Metrics' });
    expect(m.create).toHaveBeenCalledWith({ pageId: 'page1', name: 'Metrics' });
    expect(created.marker).toBe('<!-- database:db1 -->');

    await api.get('db1');
    expect(m.get).toHaveBeenCalledWith({ id: 'db1' });
    await api.list('page1');
    expect(m.list).toHaveBeenCalledWith({ pageId: 'page1' });

    const view = { filters: [], hiddenPropertyIds: [], propertyOrder: ['p1'] };
    await api.update({ id: 'db1', name: 'Metrics 2', view });
    expect(m.update).toHaveBeenCalledWith({ id: 'db1', name: 'Metrics 2', view });

    await expect(api.delete('db1')).resolves.toEqual({ id: 'db1', rowCount: 2 });
    expect(m.del).toHaveBeenCalledWith({ id: 'db1' });
  });
});

describe('DatabasesApi — properties', () => {
  it('addProperty passes the definition through; updateProperty names the property by id or name', async () => {
    const m = makeClient();
    const api = new DatabasesApi(m.client);
    await api.addProperty({
      id: 'db1',
      name: 'Status',
      type: 'select',
      options: [{ name: 'Not measured' }, { name: 'Tracked', color: 'green' }],
    });
    expect(m.addProperty).toHaveBeenCalledWith({
      id: 'db1',
      name: 'Status',
      type: 'select',
      options: [{ name: 'Not measured' }, { name: 'Tracked', color: 'green' }],
    });
    await api.updateProperty({ id: 'db1', propertyId: 'Status', name: 'Stage', description: null });
    expect(m.updateProperty).toHaveBeenCalledWith({ id: 'db1', propertyId: 'Status', name: 'Stage', description: null });
  });

  it('removeProperty and reorderProperties take the database then the property ids', async () => {
    const m = makeClient();
    const api = new DatabasesApi(m.client);
    await api.removeProperty('db1', 'p2');
    expect(m.removeProperty).toHaveBeenCalledWith({ id: 'db1', propertyId: 'p2' });
    await api.reorderProperties('db1', ['p2', 'p1']);
    expect(m.reorderProperties).toHaveBeenCalledWith({ id: 'db1', propertyIds: ['p2', 'p1'] });
  });
});

describe('DatabasesApi — rows', () => {
  it('listRows sends the database id with the paging and view options', async () => {
    const m = makeClient();
    const api = new DatabasesApi(m.client);
    await api.listRows('db1');
    expect(m.listRows).toHaveBeenCalledWith({ id: 'db1' });
    const view = { filters: [{ propertyId: 'p1', op: 'eq' as const, value: 'Tracked' }], hiddenPropertyIds: [], propertyOrder: [] };
    await api.listRows('db1', { view, limit: 20, cursor: '20' });
    expect(m.listRows).toHaveBeenLastCalledWith({ id: 'db1', view, limit: 20, cursor: '20' });
  });

  it('createRow and updateRow send values keyed by property id or name, with the note', async () => {
    const m = makeClient();
    const api = new DatabasesApi(m.client);
    await api.createRow('db1', { Name: 'Alert latency', Status: 'Tracked' }, { note: 'From the CLEAR page' });
    expect(m.createRow).toHaveBeenCalledWith({
      id: 'db1',
      values: { Name: 'Alert latency', Status: 'Tracked' },
      note: 'From the CLEAR page',
    });
    await api.createRow('db1');
    expect(m.createRow).toHaveBeenLastCalledWith({ id: 'db1', values: {} });

    await api.updateRow('r1', { Status: null });
    expect(m.updateRow).toHaveBeenCalledWith({ rowId: 'r1', values: { Status: null } });
    await api.deleteRow('r1');
    expect(m.deleteRow).toHaveBeenCalledWith({ rowId: 'r1' });
  });

  it('previewCsv sends the file with an optional mapping; commitCsv requires the mapping and takes a note', async () => {
    const m = makeClient();
    const api = new DatabasesApi(m.client);
    const { previewCsv, commitCsv } = m;
    await api.previewCsv('db1', 'Name,Score\nA,1');
    expect(previewCsv).toHaveBeenCalledWith({ id: 'db1', csv: 'Name,Score\nA,1' });
    const mapping = { Name: { kind: 'property' as const, propertyId: 'ptitle000001' } };
    await api.previewCsv('db1', 'Name\nA', mapping);
    expect(previewCsv).toHaveBeenLastCalledWith({ id: 'db1', csv: 'Name\nA', mapping });
    await api.commitCsv('db1', 'Name\nA', mapping, { note: 'Q3 sheet' });
    expect(commitCsv).toHaveBeenCalledWith({ id: 'db1', csv: 'Name\nA', mapping, note: 'Q3 sheet' });
  });
});

describe('DatabasesApi — named views', () => {
  it('views.add sends the name, settings and copy source, and returns the marker naming the view', async () => {
    const { client, addView } = makeClient();
    const api = new DatabasesApi(client);
    const result = await api.views.add({
      id: 'db1',
      name: 'Sinks',
      copyFrom: 'v1',
      view: { filters: [{ propertyId: 'Category', op: 'eq', value: 'Sink' }] },
    });
    expect(addView).toHaveBeenCalledWith({
      id: 'db1',
      name: 'Sinks',
      copyFrom: 'v1',
      view: { filters: [{ propertyId: 'Category', op: 'eq', value: 'Sink' }] },
    });
    expect(result.marker).toBe('<!-- database:db1 view:v2 -->');
  });

  it('listRows passes viewId through', async () => {
    const { client, listRows } = makeClient();
    await new DatabasesApi(client).listRows('db1', { viewId: 'v2', limit: 10 });
    expect(listRows).toHaveBeenCalledWith({ id: 'db1', viewId: 'v2', limit: 10 });
  });
});

describe('DatabasesApi — changing views', () => {
  it('views.update sends the patch for one view; remove and reorder name the database and views', async () => {
    const { client, updateView, removeView, reorderViews } = makeClient();
    const api = new DatabasesApi(client);
    await api.views.update({ id: 'db1', viewId: 'v2', patch: { name: 'Sinks', sort: null } });
    expect(updateView).toHaveBeenCalledWith({ id: 'db1', viewId: 'v2', patch: { name: 'Sinks', sort: null } });
    await api.views.remove('db1', 'v2');
    expect(removeView).toHaveBeenCalledWith({ id: 'db1', viewId: 'v2' });
    await api.views.reorder('db1', ['v2', 'v1']);
    expect(reorderViews).toHaveBeenCalledWith({ id: 'db1', viewIds: ['v2', 'v1'] });
  });
});

describe('DatabaseView stays constructible (no breaking change)', () => {
  it('a settings-only DatabaseView literal still type-checks; a stored view is a NamedDatabaseView', () => {
    const settings: DatabaseView = { filters: [], hiddenPropertyIds: [], propertyOrder: [] };
    const named: NamedDatabaseView = { ...settings, id: 'v1', name: 'Table', layout: 'table' };
    // A named view is usable wherever settings are expected.
    const asSettings: DatabaseView = named;
    expect(asSettings.propertyOrder).toEqual([]);
  });
});

describe('DatabasesApi — formulas', () => {
  it('addProperty sends a formula property with its text', async () => {
    const { client, addProperty } = makeClient();
    await new DatabasesApi(client).addProperty({ id: 'db1', name: 'Total', type: 'formula', formula: 'prop("Price") * prop("Qty")' });
    expect(addProperty).toHaveBeenCalledWith({ id: 'db1', name: 'Total', type: 'formula', formula: 'prop("Price") * prop("Qty")' });
  });
});

describe('DatabasesApi — totals', () => {
  it('views.update sends view totals', async () => {
    const { client, updateView } = makeClient();
    await new DatabasesApi(client).views.update({ id: 'db1', viewId: 'v1', patch: { totals: { ptotal: 'sum' } } });
    expect(updateView).toHaveBeenCalledWith({ id: 'db1', viewId: 'v1', patch: { totals: { ptotal: 'sum' } } });
  });
});

describe('DatabasesApi — formula updates', () => {
  it('updateProperty passes a new formula through', async () => {
    const { client, updateProperty } = makeClient();
    await new DatabasesApi(client).updateProperty({ id: 'db1', propertyId: 'Total', formula: 'prop("Price") + 1' });
    expect(updateProperty).toHaveBeenCalledWith({ id: 'db1', propertyId: 'Total', formula: 'prop("Price") + 1' });
  });

  it('a formula property needs its formula at compile time', () => {
    // @ts-expect-error — type 'formula' without formula is not a PropertyAddInput.
    const missing: import('./databases.js').PropertyAddInput = { id: 'db1', name: 'Total', type: 'formula' };
    expect(missing.type).toBe('formula');
  });
});
