import { describe, it, expect, vi } from 'vitest';
import { ProjectUpdatesApi } from './projectUpdates.js';
import type { TrpcClient } from './client.js';

function makeApi() {
  const calls = {
    list: vi.fn().mockResolvedValue([{ id: 'u1' }]),
    add: vi.fn().mockResolvedValue({ id: 'u2' }),
    delete: vi.fn().mockResolvedValue({ id: 'u1' }),
  };
  const client = {
    projectUpdate: {
      list: { query: calls.list },
      add: { mutate: calls.add },
      delete: { mutate: calls.delete },
    },
  } as unknown as TrpcClient;
  return { api: new ProjectUpdatesApi(client), calls };
}

describe('ProjectUpdatesApi', () => {
  it('lists a project\'s updates, leaving the limit to the server by default', async () => {
    const { api, calls } = makeApi();

    await api.list('p1');
    await api.list('p1', { limit: 3 });

    expect(calls.list).toHaveBeenNthCalledWith(1, { projectId: 'p1', limit: undefined });
    expect(calls.list).toHaveBeenNthCalledWith(2, { projectId: 'p1', limit: 3 });
  });

  it('posts an update with its health', async () => {
    const { api, calls } = makeApi();

    await api.add({
      projectId: 'p1',
      content: 'Waiting on the partner\'s written yes.',
      health: 'at-risk',
    });

    expect(calls.add).toHaveBeenCalledWith({
      projectId: 'p1',
      content: 'Waiting on the partner\'s written yes.',
      health: 'at-risk',
    });
  });

  it('deletes by update id', async () => {
    const { api, calls } = makeApi();

    await api.delete('u1');

    expect(calls.delete).toHaveBeenCalledWith({ updateId: 'u1' });
  });
});
