import {
  createClient,
  isTRPCError,
  TRPCClientError,
  type ExponentialClientConfig,
  type TrpcClient,
} from './client.js';
import { ActionsApi } from './actions.js';
import { ActionCommentsApi } from './actionComments.js';
import { FeatureCommentsApi } from './featureComments.js';
import { PageCommentsApi } from './pageComments.js';
import { DecisionCommentsApi } from './decisionComments.js';
import { GoalCommentsApi } from './goalComments.js';
import { GoalsApi } from './goals.js';
import { KeyResultsApi } from './keyResults.js';
import { ProjectsApi } from './projects.js';
import { ProjectUpdatesApi } from './projectUpdates.js';
import { WorkspacesApi } from './workspaces.js';
import { PositionsApi } from './positions.js';
import { CeremoniesApi } from './ceremonies.js';
import { ContactsApi } from './contacts.js';
import { DecisionsApi } from './decisions.js';
import { OrganizationsApi } from './organizations.js';
import { PipelinesApi } from './pipelines.js';
import { TicketsApi } from './tickets.js';
import { ProductsApi } from './products.js';
import { FeaturesApi } from './features.js';
import { UserStoriesApi } from './userStories.js';
import { EpicsApi } from './epics.js';
import { LabelsApi } from './labels.js';
import { AreasApi } from './areas.js';
import { MeetingsApi } from './meetings.js';
import { CalendarApi } from './calendar.js';
import { CyclesApi } from './cycles.js';
import { AgentGuidanceApi } from './agentGuidance.js';
import { PagesApi } from './pages.js';
import { DatabasesApi } from './databases.js';
export { DatabaseViewsApi } from './databases.js';
import { ResourcesApi } from './resources.js';
import { RequirementsApi } from './requirements.js';
import { ScopesApi } from './scopes.js';
import { SearchApi } from './search.js';
import { UsersApi } from './users.js';
import { TimeApi } from './time.js';
import { AgentRunsApi } from './agentRuns.js';

export class ExponentialClient {
  private client: TrpcClient;
  actions: ActionsApi;
  actionComments: ActionCommentsApi;
  featureComments: FeatureCommentsApi;
  pageComments: PageCommentsApi;
  decisionComments: DecisionCommentsApi;
  goalComments: GoalCommentsApi;
  goals: GoalsApi;
  /** Same instance as `goals.keyResults`. */
  keyResults: KeyResultsApi;
  projects: ProjectsApi;
  projectUpdates: ProjectUpdatesApi;
  workspaces: WorkspacesApi;
  /** Positions — a workspace's roles & responsibilities (ADR-0068). */
  positions: PositionsApi;
  /** Ceremonies and their occurrences (ADR-0059). */
  ceremonies: CeremoniesApi;
  contacts: ContactsApi;
  decisions: DecisionsApi;
  organizations: OrganizationsApi;
  pipelines: PipelinesApi;
  tickets: TicketsApi;
  products: ProductsApi;
  features: FeaturesApi;
  userStories: UserStoriesApi;
  epics: EpicsApi;
  labels: LabelsApi;
  areas: AreasApi;
  meetings: MeetingsApi;
  calendar: CalendarApi;
  cycles: CyclesApi;
  pages: PagesApi;
  /** Databases — typed tables inside pages (ADR-0078). */
  databases: DatabasesApi;
  resources: ResourcesApi;
  requirements: RequirementsApi;
  scopes: ScopesApi;
  search: SearchApi;
  users: UsersApi;
  /** Time entries — the Daily worklog's write path (ADR-0061). */
  time: TimeApi;
  /** Agent runs — the local runner's claim/heartbeat/append/finish (ADR-0067); agent-key only. */
  agentRuns: AgentRunsApi;
  /** Agent guidance — the method and scoped context (D-0010). Guidance, not authority (ADR-0071). */
  agentGuidance: AgentGuidanceApi;

