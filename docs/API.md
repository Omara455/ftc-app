# Mobile API: `ftcksu.com/api/mobile/v1`

**Where it lives:** in the portal repo (Laravel + Inertia + React), as a versioned route group in `routes/api.php` with its own controllers. It reuses the portal's models, policies and rules, so there's no separate database and nothing to sync. Members sign in with their portal account.

> The app repo only *consumes* this API. When the portal's rules and the app's original contract disagreed, **the portal's rules won**. Everything that changed for the app is listed in [Changes the mobile app must make](#changes-the-mobile-app-must-make).

**Status:** Phase 1 (read-only) is built, with a feature test for every endpoint (`tests/Feature/Mobile`). Phase 2 (writes) is not built yet.

## Laravel implementation (portal repo)
- **Auth:** Laravel Sanctum personal access tokens on the `users` table (`HasApiTokens` on `User`). The API accepts tokens only: a portal session cookie never opens it (`sanctum.guard = []`).
  - Login checks the portal's credentials and rules (`App\Support\LoginRules`). It returns a token named after the device, which expires after **90 days**. There is **one token per device name**: signing in again with the same `deviceName` replaces that device's token. The app sends a unique `deviceName` per install.
  - Logout revokes the current token only.
  - Banning a member, resetting a password by mail, or changing it in حسابي revokes **all** of that member's tokens.
  - Every authenticated request checks for a ban. A banned member gets `403` with the portal's message (`EnsureNotBanned::REFUSAL`).
- **Routes:** `Route::prefix('mobile/v1')->name('mobile.')`. Login and forgot are public. Everything else uses `auth:sanctum`.
- **Controllers:** `App\Http\Controllers\Mobile\*`, kept thin. The rules live in `App\Support` classes that the portal uses too: `LoginRules`, `PasswordResetLinks`, `Leaderboard`, `Achievements`, `RecentActivity`, `TaskAbilities`, `TaskProgress`.
- **Responses:** `App\Http\Resources\Mobile\*`, camelCase, never wrapped in `data`.
- **Rate limits:** `throttle:5,1` on login and forgot, `throttle:60,1` elsewhere.
- **Errors:** always JSON on `api/*`. `422` has `{message, errors{field:[..]}}` with the portal's Arabic messages. `401` means the token is missing, invalid, expired or revoked, so the app logs out. `403` means banned, or a policy denied the action. `404` means not found. `429` means throttled.
- **Formats:** dates are `YYYY-MM-DD` (`deadline`, `semester.startsOn`, `Achievement.unlockedAt`). Timestamps are ISO 8601 (`2026-12-20T15:04:05+03:00`). Times of day are `HH:mm`.

## Phase 1: read-only (built)
| Method | Path | Screen | Returns |
|---|---|---|---|
| POST | `/auth/login` | 01, 02 | `{token, user: Me}`. Body: `{email, password, deviceName}`. Wrong credentials, a pending account and a banned account all return `422` with `errors.email` in the portal's words |
| POST | `/auth/logout` | 30 | `204` |
| POST | `/auth/forgot` | 03, 29 | `204` for any address. Sends the portal's reset email, or a fresh activation invite to a pending account |
| GET | `/me` | 06, 25 | `Me` |
| GET | `/me/photo` | 06, 25, 28 | The member's own photo. Needs the token. `404` if there is none |
| GET | `/tasks` | 06, 15 | `{mine: TaskSummary[], available: TaskSummary[], stats: {termHours, pendingHours, tasksDone}}` |
| GET | `/tasks/history?scope=term\|all` | 16 | `{tasksDone, approvedHours, items: [{id, title, committee: CommitteeRef, approvedAt, hours}]}` |
| GET | `/tasks/{id}` | 07, 09–13 | `Task`. `403` if the member can't see the task on the portal |
| GET | `/tasks/{id}/attachments/{attachmentId}` | 07 | The file download, with the portal's checks. Needs the token |
| GET | `/tasks/{id}/submission-files/{fileId}` | 11, 12 | The member's own hand-in file, with the portal's checks. Needs the token |
| GET | `/community` | 20, 21 | `{counts:{members, committees, teams}, leadership: MemberCard[], committees: Committee[]}` |
| GET | `/members?q=` | 21 | `MemberCard[]`. Server-side search with Arabic letter folding (أ/إ/آ/ٱ→ا, ى/ئ→ي, ؤ→و, ة→ه, spaces, tatweel and tashkeel ignored) |
| GET | `/committees/{name}` | 22 | `Committee & {leaders: MemberCard[], members: MemberCard[]}`. `{name}` is the committee's Arabic name, URL-encoded |
| GET | `/members/{id}` | 23 | `MemberCard` |
| GET | `/leaderboard` | 24 | `{semester, myHours, myLeague, nextLeague, hoursToNext, monthlyTop: RankRow[≤10], myPosition, myMonthHours, inRanking}` |
| GET | `/achievements` | 26 | `{unlocked, total, nearest: {id, progress, target} \| null, items: Achievement[]}` |

