// Role names in Arabic, ported from the portal (FTC-Web resources/js/lib/roles.js) so the app
// words a role exactly as the portal does. The API sends the raw role ('head', 'deputy'…);
// gender null → the generic (masculine) form, as on the portal.
import type { CommitteeRef, Gender, RoleKind } from '@/api/types';

const GENDERED: Record<string, { male: string; female: string }> = {
  head: { male: 'قائد', female: 'قائدة' },
  deputy: { male: 'نائب', female: 'نائبة' },
  advisor: { male: 'مستشار', female: 'مستشارة' },
  president: { male: 'رئيس النادي', female: 'رئيسة النادي' },
  vice_president: { male: 'نائب النادي', female: 'نائبة النادي' },
};

const CLUB_LEADS = ['president', 'vice_president'];

/** The bare role word: قائد / قائدة / نائب / نائبة / مستشار / مستشارة / عضو / مسؤول. */
export function roleWord(role: string, gender: Gender | null): string {
  const g = GENDERED[role];
  if (g) return g[gender === 'female' ? 'female' : 'male'];
  if (role === 'admin' || role === 'superadmin') return 'مسؤول';
  return 'عضو';
}

/** A person's role as the portal shows it: «قائدة التصميم», «نائب التسويق», «رئيس النادي», «عضو». */
export function roleLabel(
  role: string,
  committee: CommitteeRef | null | undefined,
  gender: Gender | null,
): string {
  const name = committee?.name ?? null;
  if (role === 'superadmin') return 'SUPERADMIN';
  if (role === 'admin') return 'ADMIN';
  if (role === 'head') return `${roleWord(role, gender)} ${name ?? 'اللجنة'}`;
  if (role === 'deputy') return `${roleWord(role, gender)} ${name ?? 'القائد'}`;
  if (role === 'advisor') return `${roleWord(role, gender)} ${name ?? 'اللجنة'}`;
  if (CLUB_LEADS.includes(role)) return roleWord(role, gender);
  return 'عضو';
}

/** Leadership roles get a coloured role line and an icon (M4); `advisor` sits with them. */
export const isLeadKind = (k: RoleKind) => k !== 'member';
