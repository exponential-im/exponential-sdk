import { describe, it, expect, vi } from 'vitest';
import { ActionsApi, splitAssigneeRefs } from './actions.js';
import type { TrpcClient } from './client.js';

function makeApi() {
  const assign = vi.fn().mockResolvedValue({ id: 'a1' });
  const unassign = vi.fn().mockResolvedValue({ id: 'a1' });
  const create = vi.fn().mockResolvedValue({ id: 'a1' });
  const quickCreate = vi.fn().mockResolvedValue({ action: { id: 'a1' } });
  const update = vi.fn().mockResolvedValue({ id: 'a1' });
  const client = {
    action: {
      assign: { mutate: assign },
      unassign: { mutate: unassign },
      create: { mutate: create },
      quickCreate: { mutate: quickCreate },
      update: { mutate: update },
    },
  };
  return { api: new ActionsApi(client as unknown as TrpcClient), assign, unassign, create, quickCreate, update };
}

describe('splitAssigneeRefs', () => {
  it('splits ids from emails, accepts comma lists, and dedupes', () => {
    expect(splitAssigneeRefs(['u1,ada@example.com', ' u2 ', 'u1', ''])).toEqual({
      userIds: ['u1', 'u2'],
      emails: ['ada@example.com'],
    });
  });
});

describe('ActionsApi assignees', () => {
  it('assign sends ids and emails to action.assign', async () => {
    const { api, assign } = makeApi();
    await api.assign('a1', { userIds: ['u1'], emails: ['ada@example.com'] });
    expect(assign).toHaveBeenCalledWith({ actionId: 'a1', userIds: ['u1'], emails: ['ada@example.com'] });
  });

  it('assign by email alone sends an empty userIds list', async () => {
    const { api, assign } = makeApi();
    await api.assign('a1', { emails: ['ada@example.com'] });
    expect(assign).toHaveBeenCalledWith({ actionId: 'a1', userIds: [], emails: ['ada@example.com'] });
  });

  it('unassign all clears every assignee', async () => {
    const { api, unassign } = makeApi();
    await api.unassign('a1', { all: true });
    expect(unassign).toHaveBeenCalledWith({ actionId: 'a1', userIds: [], all: true });
  });

  it('create forwards assigneeIds and assigneeEmails', async () => {
    const { api, create } = makeApi();
    await api.create({ name: 'Follow up', assigneeIds: ['u1'], assigneeEmails: ['ada@example.com'] });
    expect(create).toHaveBeenCalledWith({ name: 'Follow up', assigneeIds: ['u1'], assigneeEmails: ['ada@example.com'] });
  });
});

describe('ActionsApi.quickCreate', () => {
  it('passes workspaceId and projectId through to action.quickCreate', async () => {
    const { api, quickCreate } = makeApi();
    await api.quickCreate({ name: 'buy hinges for kitchen project', workspaceId: 'ws1', projectId: 'p1' });
    expect(quickCreate).toHaveBeenCalledWith({
      name: 'buy hinges for kitchen project',
      workspaceId: 'ws1',
      projectId: 'p1',
    });
  });
});

describe('ActionsApi.update', () => {
  it('sends projectId null to take an action out of its project', async () => {
    const { api, update } = makeApi();
    await api.update({ id: 'a1', projectId: null });
    expect(update).toHaveBeenCalledWith({ id: 'a1', projectId: null });
  });
});
