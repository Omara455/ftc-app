// Community / leaderboard / achievements fixtures, in the shapes of docs/API.md (the portal's
// API as built). Committees are the portal's 15 Arabic names, teams listed flat; roles are raw
// ('head', 'deputy'…); nobody's hours but my own leave the server.
import type {
  Achievement,
  AchievementsResponse,
  Committee,
  CommitteeDetail,
  CommitteeRef,
  CommunityResponse,
  Gender,
  League,
  LeaderboardResponse,
  MemberCard,
  RankRow,
  Role,
  RoleKind,
} from '@/api/types';

// The portal's committees (User::COMMITTEES); six of them are teams.
const TEAMS = ['المقر', 'شؤون الأعضاء', 'التصوير والمونتاج', 'التصميم', 'كتابة المحتوى', 'التسويق'];
const ADJECTIVE = ['الإعلامية', 'المالية'];
const label = (name: string) =>
  ADJECTIVE.includes(name) ? `اللجنة ${name}` : `${TEAMS.includes(name) ? 'فريق' : 'لجنة'} ${name}`;
export const ref = (name: string): CommitteeRef => ({ id: name, name, label: label(name) });

const KIND: Record<Role, RoleKind> = {
  member: 'member',
  head: 'leader',
  deputy: 'deputy',
  advisor: 'advisor',
  admin: 'member',
  superadmin: 'member',
  president: 'president',
  vice_president: 'vice',
};

let nextId = 100;
function member(
  name: string,
  gender: Gender | null,
  committee: string | null,
  role: Role,
  league: League,
  id = nextId++,
): MemberCard {
  return {
    id,
    name,
    gender,
    committee: committee ? ref(committee) : null,
    role,
    league,
    photoUrl: null, // only the viewer's own card carries a photo
    roleKind: KIND[role],
  };
}

// The signed-in member (id 1 = meFixture)
const me = member('عبدالله القحطاني', 'male', 'التقنية', 'member', 'silver', 1);

// The club's top two have no committee
const lama = member('لمى العتيبي', 'female', null, 'president', 'diamond');
const turki = member('تركي العنزي', 'male', null, 'vice_president', 'platinum');
const faisal = member('فيصل الدوسري', 'male', 'التقنية', 'head', 'platinum', 10);
const sara = member('سارة المطيري', 'female', 'التقنية', 'deputy', 'gold');
const advisor = member('د. خالد العمري', 'male', 'التقنية', 'advisor', 'bronze');

const techMembers: MemberCard[] = [
  member('محمد الشهري', 'male', 'التقنية', 'member', 'platinum'),
  member('ريم الزهراني', 'female', 'التقنية', 'member', 'gold'),
  me,
  member('عبدالعزيز القرني', 'male', 'التقنية', 'member', 'silver'),
  // The portal has no gender for some imported accounts
  member('لين الحربي', null, 'التقنية', 'member', 'bronze'),
];

const heads: Record<string, MemberCard> = {
  التقنية: faisal,
  الفعاليات: member('سلطان الشهري', 'male', 'الفعاليات', 'head', 'gold'),
  'الفعاليات (بنات)': member('نورة الشهري', 'female', 'الفعاليات (بنات)', 'head', 'gold'),
  الابتكار: member('عبدالرحمن السبيعي', 'male', 'الابتكار', 'head', 'gold'),
  الإعلامية: member('هيفاء القحطاني', 'female', 'الإعلامية', 'head', 'platinum', 11),
  'العلاقات العامة': member('مشاعل العتيبي', 'female', 'العلاقات العامة', 'head', 'silver'),
  'الموارد البشرية': member('سلمان الدوسري', 'male', 'الموارد البشرية', 'head', 'gold'),
  'إدارة المشاريع': member('ماجد الغامدي', 'male', 'إدارة المشاريع', 'head', 'silver'),
  المالية: member('دانة الحربي', 'female', 'المالية', 'head', 'silver'),
  التصميم: member('جود الزهراني', 'female', 'التصميم', 'head', 'gold'),
  التسويق: member('بندر القرني', 'male', 'التسويق', 'head', 'silver'),
  'كتابة المحتوى': member('أروى السالم', 'female', 'كتابة المحتوى', 'head', 'gold'),
  'التصوير والمونتاج': member('فهد العنزي', 'male', 'التصوير والمونتاج', 'head', 'silver'),
  'شؤون الأعضاء': member('رهف المطيري', 'female', 'شؤون الأعضاء', 'head', 'silver'),
  المقر: member('نايف الشمري', 'male', 'المقر', 'head', 'bronze'),
};

function committee(name: string, membersCount: number, extra: Partial<Committee> = {}): Committee {
  return {
    ...ref(name),
    membersCount,
    leader: heads[name] ?? null,
    deputy: null,
    isMine: false,
    ...extra,
  };
}

