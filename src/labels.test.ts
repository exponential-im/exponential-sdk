import { describe, it, expect, vi } from 'vitest';
import { LabelsApi, normaliseLabelRuleMatch } from './labels.js';
import type { TrpcClient } from './client.js';
import {
  PILLAR_CATEGORY,
  PILLAR_ONLY_ENTITY_TYPES,
  TAG_ENTITY_TYPES,
  TICKET_LABEL_RULE_KINDS,
  type TagEntityType,
} from './types/tag.js';

function makeClient() {
  const calls = {
    setEntityTags: vi.fn().mockResolvedValue({ entityType: 'decision', entityId: 'd1', tags: [] }),
    listForEntity: vi.fn().mockResolvedValue([]),
  };
  const client = {
    tag: {
      setEntityTags: { mutate: calls.setEntityTags },
      listForEntity: { query: calls.listForEntity },
    },
  } as unknown as TrpcClient;
  return { api: new LabelsApi(client), ...calls };
}

describe('TagEntityType', () => {
  it("matches the server's tagEntityTypeSchema", () => {
    expect(TAG_ENTITY_TYPES).toEqual([
      'action',
      'ticket',
      'feature',
      'epic',
      'project',
      'goal',
      'resource',
      'recurringTask',
      'decision',
    ]);
  });

  it('lists the Pillar-only types, and decision is not one of them', () => {
    expect(PILLAR_ONLY_ENTITY_TYPES).toEqual(['project', 'goal', 'resource', 'recurringTask']);
    expect(PILLAR_ONLY_ENTITY_TYPES).not.toContain('decision');
    expect(PILLAR_CATEGORY).toBe('pillar');
  });
});

describe('LabelsApi on a decision', () => {
  it('sets the whole tag set on a decision', async () => {
    const { api, setEntityTags } = makeClient();
    const result = await api.setEntityTags({
      entityType: 'decision',
      entityId: 'd1',
      tagIds: ['pillar-1', 'label-2'],
    });
    expect(setEntityTags).toHaveBeenCalledWith({
      entityType: 'decision',
      entityId: 'd1',
      tagIds: ['pillar-1', 'label-2'],
    });
    expect(result.entityType).toBe('decision');
  });

  it("reads a decision's tags", async () => {
    const { api, listForEntity } = makeClient();
    listForEntity.mockResolvedValueOnce([{ id: 'pillar-1', category: 'pillar' }]);
    const tags = await api.listForEntity({ entityType: 'decision', entityId: 'd1' });
    expect(listForEntity).toHaveBeenCalledWith({ entityType: 'decision', entityId: 'd1' });
    expect(tags).toHaveLength(1);
  });

  it.each(['project', 'goal', 'resource', 'recurringTask'] satisfies TagEntityType[])(
    'passes %s through as an entity type',
    async (entityType) => {
      const { api, listForEntity } = makeClient();
      await api.listForEntity({ entityType, entityId: '1' });
      expect(listForEntity).toHaveBeenCalledWith({ entityType, entityId: '1' });
    },
  );
});

describe('LabelsApi ticket label rules', () => {
  function makeRulesClient() {
    const rule = {
      id: 'r1',
      kind: 'REPO',
      match: 'clear-initiative/clear-api',
      createdAt: new Date('2026-11-29'),
      tag: { id: 't1', name: 'clear-api', slug: 'clear-api', color: 'avatar-blue', category: null, workspaceId: 'ws1' },
    };
    const calls = {
      listTicketLabelRules: vi.fn().mockResolvedValue([{ ...rule, matchLabel: rule.match }]),
      createTicketLabelRule: vi.fn().mockResolvedValue(rule),
      deleteTicketLabelRule: vi.fn().mockResolvedValue({ id: 'r1' }),
    };
    const client = {
      tag: {
        listTicketLabelRules: { query: calls.listTicketLabelRules },
        createTicketLabelRule: { mutate: calls.createTicketLabelRule },
        deleteTicketLabelRule: { mutate: calls.deleteTicketLabelRule },
      },
    } as unknown as TrpcClient;
    return { api: new LabelsApi(client), ...calls };
  }

  it("lists a workspace's rules", async () => {
    const { api, listTicketLabelRules } = makeRulesClient();
    const rules = await api.listRules('ws1');
    expect(listTicketLabelRules).toHaveBeenCalledWith({ workspaceId: 'ws1' });
    expect(rules[0]?.matchLabel).toBe('clear-initiative/clear-api');
  });

  it('creates a rule with exactly the server fields', async () => {
    const { api, createTicketLabelRule } = makeRulesClient();
    const input = { workspaceId: 'ws1', kind: 'REPO' as const, match: 'CLEAR-Initiative/clear-api', tagId: 't1' };
    const rule = await api.createRule({ ...input, extra: 'dropped' } as typeof input);
    expect(createTicketLabelRule).toHaveBeenCalledWith(input);
    expect(rule.id).toBe('r1');
  });

  it('deletes a rule by id', async () => {
    const { api, deleteTicketLabelRule } = makeRulesClient();
    await expect(api.deleteRule('r1')).resolves.toEqual({ id: 'r1' });
    expect(deleteTicketLabelRule).toHaveBeenCalledWith({ id: 'r1' });
  });

  it('passes a FORBIDDEN error through', async () => {
    const { api, createTicketLabelRule } = makeRulesClient();
    createTicketLabelRule.mockRejectedValueOnce(new Error('FORBIDDEN'));
    await expect(
      api.createRule({ workspaceId: 'ws1', kind: 'TYPE', match: 'bug', tagId: 't1' }),
    ).rejects.toThrow('FORBIDDEN');
  });

  it('lists the rule kinds in server order', () => {
    expect(TICKET_LABEL_RULE_KINDS).toEqual(['REPO', 'EPIC', 'TYPE', 'PRODUCT']);
  });
});

describe('normaliseLabelRuleMatch', () => {
  it.each([
    ['CLEAR-Initiative/clear-api', 'clear-initiative/clear-api'],
    ['  owner/name  ', 'owner/name'],
    ['https://github.com/CLEAR-Initiative/clear-api', 'clear-initiative/clear-api'],
    ['https://github.com/o/n/pull/12', 'o/n'],
    ['https://www.github.com/o/n.git', 'o/n'],
    ['https://api.github.com/repos/O/N/pulls/1', 'o/n'],
    ['git@github.com:O/N.git', 'o/n'],
  ])('normalises the repo %s', (raw, expected) => {
    expect(normaliseLabelRuleMatch('REPO', raw)).toBe(expected);
  });

  it.each(['', '   ', 'just-a-name', 'https://gitlab.com/o/n', 'https://api.github.com/users/o'])(
    'rejects the repo %j',
    (raw) => {
      expect(normaliseLabelRuleMatch('REPO', raw)).toBeNull();
    },
  );

  it('upper-cases a type and trims ids', () => {
    expect(normaliseLabelRuleMatch('TYPE', ' bug ')).toBe('BUG');
    expect(normaliseLabelRuleMatch('EPIC', ' cmx123 ')).toBe('cmx123');
    expect(normaliseLabelRuleMatch('PRODUCT', 'p1')).toBe('p1');
    expect(normaliseLabelRuleMatch('EPIC', ' ')).toBeNull();
  });
});
