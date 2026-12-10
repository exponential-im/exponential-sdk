import { createTRPCClient, httpBatchLink, TRPCClientError } from '@trpc/client';
import superjson from 'superjson';
import type {
  CeremonyAddAgendaItemInput,
  CeremonyCreateInput,
  CeremonyImportInput,
  CeremonyListOccurrencesInput,
  CeremonySaveMyUpdateInput,
  CeremonyUpdateInput,
} from './ceremonies.js';
import type {
  PositionCreateInput,
  PositionImportInput,
  PositionUpdateInput,
} from './positions.js';
import type { TagEntityType } from './types/tag.js';
import type { ActionQuickCreateInput } from './actions.js';

type ActionInput = {
  assigneeId?: string;
};

type KanbanInput = {
  projectId?: string;
  assigneeId?: string;
  kanbanStatus?: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';
};

type TodayInput = {
  workspaceId?: string;
};

type DateRangeInput = {
  startDate: Date;
  endDate: Date;
  workspaceId?: string;
};

type ProjectInput = {
  include?: {
    actions?: boolean;
  };
  workspaceId?: string;
};

/**
 * `project.update` as the server declares it: `name`, `status` and `priority`
 * are REQUIRED on every call, the rest are optional and only written when
 * present. `ProjectsApi.update` fills the required three from the current
 * project so callers can still pass a partial.
 */
type ProjectUpdateApiInput = {
  id: string;
  name: string;
  status: 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  description?: string;
  productId?: string | null;
  workspaceId?: string | null;
  driId?: string | null;
  goalIds?: string[];
  outcomeIds?: string[];
  keyResultIds?: string[];
  lifeDomainIds?: number[];
  reviewDate?: Date | null;
  nextActionDate?: Date | null;
  startDate?: Date | null;
  endDate?: Date | null;
};

/**
 * `project.create` as the server declares it: `status` and `priority` are
 * required strings; `ProjectsApi.create` defaults them.
 */
type ProjectCreateApiInput = {
  name: string;
  status: 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';
  description?: string;
  workspaceId?: string;
  productId?: string | null;
  driId?: string | null;
  teamId?: string;
  goalIds?: string[];
  keyResultIds?: string[];
  lifeDomainIds?: number[];
  reviewDate?: Date | null;
  nextActionDate?: Date | null;
  startDate?: Date | null;
  endDate?: Date | null;
};

/** `database.*` view settings as the server validates them (ADR-0078, ADR-0089). */
type DatabaseViewInput = {
  sort?: { propertyId: string; direction: 'asc' | 'desc' };
  filters: { propertyId: string; op: string; value?: unknown }[];
  hiddenPropertyIds: string[];
  propertyOrder: string[];
  columnWidths?: Record<string, number>;
};

/** `database.updateView`'s patch as the server validates it: any subset; `sort: null` clears. */
type DatabaseViewPatchInput = {
  name?: string;
  layout?: 'table' | 'board' | 'gallery';
  sort?: { propertyId: string; direction: 'asc' | 'desc' } | null;
  filters?: { propertyId: string; op: string; value?: unknown }[];
  hiddenPropertyIds?: string[];
  propertyOrder?: string[];
  columnWidths?: Record<string, number>;
  totals?: Record<string, 'count' | 'sum' | 'avg' | 'min' | 'max'>;
};

type ActionStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'DELETED' | 'DRAFT';
type ActionKanbanStatus = 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';
type ActionPriority = 'Quick' | 'Scheduled' | '1st Priority' | '2nd Priority' | '3rd Priority' | '4th Priority' | '5th Priority' | 'Errand' | 'Remember' | 'Watch' | 'Someday Maybe';

type ActionCreateInput = {
  name: string;
  description?: string;
  projectId?: string;
  workspaceId?: string;
  dueDate?: Date;
  scheduledStart?: Date;
  scheduledEnd?: Date;
  duration?: number;
  priority?: ActionPriority;
  status?: ActionStatus;
  epicId?: string;
  effortEstimate?: number;
  blockedByIds?: string[];
  assigneeIds?: string[];
  assigneeEmails?: string[];
};

type ActionAssignInput = { actionId: string; userIds?: string[]; emails?: string[] };
type ActionUnassignInput = ActionAssignInput & { all?: boolean };

// ── Goals (objectives) and key results ──────────────────────────────────────
// Objectives are `Goal` rows with INTEGER ids; key results are `KeyResult` rows
// with cuid ids. `period` is a free-form string ("Q3-2026", "Annual-2026").

type GoalStatusInput = 'planned' | 'active' | 'completed' | 'archived';
/** Reads and `updateGoalStatus` also accept `on-hold`; `updateGoal` does not. */
type GoalQueryStatusInput = GoalStatusInput | 'on-hold';

type GoalCreateProcedureInput = {
  title: string;
  description?: string;
  whyThisGoal?: string;
  notes?: string;
  dueDate?: Date;
  period?: string;
  status?: GoalStatusInput;
  lifeDomainId?: number;
  projectId?: string;
  outcomeIds?: string[];
  driUserId?: string;
  workspaceId?: string;
  parentGoalId?: number;
  icon?: string | null;
  iconColor?: string | null;
};

type GoalUpdateProcedureInput = {
  id: number;
  title?: string;
  description?: string | null;
  whyThisGoal?: string | null;
  notes?: string | null;
  dueDate?: Date | null;
  period?: string | null;
  status?: GoalStatusInput;
  lifeDomainId?: number | null;
  projectId?: string | null;
  projectIds?: string[];
  outcomeIds?: string[];
  driUserId?: string | null;
  workspaceId?: string | null;
  parentGoalId?: number | null;
  displayOrder?: number;
  icon?: string | null;
  iconColor?: string | null;
};

type KeyResultStatusInput =
  | 'not-started'
  | 'on-track'
  | 'at-risk'
  | 'off-track'
  | 'achieved';

