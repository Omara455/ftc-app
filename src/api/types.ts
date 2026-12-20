// Response shapes of /api/mobile/v1 — copied from docs/API.md (the portal's
// docs/mobile-api.md, "as built"). Keep them in sync.
export type Gender = 'male' | 'female';
export type TaskState = 'working' | 'submitted' | 'returned' | 'approved';
export type TaskStatus = 'open' | 'hold' | 'cancelled' | 'completed';
export type League = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
/** The portal's raw role (MemberCard/PersonRef/Me `role`); `src/i18n/roles.ts` words it. */
export type Role =
  | 'member'
  | 'head'
  | 'deputy'
  | 'advisor'
  | 'admin'
  | 'superadmin'
  | 'president'
  | 'vice_president';

/**
 * A committee or team, by the portal's Arabic name. `id` === `name` («التقنية»,
 * «الفعاليات (بنات)»); `label` is the display name («لجنة التقنية», «فريق التصميم»,
 * «اللجنة الإعلامية»).
 */
export interface CommitteeRef {
  id: string;
  name: string;
  label: string;
}

export interface Achievement {
  id:
    | 'journey-start'
    | 'first-task'
    | 'tasks-5'
    | 'tasks-25'
    | 'hours-10'
    | 'hours-50'
    | 'hours-100'
    | 'week-top1'
    | 'leadership';
  name: string;
  description: string;
  /** `YYYY-MM-DD` */
  unlockedAt: string | null;
  progress?: number;
  target?: number;
}

/** «آخر النشاطات»: the app writes the sentence (no `text`, no league history). */
export type Activity =
  | { type: 'task_approved'; at: string; task: { id: number; title: string }; hours: number }
  | { type: 'task_joined'; at: string; task: { id: number; title: string } };

export interface Me {
  id: number;
  universityId: string;
  name: string;
  gender: Gender | null;
  email: string;
  /** null for admins, the president and the vice president */
  committee: CommitteeRef | null;
  role: Role | string;
  /** ≤280 */
  bio: string | null;
  /** Needs the Authorization header (src/lib/authedSource.ts). */
  photoUrl: string | null;
  league: League;
  termHours: number;
  pendingHours: number;
  tasksDone: number;
  achievements: Achievement[];
  recentActivity: Activity[];
}

export interface LoginResponse {
  token: string;
  user: Me;
}

// ── Tasks ────────────────────────────────────────────────────────────────────

export interface PersonRef {
  id: number;
  name: string;
  gender: Gender | null;
  role: Role | string;
}

export interface TaskSummary {
  id: number;
  title: string;
  description: string | null;
  committees: CommitteeRef[];
  shared: boolean;
  /** null: private (the task is taken by others) or not set yet */
  hours: number | null;
  /** `YYYY-MM-DD`; null on big ongoing tasks. Also the event's date. */
  deadline: string | null;
  myState: TaskState | null;
  returnNote: string | null;
  joinedCount: number;
  capacity: number | null;
  timeFrom: string | null; // "HH:mm", 24h
  timeTo: string | null;
  location: string | null;
  /** null if the creator's account was deleted */
  creator: PersonRef | null;
  submittedAt: string | null;
  people: { id: number; gender: Gender | null }[];
  /** `mine` holds tasks in every status. */
  status: TaskStatus;
  /** A big ongoing task: no hours or deadline of its own, never handed in itself. */
  ongoing: boolean;
  /** Handing in needs written content (فريق كتابة المحتوى). */
  needsContent: boolean;
}

/** `url` needs the Authorization header (src/lib/files.ts). */
export interface FileRef {
  name: string;
  size: number;
  url: string;
}

export interface Task extends TaskSummary {
  contact: { name: string | null; phone: string | null } | null;
  createdAt: string;
  /** Set for a seat on a free task (claimed, or added by its creator); null on assigned tasks. */
  myJoinedAt: string | null;
  attachments: FileRef[];
  people: { id: number; name: string; gender: Gender | null; me: boolean; state: TaskState }[];
  /** Only the current hand-in (no history). `submittedAt` is null once it was returned. */
  mySubmission: {
    note: string | null;
    link: string | null;
    content: string | null;
    files: FileRef[];
    submittedAt: string | null;
    returnedAt: string | null;
    returnNote: string | null;
    approvedAt: string | null;
  } | null;
  canClaim: boolean;
  canLeave: boolean;
  canSubmit: boolean;
  canEditSubmission: boolean;
}