  constructor(private config: ExponentialClientConfig) {
    this.client = createClient(this.config);
    this.actions = new ActionsApi(this.client);
    this.actionComments = new ActionCommentsApi(this.client);
    this.featureComments = new FeatureCommentsApi(this.client);
    this.pageComments = new PageCommentsApi(this.client);
    this.decisionComments = new DecisionCommentsApi(this.client);
    this.goalComments = new GoalCommentsApi(this.client);
    this.keyResults = new KeyResultsApi(this.client);
    this.goals = new GoalsApi(this.client, this.keyResults);
    this.projects = new ProjectsApi(this.client);
    this.projectUpdates = new ProjectUpdatesApi(this.client);
    this.workspaces = new WorkspacesApi(this.client);
    this.positions = new PositionsApi(this.client);
    this.ceremonies = new CeremoniesApi(this.client);
    this.contacts = new ContactsApi(this.client);
    this.decisions = new DecisionsApi(this.client);
    this.organizations = new OrganizationsApi(this.client);
    this.pipelines = new PipelinesApi(this.client);
    this.tickets = new TicketsApi(this.client);
    this.products = new ProductsApi(this.client);
    this.features = new FeaturesApi(this.client);
    this.userStories = new UserStoriesApi(this.client);
    this.epics = new EpicsApi(this.client);
    this.labels = new LabelsApi(this.client);
    this.areas = new AreasApi(this.client);
    this.meetings = new MeetingsApi(this.client);
    this.calendar = new CalendarApi(this.client);
    this.cycles = new CyclesApi(this.client);
    this.pages = new PagesApi(this.client);
    this.databases = new DatabasesApi(this.client);
    this.resources = new ResourcesApi(this.client);
    this.requirements = new RequirementsApi(this.client);
    this.scopes = new ScopesApi(this.client);
    this.search = new SearchApi(this.client);
    this.users = new UsersApi(this.client);
    this.time = new TimeApi(this.client);
    this.agentRuns = new AgentRunsApi(this.client);
    this.agentGuidance = new AgentGuidanceApi(this.client);
  }
}

export {
  createConfigStore,
  loadConfig,
  saveConfig,
  clearConfig,
  isAuthenticated,
  getConfigPath,
} from './config.js';

