import type { TrpcClient } from './client.js';
import type { DecisionComment } from './types/comment.js';

export interface DecisionCommentListInput {
  workspaceId: string;
  /** A decision's row id, or its label (`D-0042`). */
  decisionId: string;
}

export interface DecisionCommentCreateInput {
  workspaceId: string;
  /** A decision's row id, or its label (`D-0042`). */
  decisionId: string;
  /** Markdown. Mention members with `@[Name](userId)` — see `workspaces.listMembers()`. */
  body: string;
}

export interface DecisionCommentUpdateInput {
  commentId: string;
  body: string;
}

/**
 * Discussion on a Decision: one flat thread under the record. There are no
 * replies and no anchored threads (compare `pageComments`). View access is the
 * commenting gate: whoever can read a decision can comment on it, and a draft
 * is open only to the people who may confirm it. Editing and deleting are
 * author-only.
 */
export class DecisionCommentsApi {
  constructor(private client: TrpcClient) {}

  /** Oldest first. */
  async list(input: DecisionCommentListInput): Promise<DecisionComment[]> {
    return await this.client.decisionComment.list.query(input) as DecisionComment[];
  }

  async create(input: DecisionCommentCreateInput): Promise<DecisionComment> {
    return await this.client.decisionComment.create.mutate(input) as DecisionComment;
  }

  async update(input: DecisionCommentUpdateInput): Promise<DecisionComment> {
    return await this.client.decisionComment.update.mutate(input) as DecisionComment;
  }

  async delete(commentId: string): Promise<{ success: boolean }> {
    return await this.client.decisionComment.delete.mutate({
      commentId,
    }) as { success: boolean };
  }
}
