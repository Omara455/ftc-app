// Deadline label for tasks still in my hands (working, or returned to me to fix).
//   ≥ 1 day left → «باقي 3 أيام» (amber) · due today → «آخر يوم» (amber)
//   past due     → «متأخرة» (danger red)
// Approved / submitted tasks and available ones show no deadline label, and neither do tasks
// without a deadline (big ongoing tasks). Deadlines are `YYYY-MM-DD`: due through the end of that day.
import type { TaskState } from '@/api/types';
import { ar } from '@/i18n/ar';
import { daysUntil, endOfDay } from '@/i18n/dates';
import { daysLeftLabel } from '@/i18n/format';

export type DeadlineInfo = { label: string; overdue: boolean };

export function deadlineInfo(
  deadline: string | null,
  state: TaskState | null,
  now = new Date(),
): DeadlineInfo | null {
  if (!deadline || (state !== 'working' && state !== 'returned')) return null;
  const days = daysUntil(deadline, now);
  if (days >= 1) return { label: daysLeftLabel(days), overdue: false };
  // Same calendar day: overdue only once the deadline time itself has passed.
  if (days === 0 && endOfDay(deadline).getTime() >= now.getTime()) {
    return { label: ar.task.dueToday, overdue: false };
  }
  return { label: ar.task.overdue, overdue: true };
}
