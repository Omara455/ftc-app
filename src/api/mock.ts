// Mock backend used when API_BASE_URL is empty. Returns the same status codes and
// JSON shapes as the Laravel API (docs/API.md), with a small delay.
//
// Handy for testing states by hand:
//   password `ftc-portal`         → signs in
//   any other password            → 422 (wrong credentials); 5 failures in a minute → 429
//   email starting with `offline` → network error
//   device offline (NetInfo)      → every request fails with a network error
//   EXPO_PUBLIC_MOCK_SCENARIO=empty → no tasks at all (screen 15)
//   EXPO_PUBLIC_MOCK_SCENARIO=error → GET /tasks* answers 500 (error state)
//   EXPO_PUBLIC_MOCK_SCENARIO=deadlines → task 101 due today, task 102 overdue
//   EXPO_PUBLIC_MOCK_SCENARIO=banned → every signed-in request answers 403 (banned member)
//   email starting with `banned` / `pending` → login refused in the portal's words
//   EXPO_PUBLIC_MOCK_DELAY=ms     → response delay (default 450)
//   writes (claim / leave / submit / PATCH /me) change in-memory state until the app reloads;
//   a second claim on a joined or full task answers 409.
import { onlineManager } from '@tanstack/react-query';

import { matchIndex } from '@/lib/arabic';
import {
  achievementsFixture,
  allMembers,
  committeeFixture,
  communityFixture,
  leaderboardFixture,
  memberFixture,
} from '@/mocks/community';
import { meFixture, MOCK_PASSWORD } from '@/mocks/me';
import {
  markNotificationsRead,
  notificationSettings,
  notificationsPage,
  updateNotificationSettings,
} from '@/mocks/notifications';
import {
  claimTask,
  emptyTasksFixture,
  historyFixture,
  leaveTask,
  submitTask,
  taskFixture,
  tasksFixture,
} from '@/mocks/tasks';

import { ApiError } from './errors';
import type { Me, NotificationSettings, ProfileInput, SubmitInput } from './types';

// Edit profile (28) changes, kept in memory like the task writes.
let profile: Pick<Me, 'bio' | 'photoUrl'> = { bio: meFixture.bio, photoUrl: meFixture.photoUrl };

function currentMe(): Me {
  const me = { ...meFixture, ...profile };
  return SCENARIO === 'empty' ? { ...me, termHours: 0, pendingHours: 0, tasksDone: 0 } : me;
}

type MockResponse = { status: number; json: unknown };

const MOCK_TOKEN = 'mock-token';
const DELAY = Number(process.env.EXPO_PUBLIC_MOCK_DELAY ?? 450);
const SCENARIO = process.env.EXPO_PUBLIC_MOCK_SCENARIO ?? 'default';
const failedLogins: number[] = [];

// The portal's own words (LoginRules, EnsureNotBanned::REFUSAL)
const WRONG_CREDENTIALS = 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
const PENDING = 'لم يتم تفعيل الحساب بعد. تحقق من رابط التفعيل المرسل إليك.';
export const BANNED = 'هذا الحساب موقوف، وسببه عند إدارة النادي.';
const refused = (message: string): MockResponse => ({
  status: 422,
  json: { message, errors: { email: [message] } },
});

const ok = (json: unknown = null, status = 200): MockResponse => ({ status, json });
const unauthenticated = (): MockResponse => ({
  status: 401,
  json: { message: 'Unauthenticated.' },
});
const notFound = (route: string): MockResponse => ({
  status: 404,
  json: { message: `Mock has no route for ${route}` },
});

// «آخر يوم» / «متأخرة» scenario: shift two deadlines without touching the fixtures.
// Deadlines are YYYY-MM-DD (the whole day).
function shiftedDeadline(id: number): string | null {
  if (SCENARIO !== 'deadlines') return null;
  const d = new Date();
  if (id === 102)
    d.setDate(d.getDate() - 1); // yesterday
  else if (id !== 101) return null; // 101: due today
  const pad = (n: number) => String(n).padStart(2, '0');
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}
function withDeadline<T extends { id: number; deadline: string | null }>(t: T): T {
  const deadline = shiftedDeadline(t.id);
  return deadline ? { ...t, deadline } : t;
}
function withDeadlines<T extends { mine: { id: number; deadline: string | null }[] }>(r: T): T {
  return { ...r, mine: r.mine.map(withDeadline) };
}