export interface TasksResponse {
  mine: TaskSummary[];
  available: TaskSummary[];
  stats: { termHours: number; pendingHours: number; tasksDone: number };
}

export type HistoryScope = 'term' | 'all';

export interface TaskHistoryResponse {
  tasksDone: number;
  approvedHours: number;
  items: {
    id: number;
    title: string;
    committee: CommitteeRef;
    approvedAt: string;
    hours: number;
  }[];
}

// ── Community, members, leaderboard, achievements ────────────────────────────

export type RoleKind = 'president' | 'vice' | 'leader' | 'deputy' | 'advisor' | 'member';

/** Never hours, bio, achievements or email. */
export interface MemberCard {
  id: number;
  name: string;
  gender: Gender | null;
  committee: CommitteeRef | null;
  role: Role | string;
  league: League;
  /** The viewer's own card only; null for everyone else. Needs the Authorization header. */
  photoUrl: string | null;
  roleKind: RoleKind;
}

/** Committees and teams, flat (teams are committees of their own). */
export interface Committee extends CommitteeRef {
  membersCount: number;
  leader: MemberCard | null;
  deputy: MemberCard | null;
  isMine: boolean;
}

export interface CommunityResponse {
  counts: { members: number; committees: number; teams: number };
  leadership: MemberCard[];
  committees: Committee[];
}

export interface CommitteeDetail extends Committee {
  leaders: MemberCard[];
  /** Sorted by league (highest first). Never hours (privacy rule 6). */
  members: MemberCard[];
}

/** GET /members/{id}: a plain MemberCard. */
export type MemberDetail = MemberCard;

/** No hours: only the viewer's own hours leave the server. */
export interface RankRow {
  position: number;
  id: number;
  name: string;
  gender: Gender | null;
  committee: CommitteeRef | null;
}

export interface LeaderboardResponse {
  /** null before the club sets one (myHours then counts every approved hour) */
  semester: { name: string; startsOn: string } | null;
  myHours: number;
  myLeague: League;
  /** null at the top (diamond) */
  nextLeague: League | null;
  hoursToNext: number | null;
  /** ≤10 rows: only members with approved hours this month are ranked */
  monthlyTop: RankRow[];
  /** null when not ranked (heads, deputies, advisors, admins) or no hours this month */
  myPosition: number | null;
  myMonthHours: number;
  inRanking: boolean;
}

export interface AchievementsResponse {
  unlocked: number;
  total: number;
  nearest: { id: Achievement['id']; progress: number; target: number } | null;
  items: Achievement[];
}

// ── Writes (Phase 2, M5) ─────────────────────────────────────────────────────

/** A file picked on the device, not uploaded yet. `file` is the browser File on web. */
export interface LocalFile {
  uri: string;
  name: string;
  size: number;
  mimeType: string;
  file?: Blob;
}

/** POST /tasks/{id}/submit (multipart). */
export interface SubmitInput {
  /** ≤1000, optional */
  note: string;
  /** a URL, ≤500 */
  link: string | null;
  /** Required when the task `needsContent` (≤20000); null otherwise. */
  content: string | null;
  /** New files, sent as `files[]`. */
  files: LocalFile[];
  /** M5 proposal: URLs of already-submitted files to keep when editing (`keepFiles[]`). */
  keepFiles: string[];
}

/** PATCH /me (multipart): only these two fields. */
export interface ProfileInput {
  bio: string;
  photo: LocalFile | null;
}

// ── Notifications (Phase 2, M6) ──────────────────────────────────────────────

export type NotificationType =
  'task_returned' | 'task_new' | 'deadline' | 'task_approved' | 'achievement' | 'league';

export interface AppNotification {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  taskId?: number;
  /** M6 proposal: the league reached, so a `league` item uses that league's colour. */
  league?: League;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsPage {
  items: AppNotification[];
  nextCursor: string | null;
}

/** GET/PATCH /me/notification-settings (screen 27). */
export interface NotificationSettings {
  newTasks: boolean;
  reviewResult: boolean;
  deadlineReminder: boolean;
  leagueUpdates: boolean;
}

/** Payload the portal puts in each push's `data`, used to deep-link a tapped notification. */
export interface PushData {
  notificationId?: number;
  type?: NotificationType;
  taskId?: number;
}