export type { ExponentialConfig } from './config.js';
export type { CurrentUser } from './types/user.js';
export type {
  Action,
  ActionOutput,
  ActionsListOutput,
  KanbanStatus,
  Priority,
} from './types/action.js';
export type {
  ActionCreateInput,
  ActionQuickCreateInput,
  ActionQuickCreateResult,
  ActionUpdateInput,
  ActionUpsertBySourceInput,
  ActionUpsertBySourceResult,
  AssigneeRefs,
  ActionStatus,
  TodaysActions,
  TodaysActionsGroup,
  TodaysActionRow,
  OverdueTriage,
  OverdueCohort,
  OverdueTriageRow,
} from './actions.js';
export { ActionsApi, splitAssigneeRefs } from './actions.js';
export type {
  Project,
  ProjectDetail,
  ProjectKeyResultLink,
  ProjectOutput,
  ProjectPriority,
  ProjectStatus,
  ProjectUpdate,
  ProjectUpdateHealth,
  ProjectsListOutput,
} from './types/project.js';
export type { ProjectCreateInput, ProjectUpdateInput, ProjectsListOptions } from './projects.js';
export type { ProjectUpdateAddInput, ProjectUpdatesListOptions } from './projectUpdates.js';
export type {
  Workspace,
  WorkspaceMember,
  WorkspaceOutput,
  WorkspacesListOutput,
} from './types/workspace.js';
export type {
  Contact,
  ContactInteraction,
  ContactListOutput,
  InteractionType,
  InteractionDirection,
} from './types/contact.js';
export type {
  ContactCreateInput,
  ContactUpdateInput,
  AddInteractionInput,
  ContactsListOptions,
  EnrichContactResult,
} from './contacts.js';
export type {
  Organization,
  OrganizationListOutput,
  OrganizationSize,
} from './types/organization.js';
export type {
  OrganizationCreateInput,
  OrganizationsListOptions,
} from './organizations.js';
export type {
  Pipeline,
  PipelineStage,
  Deal,
  DealActivity,
} from './types/pipeline.js';
export type {
  DealCreateInput,
  DealUpdateInput,
  DealMoveInput,
} from './pipelines.js';
export type {
  ActionComment,
  TicketComment,
  FeatureComment,
  PageComment,
  PageCommentCreated,
  DecisionComment,
  GoalComment,
  CommentAuthor,
} from './types/comment.js';
export type {
  ActionCommentAddInput,
  ActionCommentUpdateInput,
} from './actionComments.js';
export type {
  FeatureCommentCreateInput,
  FeatureCommentReplyInput,
  FeatureCommentUpdateInput,
  FeatureCommentThreadInput,
} from './featureComments.js';
export type {
  PageCommentCreateInput,
  PageCommentReplyInput,
  PageCommentUpdateInput,
  PageCommentThreadInput,
} from './pageComments.js';
export type {
  DecisionCommentListInput,
  DecisionCommentCreateInput,
  DecisionCommentUpdateInput,
} from './decisionComments.js';
export type {
  GoalCommentAddInput,
  GoalCommentUpdateInput,
} from './goalComments.js';
export type {
  Goal,
  GoalChildSummary,
  GoalHealth,
  GoalKeyResultSummary,
  GoalLifeDomain,
  GoalPeriod,
  GoalProjectSummary,
  GoalStats,
  GoalStatus,
  GoalTreeNode,
  GoalUserSummary,
  GoalWritableStatus,
} from './types/goal.js';
export type {
  GoalListOptions,
  GoalTreeOptions,
  GoalCreateInput,
  GoalUpdateInput,
  GoalSetStatusInput,
  GoalSetParentInput,
  GoalStatsOptions,
} from './goals.js';
export type {
  KeyResult,
  KeyResultCheckIn,
  KeyResultFeatureLink,
  KeyResultProjectLink,
  KeyResultStatus,
  KeyResultUnit,
  ObjectiveWithKeyResults,
} from './types/keyResult.js';
export type {
  KeyResultListOptions,
  KeyResultByObjectiveOptions,
  KeyResultCreateInput,
  KeyResultUpdateInput,
  KeyResultCheckInInput,
} from './keyResults.js';
export type { Product } from './types/product.js';
export type { ProductCreateInput, ProductUpdateInput } from './products.js';
export type {
  Feature,
  FeatureKeyResultLink,
  FeatureScope,
  FeatureScopeStatus,
  FeatureStatus,
} from './types/feature.js';
export type {
  FeatureCreateInput,
  FeatureUpdateInput,
  FeatureListOptions,
  FeatureLinkPageInput,
} from './features.js';
export type { Area, AreaListOptions, AreaCreateInput } from './areas.js';
export type {
  Decision,
  DecisionAdrRef,
  DecisionChainRef,
  DecisionDecider,
  DecisionEvidenceTurn,
  DecisionFeatureRef,
  DecisionScopeRef,
  DecisionLink,
  DecisionListRow,
  DecisionMeetingRef,
  DecisionOccurrenceRef,
  DecisionProductRef,
  DecisionProjectRef,
  DecisionReviewState,
  DecisionSource,
  DecisionStatus,
  DecisionTicketRef,
  DecisionUserRef,
  DraftDecisionsResult,
  MeetingDecisions,
} from './types/decision.js';
export type {
  DecisionCreateInput,
  DecisionDeciderInput,
  DecisionListOptions,
  DecisionSetStatusInput,
  DecisionUpdateInput,
} from './decisions.js';
export { PositionsApi } from './positions.js';
export type {
  Position,
  PositionHolder,
  PositionMemberCoverage,
  PositionList,
  PositionCoverage,
  PositionImportResult,
  PositionImportOutput,
} from './types/position.js';
export type {
  PositionCreateInput,
  PositionUpdateInput,
  PositionImportRow,
  PositionImportInput,
} from './positions.js';
export { CeremoniesApi } from './ceremonies.js';
export type {
  Ceremony,
  CeremonyAddedOccurrence,
  CeremonyAgenda,
  CeremonyAgendaItem,
  CeremonyAgendaMatrixPost,
  CeremonyAgendaRefType,
  CeremonyAgendaResult,
  CeremonyAgendaSection,
  CeremonyAgendaTemplateSection,
  CeremonyBackfillResult,
  CeremonyBackfillRow,
  CeremonyGenerateAgendaResult,
  CeremonyImportResult,
  CeremonyKind,
  CeremonyMatrixPostResult,
  CeremonyMatrixRemoveResult,
  CeremonyMeetingAttachment,
  CeremonyMeetingUrlMatch,
  CeremonyMyUpdate,
  CeremonyNamedRef,
  CeremonyOccurrence,
  CeremonyOccurrenceListRow,
  CeremonyOccurrenceRow,
  CeremonyOccurrenceStatus,
  CeremonyParticipantUpdate,
  CeremonyRecord,
  CeremonyRecordedMeeting,
  CeremonyRescheduledOccurrence,
  CeremonySkipProposal,
  CeremonySkipResult,
  CeremonySummary,
  CeremonyTemplate,
  CeremonyUpdateQuestion,
  CeremonyUpdateSummary,
  CeremonyUserRef,
  CeremonyWriteResult,
  ProjectCeremony,
  ProjectOccurrenceRow,
} from './types/ceremony.js';
export type {
  CeremonyAddAgendaItemInput,
  CeremonyCreateInput,
  CeremonyImportDefinition,
  CeremonyImportInput,
  CeremonyListOccurrencesInput,
  CeremonySaveMyUpdateInput,
  CeremonyUpdateInput,
} from './ceremonies.js';
export type {
  Meeting,
  MeetingActionSummary,
  MeetingParticipant,
  MeetingProjectRef,
  MeetingSourceIntegration,
  MeetingWorkspaceRef,
} from './types/meeting.js';
export type {
  MeetingListOptions,
  MeetingTypeFilter,
  MeetingParticipantInput,
  MeetingCreateInput,
  MeetingUpdateInput,
} from './meetings.js';
export type {
  KnowledgePage,
  PageGetFormat,
  PageOutlineEntry,
  PageRevision,
  PageRevisionKind,
  PageRevisionAuthor,
  PageRevisionDetail,
  PageHistory,
  PageDiff,
  PageDiffSide,
  PageSearchResult,
  PageSearchOutput,
} from './types/page.js';
export type { Resource, ResourceContentType, ReadStatus } from './types/resource.js';
export type {
  ResourceListOptions,
  ResourceListResult,
  ResourceCreateInput,
  ResourceUpdateInput,
  ResourceReadState,
} from './resources.js';
export type {
  PageListOptions,
  PageGetOptions,
  PageSearchOptions,
  PageHistoryOptions,
  PageDiffOptions,
  PageRestoreOptions,
  PageCreateInput,
  PageUpdateInput,
} from './pages.js';
export type {
  PropertyType,
  PillColor,
  RelationTargetKind,
  SelectOption,
  RelationConfig,
  PropertyDef,
  FilterOp,
  DatabaseFilter,
  DatabaseView,
  DatabaseViewSettings,
  NamedDatabaseView,
  FormulaAst,
  TotalFunction,
  ViewLayout,
  Database,
  PropertyValue,
  DatabaseRow,
  DatabaseRowsPage,
  CsvColumnTarget,
  CsvMapping,
  CsvCellError,
  CsvPreviewRow,
  CsvPreviewColumn,
  CsvPreview,
  CsvCommitResult,
  PropertyRejection,
  DeletedDatabase,
} from './types/database.js';
export type {
  DatabaseCreateInput,
  DatabaseUpdateInput,
  ViewAddInput,
  ViewAddResult,
  ViewPatch,
  ViewUpdateInput,
  ViewUpdateResult,
  SelectOptionInput,
  AddablePropertyType,
  PropertyAddInput,
  PropertyUpdateInput,
  RowListOptions,
  RowValuesInput,
  RowWriteOptions,
  DatabasePropertyResult,
} from './databases.js';
export type { Requirement, RequirementKind } from './types/requirement.js';
export type {
  RequirementListOptions,
  RequirementCreateInput,
} from './requirements.js';
export type {
  ScopeListOptions,
  ScopeCreateInput,
  ScopeUpdateInput,
} from './scopes.js';
export type { UserStory } from './types/userStory.js';
export type {
  UserStoryCreateInput,
  UserStoryUpdateInput,
  UserStoryListOptions,
} from './userStories.js';
export type {
  Ticket,
  TicketDetail,
  TicketDecision,
  TicketAssignee,
  TicketDependencyEdge,
  TicketStatus,
  TicketType,
} from './types/ticket.js';
export type {
  TicketListOptions,
  TicketCreateInput,
  TicketUpdateInput,
  TicketCommentAddInput,
  TicketCommentUpdateInput,
  TicketSearchOptions,
} from './tickets.js';
export type { Epic, EpicStatus, EpicPriority } from './types/epic.js';
export type {
  EpicCreateInput,
  EpicUpdateInput,
  EpicListOptions,
} from './epics.js';
export type {
  SearchResult,
  SearchResultType,
  SearchResultWorkspace,
  GlobalSearchOptions,
  GlobalSearchOutput,
  KnowledgeSourceType,
  KnowledgeSearchOptions,
  KnowledgeSearchResult,
  KnowledgeSearchOutput,
} from './types/search.js';
export type {
  Tag,
  TagEntityType,
  TagListResult,
  TagRef,
  TicketLabelRule,
  TicketLabelRuleKind,
  TicketLabelRuleTag,
} from './types/tag.js';
export {
  PILLAR_CATEGORY,
  PILLAR_ONLY_ENTITY_TYPES,
  TAG_ENTITY_TYPES,
  TICKET_LABEL_RULE_KINDS,
} from './types/tag.js';
export { normaliseLabelRuleMatch } from './labels.js';
export type {
  LabelListOptions,
  LabelCreateInput,
  SetEntityTagsInput,
  ListForEntityInput,
  SetEntityTagsResult,
  CreateLabelRuleInput,
} from './labels.js';
export { isTRPCError, TRPCClientError };
export type { ExponentialClientConfig, ExponentialFetch } from './client.js';
export { TimeApi } from './time.js';
export type {
  TimeEntry,
  TimeEntryStatus,
  TimeEntrySource,
  PlacementConfidence,
  TimeLogInput,
  TimeLogOutcome,
  TimeLogResult,
  TimeLogBatchResult,
  TimeConfirmDayResult,
  DayReport,
  DayReportEntry,
  DayReportProductRow,
  DayReportActionRow,
} from './time.js';
export { segmentConversation, DEFAULT_GAP_MINUTES, ROUND_MINUTES } from './segment.js';
export type { ConversationMessage, WorklogSegment } from './segment.js';
export { AgentRunsApi } from './agentRuns.js';
export type {
  AgentRunStatus,
  RunnerEventKind,
  RunnerEvent,
  RunMessage,
  ClaimedRun,
  HeartbeatResult,
  AppendEventsResult,
  FinishInput,
  FinishResult,
} from './agentRuns.js';

