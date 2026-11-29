import type { TrpcClient } from './client.js';
import type { Action, KanbanStatus, Priority } from './types/action.js';

export interface ActionsListOptions {
  projectId?: string;
  status?: KanbanStatus;
  assigneeId?: string;
}

export interface ActionsKanbanOptions {
  projectId?: string;
  status?: KanbanStatus;
  assigneeId?: string;
}

export type ActionStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'DELETED' | 'DRAFT';

export interface ActionCreateInput {
  name: string;
  description?: string;
  projectId?: string;
  workspaceId?: string;
  dueDate?: Date;
  scheduledStart?: Date;
  scheduledEnd?: Date;
  duration?: number;
  priority?: Priority;
  status?: ActionStatus;
  epicId?: string;
  effortEstimate?: number;
  blockedByIds?: string[];
  /** Users to assign, by id. Each must be assignable in the action's project or workspace, or the create is NOT_FOUND. */
  assigneeIds?: string[];
  /** Users to assign, by email (case-insensitive). Checked exactly like `assigneeIds`. */
  assigneeEmails?: string[];
}

/**
 * Quick add: one line of natural language ("call Ana tomorrow for kitchen
 * project"). The app parses dates out of it and matches an explicitly named
 * project ("for X project", "add to X", "on X project", "X project") among
 * the open projects of one workspace.
 */
export interface ActionQuickCreateInput {
  /** The text to parse into the action's name, dates and project. */
  name: string;
  /**
   * The workspace to file into and to match project names in. Without it:
   * the project's workspace, else your default workspace, else Personal.
   */
  workspaceId?: string;
  /** File into this project and skip project matching. Its workspace wins. */
  projectId?: string;
  priority?: Priority;
  /** Parse dates and project names out of `name` (default true). */
  parseNaturalLanguage?: boolean;
  /** Pillars to tag the capture with: active Pillars of one workspace. */
  tagIds?: string[];
}

export interface ActionQuickCreateResult {
  success: boolean;
  message: string;
  title: string;
  url: string;
  action: {
    id: string;
    name: string;
    priority: string;
    status: string;
    dueDate: Date | string | null;
    project: { id: string; name: string } | null;
  };
  parsing: {
    originalInput: string;
    datePhrase: string | null;
    projectPhrase: string | null;
    matchedProject: { id: string; name: string } | null;
  } | null;
}

/**
 * Who to add or remove: user ids, emails, or both. {@link splitAssigneeRefs}
 * builds one from mixed `id|email` strings.
 */
export interface AssigneeRefs {
  userIds?: string[];
  emails?: string[];
}

/**
 * Split mixed assignee references (`--assignee` values, say) into ids and
 * emails: anything containing `@` is an email. Accepts comma-separated items.
 */
export function splitAssigneeRefs(refs: string[]): Required<AssigneeRefs> {
  const items = refs.flatMap((r) => r.split(',')).map((r) => r.trim()).filter(Boolean);
  return {
    userIds: [...new Set(items.filter((r) => !r.includes('@')))],
    emails: [...new Set(items.filter((r) => r.includes('@')))],
  };
}

export interface ActionUpdateInput {
  id: string;
  name?: string;
  description?: string;
  /** A project to move to, or `null` to take the action out of its project (its workspace stays). */
  projectId?: string | null;
  workspaceId?: string | null;
  dueDate?: Date | null;
  scheduledStart?: Date | null;
  scheduledEnd?: Date | null;
  duration?: number | null;
  priority?: Priority;
  status?: ActionStatus;
  kanbanStatus?: KanbanStatus;
  epicId?: string | null;
  effortEstimate?: number | null;
  blockedByIds?: string[];
}

export interface ActionUpsertBySourceInput {
  /** Convention for the Daily worklog: `claude-session`. */
  sourceType: string;
  /** The conversation id — re-running with the same pair updates, never duplicates. */
  sourceId: string;
  name: string;
  workspaceId: string;
  description?: string;
  /** Must live in `workspaceId`, or the call is NOT_FOUND. */
  projectId?: string | null;
  /** Must belong to a product in `workspaceId`, or the call is NOT_FOUND. */
  ticketId?: string | null;
}

