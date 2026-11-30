import { describe, it, expect, vi } from 'vitest';
import { ProjectsApi } from './projects.js';
import type { TrpcClient } from './client.js';

function makeApi(
  current: Record<string, unknown> = {
    id: 'p1',
    name: 'Existing name',
    status: 'ON_HOLD',
    priority: 'HIGH',
  },
) {
  const calls = {
    getAll: vi.fn().mockResolvedValue([]),
    list: vi.fn().mockResolvedValue({ items: [], nextCursor: null }),
    getById: vi.fn().mockResolvedValue(current),
    create: vi.fn().mockResolvedValue({ id: 'p2' }),
    update: vi.fn().mockResolvedValue({ id: 'p1' }),
    delete: vi.fn().mockResolvedValue({ id: 'p1' }),
  };
  const client = {
    project: {
      getAll: { query: calls.getAll },
      list: { query: calls.list },
      getById: { query: calls.getById },
      create: { mutate: calls.create },
      update: { mutate: calls.update },
      delete: { mutate: calls.delete },
    },
  } as unknown as TrpcClient;
  return { api: new ProjectsApi(client), calls };
}

describe('ProjectsApi reads', () => {
  it('lists without actions by default', async () => {
    const { api, calls } = makeApi();

    await api.list({ workspaceId: 'ws1' });

    expect(calls.getAll).toHaveBeenCalledWith({
      workspaceId: 'ws1',
      include: undefined,
    });
  });

  it('passes a name search to getAll', async () => {
    const { api, calls } = makeApi();
    await api.list({ workspaceId: 'ws1', query: 'kitchen' });
    expect(calls.getAll).toHaveBeenCalledWith({ workspaceId: 'ws1', include: undefined, query: 'kitchen' });
  });

  it('pages through project.list with query, limit and cursor', async () => {
    const { api, calls } = makeApi();
    await api.page({ workspaceId: 'ws1', query: 'kitchen', limit: 5, cursor: 'p9' });
    expect(calls.list).toHaveBeenCalledWith({ workspaceId: 'ws1', query: 'kitchen', limit: 5, cursor: 'p9' });
  });

  it('gets one project by id, slug or compound slug-cuid', async () => {
    const { api, calls } = makeApi();

    await api.get('my_project-cmjoko5550000rz03x4eqvycy');

    expect(calls.getById).toHaveBeenCalledWith({
      id: 'my_project-cmjoko5550000rz03x4eqvycy',
    });
  });
});

describe('ProjectsApi.update', () => {
  // `project.update` requires name/status/priority on every call. A caller who
  // only wants to rename must not have their status and priority reset to
  // whatever default the CLI felt like sending — the current values are read
  // back and re-sent instead.
  it('fills the required fields from the current project', async () => {
    const { api, calls } = makeApi();

    await api.update({ id: 'p1', name: 'Renamed' });

    expect(calls.getById).toHaveBeenCalledWith({ id: 'p1' });
    expect(calls.update).toHaveBeenCalledWith({
      id: 'p1',
      name: 'Renamed',
      status: 'ON_HOLD',
      priority: 'HIGH',
    });
  });

  it('skips the read when all three required fields are supplied', async () => {
    const { api, calls } = makeApi();

    await api.update({
      id: 'p1',
      name: 'Renamed',
      status: 'COMPLETED',
      priority: 'LOW',
    });

    expect(calls.getById).not.toHaveBeenCalled();
    expect(calls.update).toHaveBeenCalledWith({
      id: 'p1',
      name: 'Renamed',
      status: 'COMPLETED',
      priority: 'LOW',
    });
  });

  it('sends nothing the caller did not name beyond the required three', async () => {
    const { api, calls } = makeApi();

    await api.update({ id: 'p1', status: 'COMPLETED' });

    const sent = calls.update.mock.calls[0]![0] as Record<string, unknown>;
    expect(Object.keys(sent).sort()).toEqual([
      'id',
      'name',
      'priority',
      'status',
    ]);
    expect('workspaceId' in sent).toBe(false);
    expect('productId' in sent).toBe(false);
  });

  it('passes an explicit null through as an unlink', async () => {
    const { api, calls } = makeApi();

    await api.update({ id: 'p1', productId: null });

    expect(calls.update).toHaveBeenCalledWith({
      id: 'p1',
      name: 'Existing name',
      status: 'ON_HOLD',
      priority: 'HIGH',
      productId: null,
    });
  });

  it('falls back to sane defaults when the project has no status or priority', async () => {
    const { api, calls } = makeApi({
      id: 'p1',
      name: 'Existing name',
      status: null,
      priority: null,
    });

    await api.update({ id: 'p1', name: 'Renamed' });

    expect(calls.update).toHaveBeenCalledWith({
      id: 'p1',
      name: 'Renamed',
      status: 'ACTIVE',
      priority: 'NONE',
    });
  });

  it('replaces key result links when named', async () => {
    const { api, calls } = makeApi();

    await api.update({ id: 'p1', keyResultIds: [] });

    expect(calls.update).toHaveBeenCalledWith(
      expect.objectContaining({ keyResultIds: [] }),
    );
  });
});

describe('ProjectsApi.delete', () => {
  it('deletes by id', async () => {
    const { api, calls } = makeApi();

    await api.delete('p1');

    expect(calls.delete).toHaveBeenCalledWith({ id: 'p1' });
  });
});

describe('ProjectsApi.create', () => {
  // The server requires status and priority on every create; a caller who
  // only names the project gets the same defaults the app's form uses.
  it('defaults status to ACTIVE and priority to NONE', async () => {
    const { api, calls } = makeApi();

    await api.create({ name: 'New project', workspaceId: 'ws1' });

    expect(calls.create).toHaveBeenCalledWith({
      name: 'New project',
      workspaceId: 'ws1',
      status: 'ACTIVE',
      priority: 'NONE',
    });
  });

  it('passes explicit status, priority and links through', async () => {
    const { api, calls } = makeApi();

    await api.create({
      name: 'New project',
      status: 'ON_HOLD',
      priority: 'HIGH',
      productId: 'prod1',
      goalIds: ['12'],
    });

    expect(calls.create).toHaveBeenCalledWith({
      name: 'New project',
      status: 'ON_HOLD',
      priority: 'HIGH',
      productId: 'prod1',
      goalIds: ['12'],
    });
  });
});
