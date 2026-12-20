// Task fixtures in the shapes of docs/API.md (the portal's API as built). Sample data from the
// artboards; dates are relative to today so «باقي 3 أيام» etc. stay true.
// Deadlines are `YYYY-MM-DD`; timestamps are ISO 8601.
import type {
  FileRef,
  PersonRef,
  Task,
  TaskHistoryResponse,
  TasksResponse,
  TaskSummary,
} from '@/api/types';

import { ref } from './community';

const tech = ref('التقنية');
const media = ref('الإعلامية');
const events = ref('الفعاليات');
const hr = ref('الموارد البشرية');
const design = ref('التصميم');
const content = ref('كتابة المحتوى');

const faisal: PersonRef = { id: 10, name: 'فيصل الدوسري', gender: 'male', role: 'head' };
const haifa: PersonRef = { id: 11, name: 'هيفاء القحطاني', gender: 'female', role: 'head' };

/** `YYYY-MM-DD`, `days` from today (local) */
function date(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** ISO timestamp `days` from today at hh:mm */
function at(days: number, hh = 12, mm = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
}
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const base = {
  shared: false,
  returnNote: null,
  timeFrom: null,
  timeTo: null,
  location: null,
  submittedAt: null,
  people: [],
  contact: null,
  myJoinedAt: null,
  attachments: [],
  mySubmission: null,
  canClaim: false,
  canLeave: false,
  canSubmit: false,
  canEditSubmission: false,
  status: 'open',
  ongoing: false,
  needsContent: false,
} satisfies Partial<Task>;

const tasks: Record<number, Task> = {
  // 10 · working on it (a seat I claimed)
  101: {
    ...base,
    id: 101,
    title: 'توثيق مسارات الواجهة البرمجية للتطبيق',
    description:
      'نحتاج توثيق أول مسارات /api/mobile/v1: الطلب والاستجابة لكل مسار مع مثال، ورموز الأخطاء. التسليم برابط لملف التوثيق على GitHub.',
    committees: [tech],
    hours: 4,
    deadline: date(3),
    myState: 'working',
    joinedCount: 2,
    capacity: 3,
    location: 'عن بُعد',
    creator: faisal,
    createdAt: at(-2, 10),
    myJoinedAt: at(-1, 18),
    contact: { name: 'فيصل الدوسري', phone: '0500000000' },
    attachments: [
      { name: 'api-outline.pdf', size: 420_000, url: 'https://example.com/api-outline.pdf' },
    ],
    people: [
      { id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'working' },
      { id: 21, name: 'سلمان العتيبي', gender: 'male', me: false, state: 'working' },
    ],
    canLeave: true,
    canSubmit: true,
  },
  // 13 · returned (assigned to me: no join date). The returned hand-in has no submittedAt.
  102: {
    ...base,
    id: 102,
    title: 'مراجعة نموذج التسجيل على الجوال',
    description: 'جرّب نموذج التسجيل الجديد على أكثر من جهاز، واكتب الملاحظات مع لقطات الشاشة.',
    committees: [tech],
    hours: 2,
    deadline: date(2),
    myState: 'returned',
    returnNote: 'الشغل ممتاز، بس أضف لقطات للشاشات الصغيرة وارفعها من جديد عشان نعتمدها.',
    joinedCount: 1,
    capacity: null,
    location: 'عن بُعد',
    creator: faisal,
    createdAt: at(-6, 9),
    people: [{ id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'returned' }],
    mySubmission: {
      note: 'اختبرت النموذج على آيفون وأندرويد، والملاحظات في الملف.',
      link: null,
      content: null,
      files: [{ name: 'registration-review.pdf', size: 840_000, url: 'https://example.com/r.pdf' }],
      submittedAt: null,
      returnedAt: minutesAgo(60),
      returnNote: 'الشغل ممتاز، بس أضف لقطات للشاشات الصغيرة وارفعها من جديد عشان نعتمدها.',
      approvedAt: null,
    },
    canSubmit: true,
  },
  // 12 · submitted, waiting for approval
  103: {
    ...base,
    id: 103,
    title: 'تصميم بطاقة FTC Talks',
    description: 'بطاقة للفعالية بمقاسين: منشور وقصة، بهوية النادي.',
    committees: [design],
    hours: 2,
    deadline: date(4),
    myState: 'submitted',
    joinedCount: 1,
    capacity: 1,
    location: 'عن بُعد',
    creator: haifa,
    createdAt: at(-4, 11),
    myJoinedAt: at(-3, 19),
    submittedAt: minutesAgo(1),
    people: [{ id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'submitted' }],
    mySubmission: {
      note: 'صممت البطاقة بالمقاسين، وأرفقت الملفات المفتوحة مع نسخة للطباعة.',
      link: 'figma.com/file/ftc-talks-card',
      content: null,
      files: [{ name: 'ftc-talks-card.pdf', size: 1_200_000, url: 'https://example.com/c.pdf' }],
      submittedAt: minutesAgo(1),
      returnedAt: null,
      returnNote: null,
      approvedAt: null,
    },
    canEditSubmission: true,
  },
  // A big ongoing task: no hours or deadline of its own, never handed in itself
  104: {
    ...base,
    id: 104,
    title: 'تطوير بوابة الأعضاء',
    description: 'المشروع المستمر لبوابة النادي. المهام الفرعية تنزل كمهام مستقلة.',
    committees: [tech],
    hours: null,
    deadline: null,
    myState: 'working',
    joinedCount: 6,
    capacity: null,
    creator: faisal,
    createdAt: at(-60, 10),
    people: [{ id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'working' }],
    ongoing: true,
  },
  // Cancelled while I was on it: in `mine`, hidden from «مهامي»
  105: {
    ...base,
    id: 105,
    title: 'تجهيز ركن النادي في معرض الأندية',
    description: 'تأجل المعرض للترم الجاي.',
    committees: [events, tech],
    shared: true,
    hours: 3,
    deadline: date(5),
    myState: 'working',
    joinedCount: 2,
    capacity: 4,
    creator: faisal,
    createdAt: at(-8, 10),
    people: [{ id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'working' }],
    status: 'cancelled',
  },
  // Approved: in `mine` too; the home list leaves it to «مهامي المنجزة»
  106: {
    ...base,
    id: 106,
    title: 'تجهيز معمل الهاكاثون',
    description: 'تركيب الأجهزة واختبار الشبكة قبل الهاكاثون.',
    committees: [tech],
    hours: 4,
    deadline: date(-7),
    myState: 'approved',
    joinedCount: 3,
    capacity: 3,
    creator: faisal,
    createdAt: at(-14, 10),
    people: [{ id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'approved' }],
    mySubmission: {
      note: 'جهزنا 20 جهاز وتأكدنا من الشبكة.',
      link: null,
      content: null,
      files: [],
      submittedAt: at(-8, 20),
      returnedAt: null,
      returnNote: null,
      approvedAt: at(-7, 10),
    },
    status: 'completed',
  },
  // Handing in needs written content (فريق كتابة المحتوى); reachable at /tasks/107
  107: {
    ...base,
    id: 107,
    title: 'كتابة منشور إعلان FTC Talks',
    description: 'منشور قصير يعرّف بالفعالية ومتحدثيها.',
    committees: [content],
    hours: 1,
    deadline: date(6),
    myState: 'working',
    joinedCount: 1,
    capacity: 1,
    creator: haifa,
    createdAt: at(-1, 9),
    myJoinedAt: at(-1, 12),
    people: [{ id: 1, name: 'عبدالله القحطاني', gender: 'male', me: true, state: 'working' }],
    canLeave: true,
    canSubmit: true,
    needsContent: true,
  },
  // 07 · available (an event: it has a time slot)
  301: {
    ...base,
    id: 301,
    title: 'تغطية تقنية لفعالية FTC Talks',
    description:
      'تجهيز البث المباشر والعرض على شاشات المسرح، واختبار الميكروفونات، ودعم المتحدثين في ربط أجهزتهم قبل الجلسة بنصف ساعة.',
    committees: [tech, media],
    shared: true,
    hours: 3,
    deadline: date(2),
    myState: null,
    joinedCount: 2,
    capacity: 4,
    timeFrom: '19:00',
    timeTo: '21:00',
    location: 'مسرح كلية علوم الحاسب',
    creator: haifa,
    createdAt: minutesAgo(180),
    contact: { name: 'هيفاء القحطاني', phone: null },
    people: [
      { id: 21, name: 'سلمان العتيبي', gender: 'male', me: false, state: 'working' },
      { id: 22, name: 'محمد الشهري', gender: 'male', me: false, state: 'working' },
    ],
    canClaim: true,
  },
  // The creator's account was deleted
  302: {
    ...base,
    id: 302,
    title: 'تحديث صفحة الخريجين في موقع النادي',
    description: 'إضافة الدفعة الجديدة وتحديث صور الخريجين وروابط حساباتهم.',
    committees: [tech],
    hours: 5,
    deadline: date(6),
    myState: null,
    joinedCount: 0,
    capacity: 2,
    location: 'عن بُعد',
    creator: null,
    createdAt: at(-1, 14),
    canClaim: true,
  },
  // Taken by someone else: its hours are private to the people on it
  303: {
    ...base,
    id: 303,
    title: 'تصوير لقاء الأعضاء الجدد',
    description: 'تصوير اللقاء وتجهيز ألبوم للنشر خلال يومين.',
    committees: [ref('التصوير والمونتاج')],
    hours: null,
    deadline: date(9),
    myState: null,
    joinedCount: 1,
    capacity: 3,
    timeFrom: '18:00',
    timeTo: '20:00',
    location: 'قاعة النشاط الطلابي',
    creator: haifa,
    createdAt: at(-1, 9),
    people: [{ id: 23, name: 'ريم الزهراني', gender: null, me: false, state: 'working' }],
    canClaim: true,
  },
};

function summary(t: Task): TaskSummary {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    committees: t.committees,
    shared: t.shared,
    hours: t.hours,
    deadline: t.deadline,
    myState: t.myState,
    returnNote: t.returnNote,
    joinedCount: t.joinedCount,
    capacity: t.capacity,
    timeFrom: t.timeFrom,
    timeTo: t.timeTo,
    location: t.location,
    creator: t.creator,
    submittedAt: t.submittedAt,
    people: t.people.map(({ id, gender }) => ({ id, gender })),
    status: t.status,
    ongoing: t.ongoing,
    needsContent: t.needsContent,
  };
}