export interface ActionUpsertBySourceResult {
  action: Action & {
    ticket?: { id: string; number: number; shortId: string | null; productId: string } | null;
  };
  outcome: 'created' | 'updated';
}

/** One action as returned inside a {@link TodaysActions} group. */
export interface TodaysActionRow {
  id: string;
  name: string;
  status: string;
  scheduledStart: Date | null;
  dueDate: Date | null;
  projectName: string | null;
  workspaceName: string | null;
}

export interface TodaysActionsGroup {
  /** Total in this group — may exceed `actions.length`, which is capped at 50. */
  count: number;
  actions: TodaysActionRow[];
}

export interface TodaysActions {
  overdue: TodaysActionsGroup;
  today: TodaysActionsGroup;
  inbox: TodaysActionsGroup;
}

export interface OverdueTriageRow extends Omit<TodaysActionRow, 'status' | 'workspaceName'> {
  priority: string | null;
  daysOverdue: number;
}

export interface OverdueCohort {
  /** The exact instant every member is stamped with. */
  stampedAt: Date;
  daysOverdue: number;
  count: number;
  projectNames: string[];
  actionIds: string[];
  actions: OverdueTriageRow[];
}

export interface OverdueTriage {
  totalOverdue: number;
  /** How many of `totalOverdue` sit inside a cohort. */
  cohortCount: number;
  cohorts: OverdueCohort[];
  /** Individually-dated overdue actions — real debt, worth reading one by one. */
  loose: OverdueTriageRow[];
}

export class ActionsApi {
  constructor(private client: TrpcClient) {}

  async list(options: ActionsListOptions = {}): Promise<Action[]> {
    const { projectId, status, assigneeId } = options;
    let actions: Action[];

    if (projectId) {
      actions = await this.client.action.getProjectActions.query({
        projectId,
        assigneeId,
      }) as Action[];
    } else if (status) {
      actions = await this.client.action.getKanbanActions.query({
        kanbanStatus: status,
        assigneeId,
      }) as Action[];
    } else {
      actions = await this.client.action.getAll.query({
        assigneeId,
      }) as Action[];
    }

    // Match CLI behavior: hide completed/cancelled unless status specified
    if (!status) {
      actions = actions.filter(action =>
        action.status !== 'COMPLETED' &&
        action.status !== 'CANCELLED' &&
        action.kanbanStatus !== 'DONE' &&
        action.kanbanStatus !== 'CANCELLED'
      );
    }

    return actions;
  }

  /**
   * Actions whose `dueDate` falls today.
   *
   * Note this is a **narrow** slice: it excludes overdue actions, and excludes
   * anything scheduled for today that carries no due date. If you want "what
   * is on my plate", use {@link getTodaysActions} instead — this method will
   * happily report a quiet day on top of a large overdue pile.
   */
  async getToday(workspaceId?: string): Promise<Action[]> {
    return await this.client.action.getToday.query({
      workspaceId,
    }) as Action[];
  }

  /**
   * What is actually on the user's plate: the `/today` page's own partition,
   * pre-split into `overdue` / `today` / `inbox`.
   *
   * Prefer this over {@link getToday} for anything that reasons about the
   * user's day. `getToday` is a due-date-only slice that omits the overdue
   * pile entirely — on a real account that can mean returning 6 actions while
   * 40 sit overdue. This method uses the server-shared partition, so it agrees
   * with what the user is looking at by construction.
   *
   * Cross-workspace by default. Each group is capped at 50 rows; `count` is the
   * true total.
   */
  async getTodaysActions(workspaceId?: string): Promise<TodaysActions> {
    return await this.client.action.getTodaysActions.query({
      workspaceId,
    }) as TodaysActions;
  }

  /**
   * Why the overdue pile is the size it is.
   *
   * Splits overdue actions into **cohorts** — groups sharing one exact
   * timestamp, the fingerprint of a bulk write like a generated project plan —
   * and **loose** individually-dated debt. Cohort members were almost certainly
   * never individually due, so the honest disposition is {@link bulkDefer},
   * not another {@link bulkReschedule} that re-inflicts the pile tomorrow.
   */
  async getOverdueTriage(workspaceId?: string): Promise<OverdueTriage> {
    return await this.client.action.getOverdueTriage.query({
      workspaceId,
    }) as OverdueTriage;
  }

