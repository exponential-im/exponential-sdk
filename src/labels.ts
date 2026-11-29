import type { TrpcClient } from './client.js';
import type {
  Tag,
  TagEntityType,
  TagListResult,
  TicketLabelRule,
  TicketLabelRuleKind,
} from './types/tag.js';

export interface LabelListOptions {
  workspaceId?: string;
  category?: string | null;
}

export interface LabelCreateInput {
  workspaceId: string;
  name: string;
  color: string;
  description?: string;
  category?: string | null;
}

export interface SetEntityTagsInput {
  entityType: TagEntityType;
  entityId: string;
  tagIds: string[];
}

export interface ListForEntityInput {
  entityType: TagEntityType;
  entityId: string;
}

export interface SetEntityTagsResult {
  entityType: TagEntityType;
  entityId: string;
  tags: Tag[];
}

export interface CreateLabelRuleInput {
  workspaceId: string;
  kind: TicketLabelRuleKind;
  /**
   * `REPO`: `owner/name` or a GitHub URL. `TYPE`: a ticket type in any case.
   * `EPIC` and `PRODUCT`: the epic or product id.
   */
  match: string;
  /** The label to add: a workspace label or a global one. */
  tagId: string;
}

const REPO_SEGMENT = /^[A-Za-z0-9_.-]+$/;

/** Lowercase `owner/name` from a GitHub web, API or SSH URL; null otherwise. */
function repoFromUrl(url: string): string | null {
  let segments: string[];
  const ssh = /^git@github\.com:(.+)$/i.exec(url);
  if (ssh) {
    segments = ssh[1]!.split('/');
  } else {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    segments = parsed.pathname.split('/').filter((s) => s.length > 0);
    if (host === 'api.github.com') {
      if (segments[0] !== 'repos') return null;
      segments = segments.slice(1);
    } else if (host !== 'github.com' && host !== 'www.github.com') {
      return null;
    }
  }
  const owner = segments[0];
  const name = segments[1]?.replace(/\.git$/i, '');
  if (!owner || !name || !REPO_SEGMENT.test(owner) || !REPO_SEGMENT.test(name)) return null;
  return `${owner}/${name}`.toLowerCase();
}

/**
 * The `match` the server stores for a rule, so a caller can tell whether a
 * rule already exists before it creates one. Same rules as the server:
 * `REPO` becomes lowercase `owner/name` (from `owner/name` or a GitHub URL),
 * `TYPE` becomes upper case, `EPIC` and `PRODUCT` are trimmed. Null when the
 * value is empty, or is not a repo for `REPO`.
 */
export function normaliseLabelRuleMatch(kind: TicketLabelRuleKind, raw: string): string | null {
  const value = raw.trim();
  if (value.length === 0) return null;
  if (kind === 'REPO') {
    const fromUrl = repoFromUrl(value);
    if (fromUrl) return fromUrl;
    return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value) ? value.toLowerCase() : null;
  }
  if (kind === 'TYPE') return value.toUpperCase();
  return value;
}

/**
 * Labels API. Backed by the server's `tag.*` tRPC procedures. "Label" is the
 * user-facing word for a Tag (specifically when `category` is null).
 */
export class LabelsApi {
  constructor(private client: TrpcClient) {}

  async list(options: LabelListOptions = {}): Promise<TagListResult> {
    return (await this.client.tag.list.query({
      workspaceId: options.workspaceId,
      category: options.category,
    })) as TagListResult;
  }

  async create(input: LabelCreateInput): Promise<Tag> {
    return (await this.client.tag.create.mutate({
      workspaceId: input.workspaceId,
      name: input.name,
      color: input.color,
      description: input.description,
      category: input.category,
    })) as Tag;
  }

  async setEntityTags(input: SetEntityTagsInput): Promise<SetEntityTagsResult> {
    return (await this.client.tag.setEntityTags.mutate(input)) as SetEntityTagsResult;
  }

  async listForEntity(input: ListForEntityInput): Promise<Tag[]> {
    return (await this.client.tag.listForEntity.query(input)) as Tag[];
  }

  /**
   * A workspace's ticket label rules, with `matchLabel` naming each rule's
   * epic or product. Any workspace member can read them.
   */
  async listRules(workspaceId: string): Promise<TicketLabelRule[]> {
    return (await this.client.tag.listTicketLabelRules.query({ workspaceId })) as TicketLabelRule[];
  }

  /**
   * Add a ticket label rule. Owners and admins only: anyone else gets
   * FORBIDDEN. Adding a rule that already exists returns the existing one.
   * Rules only add labels to tickets; they never remove one.
   */
  async createRule(input: CreateLabelRuleInput): Promise<TicketLabelRule> {
    return (await this.client.tag.createTicketLabelRule.mutate({
      workspaceId: input.workspaceId,
      kind: input.kind,
      match: input.match,
      tagId: input.tagId,
    })) as TicketLabelRule;
  }

  /**
   * Delete a ticket label rule. Owners and admins only. Tickets keep the
   * labels the rule already added.
   */
  async deleteRule(id: string): Promise<{ id: string }> {
    return await this.client.tag.deleteTicketLabelRule.mutate({ id });
  }
}