// Order of the fixtures; which list a task lands in follows its (mutable) state.
const ORDER = [101, 102, 103, 104, 105, 106, 107, 301, 302, 303];

export const tasksFixture = (): TasksResponse => ({
  // Every task I'm on, in any status (the app filters what «مهامي» shows)
  mine: ORDER.filter((id) => tasks[id].myState).map((id) => summary(tasks[id])),
  available: ORDER.filter(
    (id) => tasks[id].myState === null && tasks[id].canClaim && tasks[id].status === 'open',
  ).map((id) => summary(tasks[id])),
  stats: {
    termHours: 14,
    pendingHours: ORDER.filter((id) => tasks[id].myState === 'submitted').reduce(
      (sum, id) => sum + (tasks[id].hours ?? 0),
      0,
    ),
    tasksDone: 6,
  },
});

// ── Writes (Phase 2): the mock keeps state in memory until the app reloads ────

const ME = { id: 1, name: 'عبدالله القحطاني', gender: 'male' as const };
const HOURS: Record<number, number> = { 303: 2 }; // hours the claimer gets to see

export type MockWriteResult = { status: number; json: unknown };
const invalid = (errors: Record<string, string>): MockWriteResult => ({
  status: 422,
  json: {
    message: Object.values(errors)[0],
    errors: Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, [v]])),
  },
});