  /**
   * Move actions to a new do-date (`scheduledStart`), pushing `dueDate` forward
   * only where it would otherwise fall before it. Pass `null` to clear both —
   * though {@link bulkDefer} says that more clearly.
   */
  async bulkReschedule(actionIds: string[], dueDate: Date | null): Promise<{ count: number; actionIds: string[] }> {
    return await this.client.action.bulkReschedule.mutate({
      actionIds,
      dueDate,
    }) as { count: number; actionIds: string[] };
  }

  /**
   * Amnesty: clear the dates so actions fall back to their project backlog
   * untimed. For work that was never really due on the date it carries —
   * typically an overdue cohort. Kanban status is untouched.
   */
  async bulkDefer(actionIds: string[]): Promise<{ count: number; actionIds: string[]; message: string }> {
    return await this.client.action.bulkDefer.mutate({
      actionIds,
    }) as { count: number; actionIds: string[]; message: string };
  }

  async getByDateRange(start: Date, end: Date, workspaceId?: string): Promise<Action[]> {
    return await this.client.action.getByDateRange.query({
      startDate: start,
      endDate: end,
      workspaceId,
    }) as Action[];
  }

  async getKanban(options: ActionsKanbanOptions = {}): Promise<Action[]> {
    const { projectId, status, assigneeId } = options;

    return await this.client.action.getKanbanActions.query({
      projectId,
      kanbanStatus: status,
      assigneeId,
    }) as Action[];
  }

  async getProjectActions(projectId: string, assigneeId?: string): Promise<Action[]> {
    return await this.client.action.getProjectActions.query({
      projectId,
      assigneeId,
    }) as Action[];
  }

  async create(input: ActionCreateInput): Promise<Action> {
    return await this.client.action.create.mutate(input) as Action;
  }

  /**
   * Quick add (`action.quickCreate`): parses dates and an explicitly named
   * project out of `name`. Always lands in a workspace — `workspaceId`, else
   * the project's, else your default, else Personal — and only matches
   * projects inside it.
   */
  async quickCreate(input: ActionQuickCreateInput): Promise<ActionQuickCreateResult> {
    return await this.client.action.quickCreate.mutate(input) as ActionQuickCreateResult;
  }

  async update(input: ActionUpdateInput): Promise<Action> {
    return await this.client.action.update.mutate(input) as Action;
  }

  /**
   * Add assignees. Additive and idempotent: existing assignees stay, and
   * re-adding one is a no-op. Every user must be assignable in the action's
   * project, team or workspace, or the whole call is NOT_FOUND and nothing
   * changes. Remove with {@link unassign}; there is no replace-the-set call.
   */
  async assign(actionId: string, refs: AssigneeRefs): Promise<Action> {
    return await this.client.action.assign.mutate({
      actionId,
      userIds: refs.userIds ?? [],
      ...(refs.emails?.length ? { emails: refs.emails } : {}),
    }) as Action;
  }

  /**
   * Remove assignees by id or email; users who are not assigned are ignored.
   * Pass `{ all: true }` to clear every assignee.
   */
  async unassign(actionId: string, refs: AssigneeRefs & { all?: boolean }): Promise<Action> {
    return await this.client.action.unassign.mutate({
      actionId,
      userIds: refs.userIds ?? [],
      ...(refs.emails?.length ? { emails: refs.emails } : {}),
      ...(refs.all ? { all: true } : {}),
    }) as Action;
  }

  /**
   * One Action per external source: find by (workspaceId, sourceType,
   * sourceId), refresh its name and links, else create it. `outcome` says
   * which happened. Agents may call this; the created Action records the
   * agent's shadow user as creator with `source: "agent"` (ADR-0049).
   */
  async upsertBySource(input: ActionUpsertBySourceInput): Promise<ActionUpsertBySourceResult> {
    return await this.client.action.upsertBySource.mutate(input) as ActionUpsertBySourceResult;
  }
}