// The portal's order (User::COMMITTEES)
const committees: Committee[] = [
  committee('الفعاليات', 25),
  committee('العلاقات العامة', 37),
  committee('الفعاليات (بنات)', 22),
  committee('التصميم', 18),
  committee('الابتكار', 65),
  committee('التقنية', 32, { isMine: true, deputy: sara }),
  committee('الإعلامية', 31),
  committee('التسويق', 1),
  committee('كتابة المحتوى', 27),
  committee('التصوير والمونتاج', 10),
  committee('إدارة المشاريع', 3),
  committee('المالية', 3),
  committee('الموارد البشرية', 21),
  committee('شؤون الأعضاء', 24),
  committee('المقر', 4),
];

export const communityFixture = (): CommunityResponse => ({
  counts: { members: 290, committees: 9, teams: 6 },
  leadership: [lama, turki],
  committees,
});

/** GET /committees/{name} */
export function committeeFixture(name: string): CommitteeDetail | null {
  const c = committees.find((x) => x.name === name);
  if (!c) return null;
  const members =
    name === 'التقنية'
      ? techMembers
      : [
          member('بدر العمري', 'male', name, 'member', 'gold'),
          member('هيا الدوسري', 'female', name, 'member', 'silver'),
          member('سلطان الشمري', 'male', name, 'member', 'bronze'),
        ];
  return {
    ...c,
    leaders: [c.leader, c.deputy, name === 'التقنية' ? advisor : null].filter(
      (m): m is MemberCard => m != null,
    ),
    members,
  };
}

// Everyone searchable (GET /members?q=)
export const allMembers: MemberCard[] = [
  lama,
  turki,
  faisal,
  sara,
  advisor,
  ...techMembers,
  ...Object.values(heads).filter((m) => m !== faisal),
  member('سالم الحربي', 'male', 'الفعاليات', 'member', 'silver'),
  member('سامي العتيبي', 'male', 'الابتكار', 'member', 'bronze'),
  member('ساره الغامدي', 'female', 'التصميم', 'member', 'gold'),
  member('خالد الشمري', 'male', 'الفعاليات', 'member', 'diamond'),
  member('نورة السالم', 'female', 'الإعلامية', 'member', 'gold'),
];

const ach = (
  id: Achievement['id'],
  name: string,
  description: string,
  unlockedAt: string | null,
  progress?: number,
  target?: number,
): Achievement => ({ id, name, description, unlockedAt, progress, target });

/** `YYYY-MM-DD`, `daysAgo` days before today (local) */
const day = (daysAgo: number) => {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The signed-in member's 9 achievements (screen 26). */
export const myAchievements: Achievement[] = [
  ach('journey-start', 'بداية الرحلة', 'انضممت للنادي', day(45)),
  ach('first-task', 'أول مهمة', 'اعتُمدت أول مهمة لك', day(34)),
  ach('hours-10', 'عشر ساعات', '10 ساعات معتمدة', day(4)),
  ach('tasks-5', 'خمس مهام', '5 مهام معتمدة', day(14)),
  ach('tasks-25', 'ماراثون المهام', '25 مهمة معتمدة', null, 6, 25),
  ach('hours-50', 'خمسون ساعة', '50 ساعة معتمدة', null, 14, 50),
  ach('hours-100', 'مئة ساعة', '100 ساعة معتمدة', null, 14, 100),
  ach('week-top1', 'نجم الأسبوع', 'تصدّر أسبوعًا', null),
  ach('leadership', 'قيادة', 'دور قيادي', null),
];

export const achievementsFixture = (): AchievementsResponse => ({
  unlocked: myAchievements.filter((a) => a.unlockedAt).length,
  total: myAchievements.length,
  nearest: { id: 'hours-50', progress: 14, target: 50 },
  items: myAchievements,
});

/** GET /members/{id}: a plain MemberCard (no bio, achievements or hours). */
export const memberFixture = (id: number): MemberCard | null =>
  allMembers.find((x) => x.id === id) ?? null;

const row = (position: number, name: string, gender: Gender | null, c: string): RankRow => ({
  position,
  id: 200 + position,
  name,
  gender,
  committee: ref(c),
});

export const leaderboardFixture = (): LeaderboardResponse => ({
  semester: { name: 'الفصل الأول 1448', startsOn: '2026-08-30' },
  myHours: 14,
  myLeague: 'silver',
  nextLeague: 'gold',
  hoursToNext: 16,
  // Names only: other members' hours never leave the server
  monthlyTop: [
    row(1, 'خالد الشمري', 'male', 'الفعاليات'),
    row(2, 'ريم الزهراني', 'female', 'التقنية'),
    row(3, 'نورة السالم', 'female', 'الإعلامية'),
    row(4, 'سلمان القرني', 'male', 'الفعاليات'),
    row(5, 'هيا الدوسري', 'female', 'التصميم'),
    row(6, 'بدر العمري', 'male', 'الموارد البشرية'),
    row(7, 'لين الحربي', null, 'التقنية'),
    row(8, 'سلطان الشمري', 'male', 'الابتكار'),
    row(9, 'مشاعل العتيبي', 'female', 'العلاقات العامة'),
    row(10, 'ماجد الغامدي', 'male', 'إدارة المشاريع'),
  ],
  myPosition: 18,
  myMonthHours: 6,
  inRanking: true,
});