type KeyResultUnitInput = 'percent' | 'count' | 'currency' | 'hours' | 'custom';

type KeyResultCreateProcedureInput = {
  goalId: number;
  title: string;
  description?: string;
  targetValue: number;
  startValue?: number;
  currentValue?: number;
  unit?: KeyResultUnitInput;
  unitLabel?: string;
  period: string;
  periodStart?: Date;
  periodEnd?: Date;
  driUserId?: string;
  workspaceId?: string;
};

type KeyResultUpdateProcedureInput = {
  id: string;
  title?: string;
  description?: string;
  targetValue?: number;
  currentValue?: number;
  startValue?: number;
  unit?: KeyResultUnitInput;
  unitLabel?: string;
  status?: KeyResultStatusInput;
  confidence?: number;
  driUserId?: string;
  goalId?: number;
};

type ActionUpdateInput = {
  id: string;
  name?: string;
  description?: string;
  projectId?: string | null;
  workspaceId?: string | null;
  dueDate?: Date | null;
  scheduledStart?: Date | null;
  scheduledEnd?: Date | null;
  duration?: number | null;
  priority?: ActionPriority;
  status?: ActionStatus;
  kanbanStatus?: ActionKanbanStatus;
  epicId?: string | null;
  effortEstimate?: number | null;
  blockedByIds?: string[];
};

type CalendarProviderInput = 'google' | 'microsoft';

type CalendarAccountSelectorInput = {
  provider?: CalendarProviderInput;
  accountId?: string;
};

type CalendarCreateEventPayload = {
  summary: string;
  description?: string;
  start: { dateTime: string; timeZone?: string };
  end: { dateTime: string; timeZone?: string };
  attendees?: Array<{ email: string }>;
  conferenceData?: {
    createRequest: {
      requestId: string;
      conferenceSolutionKey: { type: 'hangoutsMeet' };
    };
  };
  calendarId?: string;
  provider?: CalendarProviderInput;
};

type MeetingParticipantPersonInput = {
  userId?: string;
  contactId?: string;
  email?: string;
  name?: string;
};

type MeetingCreateProcedureInput = {
  title: string;
  transcription: string;
  description?: string;
  notes?: string;
  meetingDate?: Date;
  projectId?: string;
  workspaceId?: string;
  participants?: MeetingParticipantPersonInput[];
  durationSeconds?: number;
  externalId?: string;
};

type MeetingUpdateDetailsProcedureInput = {
  id: string;
  description?: string;
  notes?: string;
  summary?: string;
  transcription?: string;
  workspaceId?: string | null;
  meetingDate?: Date | null;
  durationSeconds?: number | null;
};

// ── Decisions (ADR-0060) ────────────────────────────────────────────────────
// One model behind both meeting panels: an OPEN QUESTION is a decision whose
// status is `OPEN`. Every procedure is workspace-scoped except
// `listForMeeting`, which resolves the workspace from the meeting.

type DecisionStatusInput =
  | 'OPEN'
  | 'PROPOSED'
  | 'ACCEPTED'
  | 'SUPERSEDED'
  | 'DEPRECATED';

type DecisionSourceInput = 'MEETING' | 'MANUAL' | 'AGENT';

type DecisionEvidenceInput = {
  turnIndex: number;
  speaker?: string | null;
  startTime?: number | null;
  text: string;
};

type DecisionDeciderProcedureInput = {
  userId?: string | null;
  name: string;
  email?: string | null;
};

type DecisionCreateProcedureInput = {
  workspaceId: string;
  title?: string | null;
  statement: string;
  body?: string | null;
  status?: DecisionStatusInput;
  source?: DecisionSourceInput;
  decidedAt?: Date | null;
  ownerId?: string | null;
  transcriptionSessionId?: string | null;
  occurrenceId?: string | null;
  productId?: string | null;
  projectId?: string | null;
  goalId?: number | null;
  keyResultId?: string | null;
  deciders?: DecisionDeciderProcedureInput[];
  evidence?: DecisionEvidenceInput[];
};

type DecisionUpdateProcedureInput = {
  workspaceId: string;
  decisionId: string;
  title?: string | null;
  statement?: string;
  body?: string | null;
  decidedAt?: Date | null;
  ownerId?: string | null;
  productId?: string | null;
  projectId?: string | null;
  goalId?: number | null;
  keyResultId?: string | null;
  adrDocumentId?: string | null;
};

type ActionUpsertBySourceInput = {
  sourceType: string;
  sourceId: string;
  name: string;
  workspaceId: string;
  description?: string;
  projectId?: string | null;
  ticketId?: string | null;
};

type TimeEntryCreateInput = {
  actionId: string;
  startedAt: Date;
  endedAt: Date;
  source?: 'manual' | 'claude-desktop' | 'agent-run' | 'meeting';
  status?: 'PROPOSED' | 'CONFIRMED';
  sourceRef?: string;
  note?: string;
  placementConfidence?: 'high' | 'medium' | 'low';
};