Definitions:
- **`termHours` / `myHours` / `league`**: approved hours in the current semester (every approved hour before any semester is set), as the portal counts them.
- **`/tasks`**: the member's board, as on the portal. `mine` is the tasks they are on. `available` is the free tasks with a seat they may claim. Accounts with no committee (admins, the president and the vice president) get empty lists.
- **`/tasks/history`**: `items` are the tasks whose part was approved for the member, newest first. `hours` is the member's own credit, extra hours included. `tasksDone` is the number of items. `approvedHours` is every approved hour in the scope, by the portal's totals (HR's imported hours included).
- **`canSubmit`**: the member is on the task, the task is neither cancelled nor completed, it isn't a big ongoing task, and their part is `working` or `returned`. **`canEditSubmission`**: the same, with their part `submitted` (they may take it back and hand it in again). The portal has **no "submit only after the event" rule**: follow `canSubmit`.
- **Community** lists activated members who aren't banned.

## Phase 2: writes (not built yet)
| Method | Path | Screen | Notes |
|---|---|---|---|
| POST | `/tasks/{id}/claim` | 08 | Returns `Task`. `409` if the task is full or the member already joined |
| POST | `/tasks/{id}/leave` | 14 | Returns `204` |
| POST | `/tasks/{id}/submit` | 11, 13 | multipart: `note?` (≤1000), `link?` (URL, ≤500), `content` (required when `needsContent`, ≤20000), `files[]?` (≤5 files, ≤5 MB in total, PDF/PNG/JPG), `keepFiles[]?` (M5 proposal). Returns `Task` |
| GET | `/notifications?cursor=` | 17 | `{items: Notification[], nextCursor}` |
| POST | `/notifications/read` | 17 | `{ids?: number[]}`. Marks everything read if `ids` is empty |
| POST | `/devices` | 05 | `{expoPushToken, platform}`. Delete on logout |
| DELETE | `/devices/{expoPushToken}` | 30 | M6 proposal: called on logout, before `/auth/logout`. `204` |
| GET/PATCH | `/me/notification-settings` | 27 | `{newTasks, reviewResult, deadlineReminder, leagueUpdates}` (booleans) |
| PATCH | `/me` | 28 | multipart: `bio` (≤280), `photo?` (JPG/PNG, ≤2 MB, 200–2000 px a side). **Only these two fields.** Returns `Me`. Sent as `POST /me` with `_method=PATCH` (PHP doesn't parse multipart bodies on PATCH) |

Push notifications are sent by the portal through the Expo Push API whenever these events happen: task created for a committee, submission returned, submission approved, deadline in 3 days, achievement unlocked, league changed.

## Shapes (TypeScript)
```ts
type Gender = 'male' | 'female';
type TaskState = 'working' | 'submitted' | 'returned' | 'approved';
type TaskStatus = 'open' | 'hold' | 'cancelled' | 'completed';
type League = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

interface Me {
  id: number; universityId: string; name: string; gender: Gender | null;
  email: string; committee: CommitteeRef | null; role: string; bio: string | null; photoUrl: string | null;
  league: League; termHours: number; pendingHours: number; tasksDone: number;
  achievements: Achievement[];
  recentActivity: Activity[];
}
// id === name: the portal's stored Arabic name. label: «لجنة التقنية», «فريق التصميم», «اللجنة الإعلامية»
interface CommitteeRef { id: string; name: string; label: string }
interface PersonRef { id: number; name: string; gender: Gender | null; role: string }
interface TaskSummary {
  id: number; title: string; description: string | null; committees: CommitteeRef[]; shared: boolean;
  hours: number | null;              // null: private (taken by others) or not set yet
  deadline: string | null;           // null on big ongoing tasks
  myState: TaskState | null; returnNote: string | null;
  joinedCount: number; capacity: number | null;
  location: string | null; timeFrom: string | null; timeTo: string | null; // "HH:mm" 24h
  creator: PersonRef | null;         // null if the creator's account was deleted
  submittedAt: string | null;
  people: { id: number; gender: Gender | null }[];
  status: TaskStatus; ongoing: boolean; needsContent: boolean;
}
interface Task extends TaskSummary {
  contact: { name: string | null; phone: string | null } | null;
  createdAt: string;
  myJoinedAt: string | null;         // set on a free task's seat (claimed, or added by its creator); null on assigned tasks
  attachments: FileRef[];
  people: { id: number; name: string; gender: Gender | null; me: boolean; state: TaskState }[];
  mySubmission: { note: string | null; link: string | null; content: string | null; files: FileRef[]; submittedAt: string | null;
                  returnedAt: string | null; returnNote: string | null; approvedAt: string | null } | null;
  canClaim: boolean; canLeave: boolean; canSubmit: boolean; canEditSubmission: boolean;
}
interface FileRef { name: string; size: number; url: string }   // url needs the Authorization header
interface MemberCard { id: number; name: string; gender: Gender | null; committee: CommitteeRef | null; role: string; league: League;
  photoUrl: string | null;           // the viewer's own card only; null for everyone else
  roleKind: 'president'|'vice'|'leader'|'deputy'|'advisor'|'member' }
interface Committee extends CommitteeRef { membersCount: number; leader: MemberCard | null; deputy: MemberCard | null; isMine: boolean }
type Activity =
  | { type: 'task_approved'; at: string; task: { id: number; title: string }; hours: number }
  | { type: 'task_joined'; at: string; task: { id: number; title: string } };
interface RankRow { position: number; id: number; name: string; gender: Gender | null; committee: CommitteeRef | null }
interface Achievement { id: 'journey-start'|'first-task'|'tasks-5'|'tasks-25'|'hours-10'|'hours-50'|'hours-100'|'week-top1'|'leadership'; name: string; description: string; unlockedAt: string | null; progress?: number; target?: number }
interface Notification { id: number; type: 'task_returned'|'task_new'|'deadline'|'task_approved'|'achievement'|'league'; title: string; body: string; taskId?: number;
  league?: League;                   // M6 proposal: colour of a `league` item
  readAt: string | null; createdAt: string }
```

**Privacy (the portal's rules, which win over the original contract):**
- Other members' hours never leave the server. The leaderboard's `monthlyTop` carries position, name, gender and committee only. The only hours returned are the viewer's own (`myHours`, `myMonthHours`). This matches the portal's leaderboard exactly.
- `MemberCard` never includes hours, bio, achievements, email or a photo. The portal shows a member's bio, achievements and photo to that member alone. The hour achievements would also reveal roughly how many hours someone has.
- A task's hours are hidden from members who aren't on it once it's taken. Nobody sees another member's hand-in (note, link or files).

**M6 proposals (notifications), for Phase 2:**
- **`DELETE /devices/{expoPushToken}`** on logout. Also drop a device's push tokens when its Sanctum token is revoked, because a logout made offline can't send the DELETE.
- **Push payload `data`:** `{notificationId, type, taskId?}` on every push, so tapping it opens the right screen and marks that notification read.
- **`Notification.league?`** on `league` items (the league reached), so the icon uses that league's colour.
- `GET /notifications` returns newest first; `nextCursor` is opaque to the app.

**M5 proposals (writes), for Phase 2:**
- **`keepFiles[]` on submit:** editing a submission (12) or resubmitting (13) opens the form with the files already uploaded. The app sends the `url`s of the ones the member kept as `keepFiles[]`; any others are deleted. New files go in `files[]` as before.
- `claim` returns `409` for "full" and "already joined" alike; the app shows «ما بقى مكان في هالمهمة.» for both.
- Answered: the portal has no "submit only after the event" rule. The app follows `canSubmit`.

## Changes the mobile app must make

These are the differences between the contract the app was built against (`docs/API.md` in the app repo) and the API as built. Where the portal's rules and the app's contract disagreed, the portal's rules won.

### Committees
1. **Committees are the portal's Arabic strings**, returned as they are. There are no English keys and no numeric ids.
2. **`CommitteeRef` is `{id: string, name: string, label: string}`.** `id` is the Arabic name itself (the same as `name`), and `key` is gone. Every `committee.id` is now a string, not a number.
3. **`label`** is the committee's display name: «لجنة التقنية», «فريق التصميم», «اللجنة الإعلامية». Use it where the contract had `Committee.title`. `title` is gone.
4. **The route is `GET /committees/{name}`**, with the Arabic name URL-encoded (`encodeURIComponent('الفعاليات (بنات)')`).
5. **Use the portal's list of 15 committees.** Teams are committees of their own, listed flat:
   الفعاليات، العلاقات العامة، الفعاليات (بنات)، التصميم، الابتكار، التقنية، الإعلامية، التسويق، كتابة المحتوى، التصوير والمونتاج، إدارة المشاريع، المالية، الموارد البشرية، شؤون الأعضاء، المقر.
   Six of them are teams (labels start with «فريق»): المقر، شؤون الأعضاء، التصوير والمونتاج، التصميم، كتابة المحتوى، التسويق.
6. **`Committee` has no `teams`, `description` or `mixed`** in Phase 1. There's no nesting of teams under committees. The boys' and girls' sides of الفعاليات are two committees.
7. **`committee` can be `null`** on `Me`, `MemberCard` and `RankRow`: admins, the president and the vice president have none.

### Leaderboard
8. **`RankRow` has no `hours`.** `monthlyTop` rows are `{position, id, name, gender, committee}`. Only the viewer's own `myHours` and `myMonthHours` carry hours.
9. **`nextLeague` and `hoursToNext` are `null` at the top level** (diamond).
10. **`semester` is `null`** before the club sets one; `myHours` then counts every approved hour.
11. **`monthlyTop` can hold fewer than 10 rows** (only members with approved hours this month are ranked). Heads, deputies, advisors and admins aren't ranked: `inRanking` is `false` and `myPosition` is `null` for them.

### Other members' profiles
12. **`GET /members/{id}` returns a plain `MemberCard`**: no `bio`, `achievements`, `achievementsUnlocked` or `achievementsTotal`. The «7 من 9» line and the achievements list on screen 23 have to go.
13. **`MemberCard.photoUrl` is `null` for everyone but the viewer.** Show the initials or gender avatar for other members.
14. **`roleKind` gains `'advisor'`** (مستشار). Admins come back as `'member'`.

### Me and activity
15. **`recentActivity` entries have no `text`.** The app writes the sentence. The types are:
    - `{type: 'task_approved', at, task: {id, title}, hours}`: a task the member was on was completed.
    - `{type: 'task_joined', at, task: {id, title}}`: the member is on a task (assigned or claimed). `at` is when the task was posted, the date the portal's own profile uses.
    There is **no `league_up`**: the portal keeps no league history.
16. **`gender` can be `null`** on `Me`, `MemberCard`, `PersonRef`, `RankRow` and people lists.
17. **`bio` can be up to 280 characters** (the contract said 160).

### Tasks
18. **New task fields:**
    - `status`: `'open' | 'hold' | 'cancelled' | 'completed'`. `mine` includes tasks in every status, so use it to tell finished and cancelled tasks from open ones.
    - `ongoing`: a big ongoing task. It has no hours or deadline of its own and is never handed in itself (its sub-tasks are).
    - `needsContent`: handing in needs written content (فريق كتابة المحتوى), for Phase 2's submit.
    - `mySubmission.content`: the written content the member handed in (`null` when the task doesn't ask for it).
19. **`hours` can be `null`**: once a task is taken, its hours are private to the people on it and its reviewers, and some tasks have no hours set yet.
20. **`deadline` can be `null`** (big ongoing tasks).
21. **`creator` can be `null`** (the creator's account was deleted). **`contact.phone` can be `null`.**
22. **`myJoinedAt` is set only for a seat on a free task** (claimed, or added by the task's creator). On an assigned task it is `null`: the portal records no date for an assignment.
23. **`mySubmission` has no `history`**: the portal keeps only the current hand-in. Its `submittedAt` is `null` once the hand-in was returned.
24. **There is no "submit only after the event" rule.** Show «التسليم بعد الفعالية» only if you add it as app-side wording; otherwise follow `canSubmit`.

### Files and photos
25. **Every file URL needs the `Authorization: Bearer <token>` header**: `Me.photoUrl`, `MemberCard.photoUrl` (your own) and every `FileRef.url` (attachments and your own submission files). They are never signed or public links.
    - Images: pass the header to `expo-image` (`source={{ uri, headers: { Authorization: 'Bearer …' } }}`).
    - Files: download them with the header (e.g. `expo-file-system` `downloadAsync(url, dest, { headers })`), then open the local copy.
    - Photo URLs carry a `?v=` that changes with the photo, so the image cache never shows an old one.

### Limits (the portal's win; Phase 2)
26. **Submit:** note ≤1000 characters, link ≤500 characters (must be a URL), at most **5 files, 5 MB in total**, PDF/PNG/JPG only. Content is required when `needsContent` (≤20000 characters). The contract said note ≤500 and 10 MB per file.
27. **Profile:** `bio` ≤280 characters. Photo JPG/PNG, ≤2 MB, 200–2000 px a side.

### Errors and formats
28. **Login refusals are all `422` with `errors.email`**: wrong credentials, a pending account (لم يتم تفعيل الحساب بعد…) and a banned account (هذا الحساب موقوف…). Show the message as it is.
29. **A banned member's requests return `403`** with the refusal in `message`. Show it and sign out. **`401`** (missing, expired, revoked or replaced token) means sign out silently. Tokens expire after 90 days, and are revoked by a ban or a password change.
30. **Dates are `YYYY-MM-DD`; timestamps are ISO 8601** with an offset.