export async function mockFetch(
  method: string,
  path: string,
  body: unknown,
  token: string | null,
): Promise<MockResponse> {
  await new Promise((r) => setTimeout(r, DELAY));
  if (!onlineManager.isOnline()) throw new ApiError('network', 'Mock: device offline');

  const b = (body ?? {}) as Record<string, string>;
  const [pathname, query = ''] = path.split('?');
  const route = `${method} ${pathname}`;
  const params = new URLSearchParams(query);

  // Public routes
  switch (route) {
    case 'POST /auth/login': {
      if (b.email?.startsWith('offline')) throw new ApiError('network', 'Mock network error');
      const now = Date.now();
      while (failedLogins.length && now - failedLogins[0] > 60_000) failedLogins.shift();
      if (failedLogins.length >= 5) return { status: 429, json: { message: 'Too Many Attempts.' } };
      // Every refusal is a 422 under email, in the portal's words (API.md, change 28)
      if (b.email?.startsWith('banned')) return refused(BANNED);
      if (b.email?.startsWith('pending')) return refused(PENDING);
      if (b.password !== MOCK_PASSWORD) {
        failedLogins.push(now);
        return refused(WRONG_CREDENTIALS);
      }
      return ok({ token: MOCK_TOKEN, user: { ...currentMe(), email: b.email || meFixture.email } });
    }
    case 'POST /auth/forgot':
      if (b.email?.startsWith('offline')) throw new ApiError('network', 'Mock network error');
      return ok(null, 204);
  }

  // Everything else needs the token
  if (token !== MOCK_TOKEN) return unauthenticated();
  // A member banned while signed in: every request answers 403 with the refusal (change 29)
  if (SCENARIO === 'banned' && route !== 'POST /auth/logout' && method !== 'DELETE') {
    return { status: 403, json: { message: BANNED } };
  }
  if (SCENARIO === 'error' && pathname.startsWith('/tasks')) {
    return { status: 500, json: { message: 'Mock server error' } };
  }

  switch (route) {
    case 'POST /auth/logout':
      return ok(null, 204);
    case 'GET /me':
      return ok(currentMe());
    case 'POST /me': {
      // PATCH /me sent as POST + _method=PATCH (multipart)
      const input = body as ProfileInput;
      const bio = input.bio.trim();
      if (bio.length > 280)
        return {
          status: 422,
          json: { message: 'Invalid.', errors: { bio: ['النبذة أطول من 280 حرف.'] } },
        };
      profile = { bio: bio || null, photoUrl: input.photo ? input.photo.uri : profile.photoUrl };
      return ok(currentMe());
    }
    case 'GET /tasks':
      if (SCENARIO === 'empty') return ok(emptyTasksFixture());
      return ok(withDeadlines(tasksFixture()));
    case 'GET /tasks/history':
      return ok(historyFixture(params.get('scope') === 'all' ? 'all' : 'term'));
    case 'GET /community':
      return ok(communityFixture());
    case 'GET /members': {
      const q = params.get('q') ?? '';
      return ok(q.trim() ? allMembers.filter((m) => matchIndex(m.name, q) >= 0) : []);
    }
    case 'GET /leaderboard':
      return ok(leaderboardFixture());
    case 'GET /achievements':
      return ok(achievementsFixture());
    // ── M6: notifications, settings, devices ──
    case 'GET /notifications':
      if (SCENARIO === 'empty') return ok({ items: [], nextCursor: null });
      return ok(notificationsPage(params.get('cursor')));
    case 'POST /notifications/read':
      markNotificationsRead((body as { ids?: number[] } | undefined)?.ids);
      return ok(null, 204);
    case 'GET /me/notification-settings':
      return ok(notificationSettings());
    case 'PATCH /me/notification-settings':
      return ok(updateNotificationSettings(body as Partial<NotificationSettings>));
    case 'POST /devices':
      return ok(null, 204);
  }
  if (method === 'DELETE' && pathname.startsWith('/devices/')) return ok(null, 204);

  // GET /committees/{name}: the Arabic name, URL-encoded
  const committeeMatch = /^GET \/committees\/(.+)$/.exec(route);
  if (committeeMatch) {
    const found = committeeFixture(decodeURIComponent(committeeMatch[1]));
    return found ? ok(found) : { status: 404, json: { message: 'Not found.' } };
  }
  const memberMatch = /^GET \/members\/(\d+)$/.exec(route);
  if (memberMatch) {
    const found = memberFixture(Number(memberMatch[1]));
    return found ? ok(found) : { status: 404, json: { message: 'Not found.' } };
  }

  const write = /^POST \/tasks\/(\d+)\/(claim|leave|submit)$/.exec(route);
  if (write) {
    const id = Number(write[1]);
    if (write[2] === 'claim') return claimTask(id);
    if (write[2] === 'leave') return leaveTask(id);
    const input = body as SubmitInput;
    return submitTask(id, {
      note: input.note,
      link: input.link,
      content: input.content,
      keepFiles: input.keepFiles,
      // A real upload returns a server URL; the mock keeps the local one.
      files: input.files.map((f) => ({ name: f.name, size: f.size, url: f.uri })),
    });
  }

  const taskMatch = /^GET \/tasks\/(\d+)$/.exec(route);
  if (taskMatch) {
    const found = taskFixture(Number(taskMatch[1]));
    const task = found ? withDeadline(found) : null;
    return task ? ok(task) : { status: 404, json: { message: 'Not found.' } };
  }

  return notFound(route);
}