export interface TrpcClient {
  agentGuidance: {
    method: { query: (input?: { workspaceId?: string }) => Promise<unknown> };
    context: {
      query: (input: { workspaceId: string; projectId?: string }) => Promise<unknown>;
    };
  };
  transcription: {
    getAllTranscriptions: {
      query: (input?: {
        includeArchived?: boolean;
        workspaceId?: string;
        meetingType?: 'all' | 'mine' | 'one_on_one' | 'customer' | 'internal';
      }) => Promise<unknown[]>;
    };
    getById: { query: (input: { id: string }) => Promise<unknown> };
    createManualTranscription: {
      mutate: (input: MeetingCreateProcedureInput) => Promise<unknown>;
    };
    updateDetails: {
      mutate: (input: MeetingUpdateDetailsProcedureInput) => Promise<unknown>;
    };
    updateTitle: {
      mutate: (input: { id: string; title: string }) => Promise<unknown>;
    };
    deleteTranscription: {
      mutate: (input: { id: string }) => Promise<unknown>;
    };
    bulkDeleteTranscriptions: {
      mutate: (input: { ids: string[] }) => Promise<unknown>;
    };
  };
  calendar: {
    getAllConnectionStatuses: { query: () => Promise<unknown> };
    getCalendarAccounts: { query: () => Promise<unknown> };
    getEventsMultiCalendar: {
      query: (input: {
        timeMin?: Date;
        timeMax?: Date;
        maxResults?: number;
      }) => Promise<unknown[]>;
    };
    listCalendars: {
      query: (input?: CalendarAccountSelectorInput) => Promise<unknown[]>;
    };
    getCalendarPreferences: {
      query: (input?: CalendarAccountSelectorInput) => Promise<unknown>;
    };
    updateSelectedCalendars: {
      mutate: (
        input: CalendarAccountSelectorInput & { calendarIds: string[] },
      ) => Promise<unknown>;
    };
    syncCalendarList: {
      mutate: (input?: CalendarAccountSelectorInput) => Promise<unknown>;
    };
    createEvent: { mutate: (input: CalendarCreateEventPayload) => Promise<unknown> };
    disconnect: { mutate: (input?: CalendarAccountSelectorInput) => Promise<unknown> };
  };
  search: {
    global: {
      query: (input: { query: string; workspaceId?: string; limit?: number }) => Promise<unknown>;
    };
    knowledge: {
      query: (input: {
        query: string;
        workspaceId: string;
        limit?: number;
        sourceTypes?: ('transcription' | 'resource' | 'document' | 'page')[];
      }) => Promise<unknown>;
    };
  };
  action: {
    getAll: { query: (input?: ActionInput) => Promise<unknown[]> };
    getKanbanActions: { query: (input?: KanbanInput) => Promise<unknown[]> };
    getToday: { query: (input?: TodayInput) => Promise<unknown[]> };
    getTodaysActions: { query: (input?: TodayInput) => Promise<unknown> };
    getOverdueTriage: { query: (input?: TodayInput) => Promise<unknown> };
    getByDateRange: { query: (input: DateRangeInput) => Promise<unknown[]> };
    getProjectActions: { query: (input: { projectId: string; assigneeId?: string }) => Promise<unknown[]> };
    create: { mutate: (input: ActionCreateInput) => Promise<unknown> };
    update: { mutate: (input: ActionUpdateInput) => Promise<unknown> };
    /** Idempotent create keyed on (workspaceId, sourceType, sourceId). */
    upsertBySource: { mutate: (input: ActionUpsertBySourceInput) => Promise<unknown> };
    bulkReschedule: { mutate: (input: { actionIds: string[]; dueDate: Date | null }) => Promise<unknown> };
    bulkDefer: { mutate: (input: { actionIds: string[] }) => Promise<unknown> };
    assign: { mutate: (input: ActionAssignInput) => Promise<unknown> };
    unassign: { mutate: (input: ActionUnassignInput) => Promise<unknown> };
    quickCreate: { mutate: (input: ActionQuickCreateInput) => Promise<unknown> };
  };
  project: {
    getAll: { query: (input?: ProjectInput) => Promise<unknown[]> };
    getById: { query: (input: { id: string }) => Promise<unknown> };
    create: { mutate: (input: ProjectCreateApiInput) => Promise<unknown> };
    update: { mutate: (input: ProjectUpdateApiInput) => Promise<unknown> };
    delete: { mutate: (input: { id: string }) => Promise<unknown> };
  };
  workspace: {
    list: { query: () => Promise<unknown[]> };
    listMembers: { query: (input: { workspaceId: string }) => Promise<unknown[]> };
  };
  user: {
    /** Who the token signs in as — an agent's shadow user for an `exp_agent_…` key. */
    getCurrentUser: { query: () => Promise<unknown> };
  };
  // Positions (ADR-0068). Every write is humanOnlyProcedure.
  position: {
    list: { query: (input: { workspaceId: string }) => Promise<unknown> };
    coverage: { query: (input: { workspaceId: string }) => Promise<unknown> };
    create: { mutate: (input: PositionCreateInput) => Promise<unknown> };
    update: { mutate: (input: PositionUpdateInput) => Promise<unknown> };
    delete: { mutate: (input: { workspaceId: string; positionId: string }) => Promise<unknown> };
    setHolders: {
      mutate: (input: { workspaceId: string; positionId: string; userIds: string[] }) => Promise<unknown>;
    };
    importMany: { mutate: (input: PositionImportInput) => Promise<unknown> };
  };
  goal: {
    getById: { query: (input: { id: number }) => Promise<unknown> };
    getAllMyGoals: {
      query: (input?: {
        workspaceId?: string;
        period?: string;
        status?: GoalQueryStatusInput;
      }) => Promise<unknown[]>;
    };
    getGoalTree: {
      query: (input?: {
        workspaceId?: string;
        status?: GoalQueryStatusInput;
      }) => Promise<unknown[]>;
    };
    getProjectGoals: { query: (input: { projectId: string }) => Promise<unknown[]> };
    createGoal: { mutate: (input: GoalCreateProcedureInput) => Promise<unknown> };
    /**
     * Partial update — only the keys present are written, and an explicit null
     * clears. Every nullable field is therefore `T | null | undefined`.
     */
    updateGoal: { mutate: (input: GoalUpdateProcedureInput) => Promise<unknown> };
    /** Status-only write; the only path that accepts `on-hold`. */
    updateGoalStatus: {
      mutate: (input: { id: number; status: GoalQueryStatusInput }) => Promise<unknown>;
    };
    /** Single-column re-parent; validates no-self / no-cycle / depth-5. */
    setParent: {
      mutate: (input: { id: number; parentGoalId: number | null }) => Promise<unknown>;
    };
    deleteGoal: { mutate: (input: { id: number }) => Promise<unknown> };
  };
  // Mounted at `okr`, but this is the KEY RESULT router — objectives live on
  // `goal` above. Key results are cuid-keyed; the `goalId` linking them to an
  // objective is an integer.
  okr: {
    getAll: {
      query: (input?: {
        workspaceId?: string;
        goalId?: number;
        period?: string;
        status?: KeyResultStatusInput;
        onlyMine?: boolean;
      }) => Promise<unknown[]>;
    };
    getByObjective: {
      query: (input: {
        workspaceId?: string;
        period?: string;
        includePairedPeriod?: boolean;
        onlyMine?: boolean;
      }) => Promise<unknown[]>;
    };
    getById: { query: (input: { id: string }) => Promise<unknown> };
    getByIds: { query: (input: { ids: string[] }) => Promise<unknown[]> };
    create: { mutate: (input: KeyResultCreateProcedureInput) => Promise<unknown> };
    update: { mutate: (input: KeyResultUpdateProcedureInput) => Promise<unknown> };
    checkIn: {
      mutate: (input: {
        keyResultId: string;
        newValue: number;
        notes?: string;
      }) => Promise<unknown>;
    };
    delete: { mutate: (input: { id: string }) => Promise<unknown> };
    linkProject: {
      mutate: (input: { keyResultId: string; projectId: string }) => Promise<unknown>;
    };
    unlinkProject: {
      mutate: (input: { keyResultId: string; projectId: string }) => Promise<unknown>;
    };
    linkFeature: {
      mutate: (input: { keyResultId: string; featureId: string }) => Promise<unknown>;
    };
    unlinkFeature: {
      mutate: (input: { keyResultId: string; featureId: string }) => Promise<unknown>;
    };
    getPeriods: { query: () => Promise<unknown[]> };
    getStats: {
      query: (input: { workspaceId?: string; period?: string }) => Promise<unknown>;
    };
  };
  goalComment: {
    getComments: { query: (input: { goalId: number }) => Promise<unknown[]> };
    addComment: { mutate: (input: { goalId: number; content: string; parentUpdateId?: string }) => Promise<unknown> };
    updateComment: { mutate: (input: { commentId: string; content: string }) => Promise<unknown> };
    deleteComment: { mutate: (input: { commentId: string }) => Promise<unknown> };
  };
  pageComment: {
    list: { query: (input: { pageId: string }) => Promise<unknown[]> };
    create: {
      mutate: (input: {
        pageId: string;
        body: string;
        quotedText?: string;
        quoteContext?: { prefix?: string; suffix?: string };
      }) => Promise<unknown>;
    };
    reply: { mutate: (input: { parentId: string; body: string }) => Promise<unknown> };
    update: { mutate: (input: { commentId: string; body: string }) => Promise<unknown> };
    delete: { mutate: (input: { commentId: string }) => Promise<unknown> };
    resolve: { mutate: (input: { pageId: string; threadId: string }) => Promise<unknown> };
    unresolve: { mutate: (input: { pageId: string; threadId: string }) => Promise<unknown> };
  };
  decisionComment: {
    list: { query: (input: { workspaceId: string; decisionId: string }) => Promise<unknown[]> };
    create: {
      mutate: (input: { workspaceId: string; decisionId: string; body: string }) => Promise<unknown>;
    };
    update: { mutate: (input: { commentId: string; body: string }) => Promise<unknown> };
    delete: { mutate: (input: { commentId: string }) => Promise<unknown> };
  };
  projectUpdate: {
    list: { query: (input: { projectId: string; limit?: number }) => Promise<unknown[]> };
    add: {
      mutate: (input: {
        projectId: string;
        content: string;
        health: 'on-track' | 'at-risk' | 'off-track';
      }) => Promise<unknown>;
    };
    delete: { mutate: (input: { updateId: string }) => Promise<unknown> };
  };
  /** Local-runner side of Agent runs (ADR-0067); agent-key principals only. */
  agentRun: {
    claim: { mutate: (input: { runnerId: string }) => Promise<unknown> };
    heartbeat: { mutate: (input: { runId: string; runnerId?: string }) => Promise<unknown> };
    appendEvents: {
      mutate: (input: {
        runId: string;
        runnerId?: string;
        events: Array<{ seq: number; kind: string; payload: Record<string, unknown> }>;
      }) => Promise<unknown>;
    };
    finish: {
      mutate: (input: {
        runId: string;
        runnerId?: string;
        status: 'SUCCEEDED' | 'FAILED' | 'WAITING_ON_OWNER';
        summary?: string;
        readyToClose?: boolean;
        error?: string;
        usage?: Record<string, unknown>;
        question?: string;
      }) => Promise<unknown>;
    };
  };
  timeEntry: {
    /** Explicit-bounds entry; never touches the running Timer (ADR-0061). */
    create: { mutate: (input: TimeEntryCreateInput) => Promise<unknown> };
    upsertBySourceRef: {
      mutate: (input: TimeEntryCreateInput & { sourceRef: string }) => Promise<unknown>;
    };
    listByDateRange: {
      query: (input: { startDate: Date; endDate: Date; workspaceId?: string | null }) => Promise<unknown[]>;
    };
    /** Human-only; `date` is the start of the day in the caller's timezone. */
    confirmDay: {
      mutate: (input: { date: Date; workspaceId?: string | null }) => Promise<unknown>;
    };
    /** `date` is the start of the day in the caller's timezone; an agent key reads its owner's day. */
    dayReport: {
      query: (input: { date: Date; workspaceId?: string | null }) => Promise<unknown>;
    };
  };
  decision: {
    list: {
      query: (input: {
        workspaceId: string;
        statuses?: DecisionStatusInput[];
        sources?: DecisionSourceInput[];
        /** A product id, or "workspace" for decisions with no product. */
        productId?: string;
        includeWorkspaceWide?: boolean;
        projectId?: string;
        search?: string;
        /** One decision by its workspace sequence number — `D-0003` → 3. */
        number?: number;
        /** Only decisions carrying ANY of these Pillars or labels (max 50). */
        tagIds?: string[];
        limit?: number;
      }) => Promise<unknown[]>;
    };
    get: {
      query: (input: { workspaceId: string; decisionId: string }) => Promise<unknown>;
    };
    /** Workspace comes from the meeting; drafts included for meeting editors. */
    listForMeeting: {
      query: (input: { transcriptionSessionId: string }) => Promise<unknown>;
    };
    listForAdr: {
      query: (input: { workspaceId: string; adrDocumentId: string }) => Promise<unknown[]>;
    };
    /** Extract draft decisions from a meeting's notes and transcript. */
    extractDrafts: {
      mutate: (input: { transcriptionSessionId: string }) => Promise<unknown>;
    };
    create: { mutate: (input: DecisionCreateProcedureInput) => Promise<unknown> };
    update: { mutate: (input: DecisionUpdateProcedureInput) => Promise<unknown> };
    setStatus: {
      mutate: (input: {
        workspaceId: string;
        decisionId: string;
        status: DecisionStatusInput;
        supersededById?: string | null;
      }) => Promise<unknown>;
    };
    linkTicket: {
      mutate: (input: { workspaceId: string; decisionId: string; ticketId: string }) => Promise<unknown>;
    };
    linkFeature: {
      mutate: (input: { workspaceId: string; decisionId: string; featureId: string }) => Promise<unknown>;
    };
    linkScope: {
      mutate: (input: { workspaceId: string; decisionId: string; scopeId: string }) => Promise<unknown>;
    };
    /** `linkId` is the DecisionLink id, not the ticket, feature or scope id. */
    unlink: {
      mutate: (input: { workspaceId: string; linkId: string }) => Promise<unknown>;
    };
    confirmDraft: {
      mutate: (input: { workspaceId: string; decisionId: string }) => Promise<unknown>;
    };
    rejectDraft: {
      mutate: (input: { workspaceId: string; decisionId: string }) => Promise<unknown>;
    };
    deleteDraft: {
      mutate: (input: { workspaceId: string; decisionId: string }) => Promise<unknown>;
    };
  };
  // Ceremonies (ADR-0059). Everything is workspace-scoped except
  // `listForProject` (project access) and attach/detach (meeting edit access).
  ceremony: {
    templates: { query: () => Promise<unknown[]> };
    list: {
      query: (input: { workspaceId: string; includeInactive?: boolean }) => Promise<unknown[]>;
    };
    listForProject: { query: (input: { projectId: string }) => Promise<unknown[]> };
    listOccurrencesForProject: {
      query: (input: { projectId: string; from?: Date; to?: Date; perCeremony?: number }) => Promise<unknown[]>;
    };
    matchMeetingUrl: {
      query: (input: { url: string; at?: Date; workspaceId?: string }) => Promise<unknown>;
    };
    get: { query: (input: { workspaceId: string; id: string }) => Promise<unknown> };
    listOccurrences: { query: (input: CeremonyListOccurrencesInput) => Promise<unknown[]> };
    getOccurrence: {
      query: (input: { workspaceId: string; occurrenceId: string }) => Promise<unknown>;
    };
    myOccurrenceUpdate: {
      query: (input: { workspaceId: string; occurrenceId: string }) => Promise<unknown>;
    };
    occurrenceUpdateSummary: {
      query: (input: { workspaceId: string; occurrenceId: string }) => Promise<unknown>;
    };
    draftMyOccurrenceUpdate: {
      mutate: (input: { workspaceId: string; occurrenceId: string }) => Promise<unknown>;
    };
    saveMyOccurrenceUpdate: { mutate: (input: CeremonySaveMyUpdateInput) => Promise<unknown> };
    generateAgenda: {
      mutate: (input: { workspaceId: string; occurrenceId: string; circulate?: boolean }) => Promise<unknown>;
    };
    skipOccurrence: {
      mutate: (input: { workspaceId: string; occurrenceId: string; reason: string }) => Promise<unknown>;
    };
    unskipOccurrence: {
      mutate: (input: { workspaceId: string; occurrenceId: string }) => Promise<unknown>;
    };
    addOccurrence: {
      mutate: (input: { workspaceId: string; ceremonyId: string; scheduledStart: Date }) => Promise<unknown>;
    };
    rescheduleOccurrence: {
      mutate: (input: { workspaceId: string; occurrenceId: string; scheduledStart: Date }) => Promise<unknown>;
    };
    resolveAgendaItem: {
      mutate: (input: {
        workspaceId: string;
        occurrenceId: string;
        itemId: string;
        resolved: boolean;
      }) => Promise<unknown>;
    };
    addAgendaItem: { mutate: (input: CeremonyAddAgendaItemInput) => Promise<unknown> };
    reorderAgendaItems: {
      mutate: (input: {
        workspaceId: string;
        occurrenceId: string;
        sectionKey: string;
        itemIds: string[];
      }) => Promise<unknown>;
    };
    postAgendaToMatrix: {
      mutate: (input: { workspaceId: string; occurrenceId: string; confirmRepost?: boolean }) => Promise<unknown>;
    };
    removeAgendaFromMatrix: {
      mutate: (input: { workspaceId: string; occurrenceId: string; eventId: string }) => Promise<unknown>;
    };
    create: { mutate: (input: CeremonyCreateInput) => Promise<unknown> };
    update: { mutate: (input: CeremonyUpdateInput) => Promise<unknown> };
    importDefinitions: { mutate: (input: CeremonyImportInput) => Promise<unknown[]> };
    backfillAttachments: {
      mutate: (input: { workspaceId: string; dryRun: boolean }) => Promise<unknown>;
    };
    attachMeeting: {
      mutate: (input: { meetingId: string; occurrenceId: string }) => Promise<unknown>;
    };
    detachMeeting: { mutate: (input: { meetingId: string }) => Promise<unknown> };
  };
  crmApi: {
    contactList: { query: (input: { workspaceId: string; search?: string; tags?: string[]; organizationId?: string; limit?: number; cursor?: string }) => Promise<unknown> };
    contactGet: { query: (input: { id: string; includeInteractions?: boolean }) => Promise<unknown> };
    contactCreate: { mutate: (input: { workspaceId: string; firstName?: string; lastName?: string; email?: string | null; phone?: string; linkedIn?: string; telegram?: string; twitter?: string; github?: string; bluesky?: string; about?: string; profileType?: string; skills?: string[]; tags?: string[]; organizationId?: string; organizationName?: string }) => Promise<unknown> };
    contactUpdate: { mutate: (input: { id: string; firstName?: string; lastName?: string; email?: string | null; phone?: string | null; linkedIn?: string | null; telegram?: string | null; twitter?: string | null; github?: string | null; bluesky?: string | null; about?: string; profileType?: string; skills?: string[]; tags?: string[]; organizationId?: string | null; organizationName?: string }) => Promise<unknown> };
    contactDelete: { mutate: (input: { id: string }) => Promise<unknown> };
    contactAddInteraction: { mutate: (input: { contactId: string; type: string; direction: string; subject?: string; notes?: string; metadata?: unknown }) => Promise<unknown> };
    contactEnrich: { mutate: (input: { contactId: string }) => Promise<unknown> };
    organizationList: { query: (input: { workspaceId: string; search?: string; industry?: string; limit?: number; cursor?: string }) => Promise<unknown> };
    organizationGet: { query: (input: { id: string }) => Promise<unknown> };
    organizationCreate: { mutate: (input: { workspaceId: string; name: string; websiteUrl?: string | null; logoUrl?: string | null; description?: string; industry?: string; size?: string }) => Promise<unknown> };
    pipelineList: { query: (input: { workspaceId: string }) => Promise<unknown[]> };
    pipelineCreate: { mutate: (input: { workspaceId: string; name: string }) => Promise<unknown> };
    pipelineGet: { query: (input: { workspaceId: string; pipelineId?: string }) => Promise<unknown> };
    pipelineGetStages: { query: (input: { workspaceId: string; pipelineId?: string }) => Promise<unknown[]> };
    dealList: { query: (input: { workspaceId: string; pipelineId?: string }) => Promise<unknown[]> };
    dealGet: { query: (input: { id: string }) => Promise<unknown> };
    dealCreate: { mutate: (input: { workspaceId: string; pipelineId?: string; stageId: string; title: string; description?: string; value?: number; currency?: string; probability?: number; expectedCloseDate?: Date; contactId?: string; organizationId?: string; assignedToId?: string }) => Promise<unknown> };
    dealUpdate: { mutate: (input: { id: string; title?: string; description?: string | null; value?: number | null; currency?: string; probability?: number | null; expectedCloseDate?: Date | null; contactId?: string | null; organizationId?: string | null; assignedToId?: string | null }) => Promise<unknown> };
    dealMove: { mutate: (input: { id: string; stageId: string; stageOrder: number; pipelineId?: string }) => Promise<unknown> };
    dealDelete: { mutate: (input: { id: string }) => Promise<unknown> };
  };
  actionComment: {
    getComments: { query: (input: { actionId: string }) => Promise<unknown[]> };
    addComment: { mutate: (input: { actionId: string; content: string }) => Promise<unknown> };
    updateComment: { mutate: (input: { commentId: string; content: string }) => Promise<unknown> };
    deleteComment: { mutate: (input: { commentId: string }) => Promise<unknown> };
  };
  page: {
    list: { query: (input: { workspaceId: string; projectId?: string; search?: string }) => Promise<unknown[]> };
    get: { query: (input: { id: string; format?: 'full' | 'markdown' | 'outline'; section?: string }) => Promise<unknown> };
    search: { query: (input: { workspaceId: string; query: string; projectId?: string; limit?: number }) => Promise<unknown> };
    create: { mutate: (input: { workspaceId: string; projectId?: string | null; title?: string; body?: string; includeInSearch?: boolean; note?: string; source?: string | null; asOf?: Date | null }) => Promise<unknown> };
    update: { mutate: (input: { id: string; title?: string; projectId?: string | null; includeInSearch?: boolean; body?: string; baseVersion?: number; note?: string; source?: string | null; asOf?: Date | null }) => Promise<unknown> };
    history: { query: (input: { id: string; limit?: number; cursor?: string }) => Promise<unknown> };
    revision: { query: (input: { id: string; revisionId: string }) => Promise<unknown> };
    diff: { query: (input: { id: string; revisionId: string; against?: string }) => Promise<unknown> };
    restore: { mutate: (input: { id: string; revisionId: string; note?: string; baseVersion?: number }) => Promise<unknown> };
  };
  database: {
    create: { mutate: (input: { pageId: string; name: string }) => Promise<unknown> };
    get: { query: (input: { id: string }) => Promise<unknown> };
    list: { query: (input: { pageId: string }) => Promise<unknown[]> };
    update: { mutate: (input: { id: string; name?: string; view?: DatabaseViewInput }) => Promise<unknown> };
    delete: { mutate: (input: { id: string }) => Promise<unknown> };
    addProperty: { mutate: (input: { id: string; name: string; type: string; description?: string; options?: { id?: string; name: string; color?: string }[]; formula?: string }) => Promise<unknown> };
    updateProperty: { mutate: (input: { id: string; propertyId: string; name?: string; description?: string | null; type?: string; options?: { id?: string; name: string; color?: string }[]; formula?: string }) => Promise<unknown> };
    removeProperty: { mutate: (input: { id: string; propertyId: string }) => Promise<unknown> };
    reorderProperties: { mutate: (input: { id: string; propertyIds: string[] }) => Promise<unknown> };
    addView: { mutate: (input: { id: string; name: string; layout?: string; copyFrom?: string; view?: Partial<DatabaseViewInput> }) => Promise<unknown> };
    updateView: { mutate: (input: { id: string; viewId: string; patch: DatabaseViewPatchInput }) => Promise<unknown> };
    removeView: { mutate: (input: { id: string; viewId: string }) => Promise<unknown> };
    reorderViews: { mutate: (input: { id: string; viewIds: string[] }) => Promise<unknown> };
    listRows: { query: (input: { id: string; viewId?: string; view?: DatabaseViewInput; limit?: number; cursor?: string }) => Promise<unknown> };
    createRow: { mutate: (input: { id: string; values?: Record<string, unknown>; note?: string }) => Promise<unknown> };
    updateRow: { mutate: (input: { rowId: string; values: Record<string, unknown>; note?: string }) => Promise<unknown> };
    deleteRow: { mutate: (input: { rowId: string }) => Promise<unknown> };
    previewCsv: { mutate: (input: { id: string; csv: string; mapping?: Record<string, unknown> }) => Promise<unknown> };
    commitCsv: { mutate: (input: { id: string; csv: string; mapping: Record<string, unknown>; note?: string }) => Promise<unknown> };
  };
  resource: {
    list: { query: (input: { workspaceId?: string; projectId?: string; contentType?: string; readStatus?: string; search?: string; tags?: string[]; includeArchived?: boolean; limit?: number; cursor?: string }) => Promise<unknown> };
    create: { mutate: (input: { title: string; url?: string; description?: string; content?: string; contentType?: string; tags?: string[]; workspaceId?: string; projectId?: string; readStatus?: string; generateEmbeddings?: boolean }) => Promise<unknown> };
    get: { query: (input: { id: string }) => Promise<unknown> };
    update: { mutate: (input: { id: string; title?: string; description?: string; tags?: string[]; readStatus?: string }) => Promise<unknown> };
    setReadStatus: { mutate: (input: { id: string; readStatus: string }) => Promise<unknown> };
    archive: { mutate: (input: { id: string }) => Promise<unknown> };
  };
  epic: {
    list: { query: (input: { workspaceId: string; status?: 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED' }) => Promise<unknown[]> };
    getById: { query: (input: { id: string }) => Promise<unknown> };
    create: { mutate: (input: { workspaceId: string; name: string; description?: string; priority?: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'; startDate?: Date; targetDate?: Date }) => Promise<unknown> };
    update: { mutate: (input: { id: string; name?: string; description?: string | null; status?: 'OPEN' | 'IN_PROGRESS' | 'DONE' | 'CANCELLED'; priority?: 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE'; startDate?: Date | null; targetDate?: Date | null }) => Promise<unknown> };
    delete: { mutate: (input: { id: string }) => Promise<unknown> };
  };
  tag: {
    list: { query: (input?: { workspaceId?: string; category?: string | null }) => Promise<unknown> };
    create: { mutate: (input: { workspaceId: string; name: string; color: string; description?: string; category?: string | null }) => Promise<unknown> };
    setEntityTags: { mutate: (input: { entityType: TagEntityType; entityId: string; tagIds: string[] }) => Promise<unknown> };
    listForEntity: { query: (input: { entityType: TagEntityType; entityId: string }) => Promise<unknown[]> };
    listTicketLabelRules: { query: (input: { workspaceId: string }) => Promise<unknown[]> };
    createTicketLabelRule: { mutate: (input: { workspaceId: string; kind: 'REPO' | 'EPIC' | 'TYPE' | 'PRODUCT'; match: string; tagId: string }) => Promise<unknown> };
    deleteTicketLabelRule: { mutate: (input: { id: string }) => Promise<{ id: string }> };
  };
  product: {
    product: {
      list: { query: (input: { workspaceId: string }) => Promise<unknown[]> };
      getById: { query: (input: { id: string }) => Promise<unknown> };
      getBySlug: { query: (input: { workspaceId: string; slug: string }) => Promise<unknown> };
      create: { mutate: (input: { workspaceId: string; name: string; slug: string; description?: string; icon?: string; color?: string }) => Promise<unknown> };
      update: { mutate: (input: { id: string; name?: string; description?: string; icon?: string; color?: string; funTicketIds?: boolean }) => Promise<unknown> };
      delete: { mutate: (input: { id: string }) => Promise<unknown> };
    };
    featureComment: {
      list: { query: (input: { featureId: string }) => Promise<unknown[]> };
      create: { mutate: (input: { featureId: string; scopeId?: string; threadId?: string; body: string; quotedText?: string }) => Promise<unknown> };
      reply: { mutate: (input: { parentId: string; body: string }) => Promise<unknown> };
      update: { mutate: (input: { commentId: string; body: string }) => Promise<unknown> };
      delete: { mutate: (input: { commentId: string }) => Promise<unknown> };
      resolve: { mutate: (input: { featureId: string; threadId: string }) => Promise<unknown> };
      unresolve: { mutate: (input: { featureId: string; threadId: string }) => Promise<unknown> };
    };
    feature: {
      list: { query: (input: { productId: string; status?: 'IDEA' | 'DEFINED' | 'IN_PROGRESS' | 'SHIPPED' | 'DEPRECATED' | 'ARCHIVED' }) => Promise<unknown[]> };
      getById: { query: (input: { id: string }) => Promise<unknown> };
      create: { mutate: (input: { productId: string; name: string; description?: string; vision?: string; status?: 'IDEA' | 'DEFINED' | 'IN_PROGRESS' | 'SHIPPED' | 'DEPRECATED' | 'ARCHIVED'; effort?: number; priority?: number; goalId?: number; areaId?: string }) => Promise<unknown> };
      update: { mutate: (input: { id: string; name?: string; description?: string; vision?: string; status?: 'IDEA' | 'DEFINED' | 'IN_PROGRESS' | 'SHIPPED' | 'DEPRECATED' | 'ARCHIVED'; effort?: number; priority?: number; goalId?: number | null; areaId?: string | null }) => Promise<unknown> };
      delete: { mutate: (input: { id: string }) => Promise<unknown> };
      addUserStory: { mutate: (input: { featureId: string; scopeId?: string; asA?: string; iWant?: string; soThat?: string; acceptanceCriteria?: string }) => Promise<unknown> };
      updateUserStory: { mutate: (input: { id: string; scopeId?: string | null; asA?: string; iWant?: string; soThat?: string; acceptanceCriteria?: string }) => Promise<unknown> };
      deleteUserStory: { mutate: (input: { id: string }) => Promise<unknown> };
      addScope: { mutate: (input: { featureId: string; version: string; description: string; status?: 'PLANNED' | 'IN_PROGRESS' | 'SHIPPED' | 'DEPRECATED'; shippedAt?: Date }) => Promise<unknown> };
      updateScope: { mutate: (input: { id: string; version?: string; description?: string; status?: 'PLANNED' | 'IN_PROGRESS' | 'SHIPPED' | 'DEPRECATED'; shippedAt?: Date | null; displayOrder?: number }) => Promise<unknown> };
      deleteScope: { mutate: (input: { id: string }) => Promise<unknown> };
      addRequirement: { mutate: (input: { featureId: string; scopeId?: string; statement: string; kind?: 'FUNCTIONAL' | 'NON_FUNCTIONAL' | 'CONSTRAINT' }) => Promise<unknown> };
      setRequirementChecked: { mutate: (input: { id: string; checked: boolean }) => Promise<unknown> };
      deleteRequirement: { mutate: (input: { id: string }) => Promise<unknown> };
      linkPage: { mutate: (input: { featureId: string; pageId: string; scopeId?: string }) => Promise<unknown> };
      unlinkPage: { mutate: (input: { featureId: string; pageId: string }) => Promise<unknown> };
      listAreas: { query: (input: { productId: string }) => Promise<unknown[]> };
      createArea: { mutate: (input: { productId: string; name: string; description?: string }) => Promise<unknown> };
    };
    cycle: {
      list: { query: (input: { workspaceId: string; productId?: string; status?: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED'; autoCreate?: boolean }) => Promise<unknown[]> };
      getById: { query: (input: { id: string }) => Promise<unknown> };
      create: { mutate: (input: { workspaceId: string; productId?: string; name?: string; slug?: string; description?: string; startDate?: Date; endDate?: Date; cycleGoal?: string }) => Promise<unknown> };
      update: { mutate: (input: { id: string; name?: string; description?: string | null; status?: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED'; startDate?: Date | null; endDate?: Date | null; cycleGoal?: string | null; achievements?: string | null }) => Promise<unknown> };
      delete: { mutate: (input: { id: string }) => Promise<unknown> };
    };
    ticket: {
      list: { query: (input: { productId?: string; status?: string; type?: string; featureId?: string; epicId?: string; cycleId?: string; assigneeId?: string; prUrl?: string; branchName?: string }) => Promise<unknown[]> };
      getById: { query: (input: { id: string }) => Promise<unknown> };
      create: { mutate: (input: { productId: string; title: string; body?: string; type?: string; status?: string; priority?: number; points?: number; branchName?: string; prUrl?: string; designUrl?: string; specUrl?: string; links?: Record<string, string>; epicId?: string; featureId?: string; cycleId?: string; scopeId?: string; assigneeId?: string; templateId?: string }) => Promise<unknown> };
      update: { mutate: (input: { id: string; title?: string; body?: string; type?: string; status?: string; priority?: number | null; points?: number | null; branchName?: string | null; prUrl?: string | null; designUrl?: string | null; specUrl?: string | null; links?: Record<string, string> | null; epicId?: string | null; featureId?: string | null; cycleId?: string | null; scopeId?: string | null; assigneeId?: string | null }) => Promise<unknown> };
      delete: { mutate: (input: { id: string }) => Promise<unknown> };
      search: { query: (input: { productId: string; query?: string; excludeTicketId?: string; limit?: number }) => Promise<unknown[]> };
      addDependency: { mutate: (input: { ticketId: string; dependsOnId: string }) => Promise<unknown> };
      removeDependency: { mutate: (input: { ticketId: string; dependsOnId: string }) => Promise<unknown> };
      addComment: { mutate: (input: { ticketId: string; content: string }) => Promise<unknown> };
      updateComment: { mutate: (input: { id: string; content: string }) => Promise<unknown> };
      deleteComment: { mutate: (input: { id: string }) => Promise<unknown> };
      linkAction: { mutate: (input: { ticketId: string; actionId: string }) => Promise<unknown> };
      unlinkAction: { mutate: (input: { actionId: string }) => Promise<unknown> };
    };
  };
}

/**
 * The function the client sends its HTTP requests through. Same shape as the
 * global `fetch`.
 */
export type ExponentialFetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

/** What `ExponentialClient` and `createClient` take. */
export interface ExponentialClientConfig {
  /** Sent as `Authorization: Bearer <token>`: an `exp_agent_…` key or an API token. */
  token: string;
  /** The app's base URL, e.g. `https://www.exponential.im`. Requests go to `<apiUrl>/api/trpc`. */
  apiUrl: string;
  /**
   * Replaces the transport. Every request goes through this function instead of
   * the global `fetch`, e.g. to hand it to a tRPC handler in the same process.
   * Omit it to use the global `fetch`.
   */
  fetch?: ExponentialFetch;
}

export function createClient(config: ExponentialClientConfig): TrpcClient {
  const apiUrl = config.apiUrl.replace(/\/+$/, '');

  return createTRPCClient<any>({
    links: [
      httpBatchLink({
        url: `${apiUrl}/api/trpc`,
        headers() {
          return {
            Authorization: `Bearer ${config.token}`,
          };
        },
        transformer: superjson,
        fetch: config.fetch,
      }),
    ],
  }) as unknown as TrpcClient;
}

export function isTRPCError(error: unknown): error is TRPCClientError<any> {
  return error instanceof TRPCClientError;
}

export { TRPCClientError };