export function claimTask(id: number): MockWriteResult {
  const t = tasks[id];
  if (!t) return { status: 404, json: { message: 'Not found.' } };
  if (t.myState !== null || (t.capacity != null && t.joinedCount >= t.capacity))
    return { status: 409, json: { message: 'Task is full or already joined.' } };
  tasks[id] = {
    ...t,
    hours: t.hours ?? HOURS[id] ?? null,
    myState: 'working',
    myJoinedAt: new Date().toISOString(),
    joinedCount: t.joinedCount + 1,
    people: [{ ...ME, me: true, state: 'working' }, ...t.people],
    canClaim: false,
    canLeave: true,
    // The portal has no "submit only after the event" rule
    canSubmit: !t.ongoing,
  };
  return { status: 200, json: tasks[id] };
}

export function leaveTask(id: number): MockWriteResult {
  const t = tasks[id];
  if (!t) return { status: 404, json: { message: 'Not found.' } };
  if (!t.canLeave) return { status: 403, json: { message: 'This action is unauthorized.' } };
  tasks[id] = {
    ...t,
    myState: null,
    myJoinedAt: null,
    joinedCount: Math.max(0, t.joinedCount - 1),
    people: t.people.filter((p) => !p.me),
    mySubmission: null,
    submittedAt: null,
    canClaim: true,
    canLeave: false,
    canSubmit: false,
    canEditSubmission: false,
  };
  return { status: 204, json: null };
}