export type {
  CalendarAccount,
  CalendarConnectionStatus,
  CalendarConnectionStatuses,
  CalendarEvent,
  CalendarEventAttendee,
  CalendarEventTime,
  CalendarEventWithSource,
  CalendarInfo,
  CalendarPreferences,
  CalendarProviderName,
  CreatedCalendarEvent,
} from './types/calendar.js';
export type {
  CalendarAccountSelector,
  CalendarCreateEventInput,
  CalendarListEventsOptions,
  CalendarSelectCalendarsInput,
} from './calendar.js';
export { CALENDAR_MAX_RESULTS, CALENDAR_MAX_SELECTED } from './calendar.js';
export type { Cycle, CycleDetail, CycleStatus } from './types/cycle.js';
export { AgentGuidanceApi } from './agentGuidance.js';
export type { AgentContextOptions, AgentMethodOptions } from './agentGuidance.js';
export type {
  AgentContextAdr,
  AgentContextDecision,
  AgentContextInstruction,
  AgentContextList,
  AgentContextPayload,
  AgentInstructionScope,
  AgentMethodDocument,
  AgentMethodPayload,
} from './types/agentGuidance.js';
export type {
  CycleListOptions,
  CycleCreateInput,
  CycleUpdateInput,
} from './cycles.js';