const ALLOWED = /\.(pdf|png|jpe?g)$/i;

/** The portal's limits (API.md, change 26), with its kind of Arabic messages. */
export function submitTask(
  id: number,
  input: {
    note: string;
    link: string | null;
    content: string | null;
    files: FileRef[];
    keepFiles: string[];
  },
): MockWriteResult {
  const t = tasks[id];
  if (!t) return { status: 404, json: { message: 'Not found.' } };
  if (!t.canSubmit && !t.canEditSubmission)
    return { status: 403, json: { message: 'This action is unauthorized.' } };
  const note = input.note.trim();
  const text = input.content?.trim() ?? '';
  if (note.length > 1000) return invalid({ note: 'الملاحظة أطول من 1000 حرف.' });
  if (
    input.link &&
    (input.link.length > 500 || !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/.test(input.link))
  )
    return invalid({ link: 'الرابط غير صحيح.' });
  if (t.needsContent && !text) return invalid({ content: 'اكتب المحتوى.' });
  if (text.length > 20000) return invalid({ content: 'المحتوى أطول من 20000 حرف.' });
  const prev = t.mySubmission;
  const kept = (prev?.files ?? []).filter((f) => input.keepFiles.includes(f.url));
  const files = [...kept, ...input.files];
  if (files.length > 5) return invalid({ files: 'خمسة ملفات بالكثير.' });
  if (input.files.some((f) => !ALLOWED.test(f.name)))
    return invalid({ files: 'الملفات المسموحة: PDF وPNG وJPG.' });
  if (files.reduce((s, f) => s + f.size, 0) > 5_000_000)
    return invalid({ files: 'مجموع الملفات أكبر من 5 ميقا.' });
  const now = new Date().toISOString();
  tasks[id] = {
    ...t,
    myState: 'submitted',
    submittedAt: now,
    returnNote: null,
    people: t.people.map((p) => (p.me ? { ...p, state: 'submitted' } : p)),
    mySubmission: {
      note: note || null,
      link: input.link,
      content: t.needsContent ? text : null,
      files,
      submittedAt: now,
      returnedAt: null,
      returnNote: null,
      approvedAt: null,
    },
    canLeave: false,
    canSubmit: false,
    canEditSubmission: true,
  };
  return { status: 200, json: tasks[id] };
}

/** Screen 15: a member with nothing yet this term. */
export const emptyTasksFixture = (): TasksResponse => ({
  mine: [],
  available: [],
  stats: { termHours: 0, pendingHours: 0, tasksDone: 0 },
});

export const taskFixture = (id: number): Task | null => tasks[id] ?? null;

const termItems: TaskHistoryResponse['items'] = [
  {
    id: 201,
    title: 'تصميم بطاقة فعالية FTC Talks',
    committee: design,
    approvedAt: at(-1),
    hours: 3,
  },
  { id: 106, title: 'تجهيز معمل الهاكاثون', committee: tech, approvedAt: at(-7), hours: 4 },
  { id: 203, title: 'مراجعة محتوى صفحة الفعاليات', committee: tech, approvedAt: at(-14), hours: 2 },
  { id: 204, title: 'إعداد استبيان رضا الأعضاء', committee: hr, approvedAt: at(-20), hours: 2 },
  {
    id: 205,
    title: 'دعم التسجيل في Startup Fair',
    committee: events,
    approvedAt: at(-27),
    hours: 2,
  },
  {
    id: 206,
    title: 'ترتيب ملفات اللجنة على Drive',
    committee: tech,
    approvedAt: at(-34),
    hours: 1,
  },
];
const olderItems: TaskHistoryResponse['items'] = [
  { id: 207, title: 'تنظيم ورشة Git للمبتدئين', committee: tech, approvedAt: at(-120), hours: 5 },
  { id: 208, title: 'تغطية يوم المهنة', committee: media, approvedAt: at(-140), hours: 3 },
];

export function historyFixture(scope: 'term' | 'all'): TaskHistoryResponse {
  const items = scope === 'all' ? [...termItems, ...olderItems] : termItems;
  return {
    tasksDone: items.length,
    approvedHours: items.reduce((sum, i) => sum + i.hours, 0),
    items,
  };
}
