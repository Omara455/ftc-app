# Progress and decisions

**Read this first in a new session**, after `CLAUDE.md`. It records what's built, every decision the project owner has approved, what's still open, and what comes next. Keep it up to date at the end of every milestone.

Last updated: 2026-12-20. Development resumed: the portal built the Phase 1 API, and M8 aligns the app with it (`m8-api-alignment`, PR #10 open, not merged). The device check is still open.

---

## 1. Status

| Milestone | Screens | PR | State |
|---|---|---|---|
| M0 Scaffold | — | (direct to `main`) | ✅ merged |
| M1 Design system | Foundations, `/dev/kit` | #1 | ✅ merged |
| M2 Auth and shell | 01–05, 30 | #2 | ✅ merged |
| M3 Tasks (read) | 06, 07, 10, 12, 13, 15, 16, 18, 19 | #3 | ✅ merged |
| M4 Community, Leaderboard, Account | 20–27, **29** (pulled forward) | #4 | ✅ merged |
| **M5 Writes (Phase 2)** | 08, 09, 11, 14, 28 | #5, #6 | ✅ merged |
| M6 Notifications (Phase 2) | 05 (`POST /devices`), 17, 27 toggles | #7 | ✅ merged |
| M7 Release readiness | a11y, Sentry, EAS, `docs/RELEASE.md`, 27 blocked-permission row | #8 | ✅ merged |
| **M8 API alignment** | the portal's API as built: 30 changes across all screens | #10 | **in review** |

Phase 1 release (PLAN.md) means an internal TestFlight / APK through EAS against `/api/mobile/v1` on staging. The Phase 1 screens are all built. That release needs the portal team's API (see §4) and an on-device check.

**Not yet verified on a device.** Every check so far is on Expo web at 390×844 plus `npm run smoke`. The owner said they'd do the EAS / Android steps in `docs/DEVICE.md` and report back; nothing has been reported yet. Biometric login, native RTL, sheets and gestures can only be checked there.

### What exists
- **Stack:** Expo SDK 58 (RN 0.88, React 19.3), Expo Router with typed routes, TanStack Query (persisted to AsyncStorage), lucide-react-native, Cairo, @gorhom/bottom-sheet, react-native-reanimated 4. Every route's file is listed in `CLAUDE.md`'s layout; `notifications` doesn't exist yet. M5 added `expo-image-picker` and `expo-document-picker`.
- **API layer:** `src/api/` holds the client (Bearer token, global logout on 401 and on a ban 403, Laravel 422 → field errors, 429/409/403/network kinds), the endpoints, the types, the query keys and the hooks.
- **The contract:** `docs/API.md` is a **copy of the portal's `docs/mobile-api.md`** (FTC-Web), the API as built. Phase 1 (read) is built on the portal; Phase 2 (writes, notifications) isn't yet. `src/api/types.ts` follows it.
- **Protected files:** every photo and file URL needs the token: `src/lib/files.ts` (`authedImage` for expo-image, `openFile` downloads with the header and opens the local copy).
- **Mock mode:** an empty `EXPO_PUBLIC_API_BASE_URL` serves `src/api/mock.ts`, which uses the fixtures in `src/mocks/`, in the portal's shapes (M8): the 15 committees by Arabic name, raw roles, nullable fields, an ongoing / a cancelled / a content task (104, 105, 107), a deleted creator (302) and private hours (303).
  - `EXPO_PUBLIC_MOCK_SCENARIO=banned` makes every signed-in request a ban 403. Emails starting with `banned` / `pending` are refused at login in the portal's words.
  - Sign in with any email and the password `ftc-portal`. Any other password returns 422; 5 failures in a minute return 429.
  - An email starting with `offline` simulates a network error.
  - `EXPO_PUBLIC_MOCK_SCENARIO=empty|error|deadlines` switches scenarios, and `EXPO_PUBLIC_MOCK_DELAY` sets the response delay.
- **Auth:** `src/auth/AuthProvider.tsx`. The token is in SecureStore (localStorage on web). The gate uses `Stack.Protected`, and the biometric check runs at boot.
- **Writes (M5):** `src/api/mutations.ts` holds join / leave / submit / edit profile with optimistic updates and rollback. The mock keeps write state in memory until reload; a second claim returns 409.
- **Notifications (M6):** `src/api/notifications.ts` (infinite list, unread state, mark-as-read, settings), `src/lib/push.ts` (register / unregister / type → screen), `src/features/notifications/PushBridge.tsx` (mounted while signed in: registers, refreshes on a push, opens a tapped push's screen, also from a cold start). Native only; web never registers.
- **Flags:** `src/config/flags.ts`. `writes` and `notifications` are off by default; turn them on with `EXPO_PUBLIC_FLAG_WRITES=1` / `EXPO_PUBLIC_FLAG_NOTIFICATIONS=1`.
- **Tooling:**
  - `npm run shot` (web screenshot vs artboard)
  - `npm run smoke` (40-step Playwright E2E against mocks, writes and notifications on, includes the a11y label audit, also in CI)
  - `scripts/generate-icons.mjs`
  - `/dev/kit`
  - CI runs lint, typecheck, prettier and smoke.

---

## 2. Approved decisions

These are settled. Don't re-ask; follow them.

### Design source and conflicts
- **The screen artboard wins over Foundations.** Note every mismatch in the PR.
- **Accessibility wins over the design.** Placeholders use `inkSoft`, not `#8079A0`, and there's no extra token for it.
- **The owner's explicit language rules win over the artboard,** e.g. «باقي 13 يوماً» where the artboard says «13 يوم».
- **SCREENS.md is fixed to match the artboard when they disagree:** «حاول مجددًا», and the full email on screen 04 so the member can spot a typo.

### Tokens and type (`src/theme/tokens.ts`)
- **Type scale** comes from Foundations: display 30/800, title 22/800, heading 17/700, cardTitle 15.5/700, body 14.5/400 at 1.8, meta 13/500, caption 11.5/600.
- **Line heights.** Where an artboard leaves line-height unset, Cairo's default (~1.875) applies. The heading, header, meta, chip and caption tokens use it. `Txt` with a custom `size` and no `leading` also defaults to 1.875.
- **`radius.card` = 18** is kept, because the screen cards use it.
- **Added tokens:**
  - `hue.*` shades (Tailwind 100–300) for text on tinted backgrounds
  - `onBrand`, `avatarGlyph`, `scrim`, `barGlass`, `warnSurface`, `pinnedSurface`, `track`, `dangerText`
  - `taskState.*.text`
  - `committee.*.text` (+ tech `bg`)
  - shadows: `brandButton` / `sheet` / `banner`
- **Approved chip label** is `#86EFAC` (green-300).
- **Committee chips** use the committee colour: text in the lighter shade, background `tint(fg, .14)`; tech uses the brand tint. The projects (`#CBD5E1`) and finance (`#FDE047`) text shades were my pick, as no artboard shows them. Colours are keyed by the portal's Arabic name (`committeeStyle()` in tokens, M8).

### Copy (all strings live in `src/i18n/ar.ts`)
- **Not in the design, approved:**
  - Too many attempts (429): «محاولات كثيرة. جرّب مرة ثانية بعد دقيقة.»
  - Server error (5xx): «صار خلل عندنا. جرّب مرة ثانية بعد شوي.»
  - Network error: reuses «ما فيه اتصال بالإنترنت»
  - Search with no results: «ما لقينا أحد بهالاسم.»
  - Deadline due today: «آخر يوم»; overdue: «متأخرة»
- **Offline writes notice (screen 19, updated design):** «الانضمام والتسليم يحتاجون اتصال. جرّبهم أول ما يرجع الإنترنت.» There is no offline submit queue; writes are simply locked while offline.
- **Committee names** come from the portal (M8): 15 committees and teams, flat, by their Arabic names, with the portal's labels («لجنة التقنية», «فريق التصميم», «اللجنة الإعلامية»).

### Arabic number agreement: everywhere, overriding artboards
1 → singular, 2 → dual, 3–10 → plural, 11+ → singular (accusative where the grammar needs it). Helpers live in `src/i18n/format.ts`:
- ساعة · ساعتين · 3 ساعات · 11 ساعة
- يوم · يومين · 3 أيام · 11 يوماً (also «باقي …»)
- مقعد / مقعدين / مقاعد / مقعداً
- عضو / عضوان / أعضاء / عضواً
- لجنة / لجنتان / لجان / لجنة
- فريق / فريقان / فرق / فريقاً

Signed numbers go inside an LTR isolate: `<Ltr>+3</Ltr> ساعات`. Server-written text goes through `isolateLatin()`, so paths and URLs keep their order.

### Gender agreement: everywhere
Match the person referred to. Examples already built: «أنشأها / أنشأتها», «أول ما يراجعه / تراجعه», «آخر إنجازاته / إنجازاتها», «العضو المتميز / العضوة المتميزة». Achievement names come from the API (e.g. «نجمة الأسبوع»).

### Behaviour
- **Deadline chip** (`src/features/tasks/deadline.ts`): shown for tasks still in my hands, meaning working **and** returned.
  - ≥1 day left → «باقي N …» in amber
  - due today → «آخر يوم» in amber
  - past the deadline → «متأخرة» in danger red
  - Submitted, approved and available tasks show no deadline chip.
- **Locked buttons (offline):** dashed outline, lock icon, `inkSoft` label (`Button locked`). Full-width CTAs are replaced by the dashed `LockedNotice` from screen 19.
- **Phase 2 UI** (join, submit, leave, edit submission, edit profile row, notification toggles, the bell, screen 05) appears only behind its flag. With the flags off, detail screens have no sticky bar.
- **Task detail** is one screen that switches on `myState`. An approved task shows all 4 stepper steps done, plus the submission (not designed).
- **More than 3 people joined:** «N من M منضمين» instead of names.
- **Committee rows:** tapping the row opens the committee. (Teams were expandable chips until M8; the portal lists them as committees of their own.)
- **«ماراثون المهام» (tasks-25) unlocked icon:** `ListChecks`, amber.
- **Tab bar:** shown on tab roots and on the committee page (22), hidden on every other pushed screen. It sits 24pt from the bottom (`tabBarBottom`).
- **Privacy rule 6 (the portal's rules, M8):** other members' hours never appear, not even on the leaderboard (names and committees only). Member pages show no bio or achievements either. Smoke checks committee and member pages and the top 10 for hour counts.
- **Change password (29):** built in M4, ahead of PLAN, because it uses Phase 1 `POST /auth/forgot`. It sends to my own email and closes the sheet.
- **Biometric login** (merged in M4, not separately reviewed):
  - Turning it on asks once.
  - While it's on, opening the app with a saved session prompts; failing or cancelling revokes the token and shows the password login.
  - Stored on the device only; the row is hidden when there's no hardware, and on web.
- **Mock data** shows 3 «مهامي» items (incl. a submitted one), against the artboard's 2. That's fine.

### M5 writes (approved in review of PR #5)
- **Sheets are components, not routes:** `src/features/tasks/sheets/{Join,Leave,Submit}Sheet.tsx`, presented from the screen underneath (like Logout and Change password).
- **09 for event tasks** (`timeFrom` set, event not over) follows its artboard:
  - chips: shared, state, hours (no committee or deadline chip; the date line repeats the date)
  - «المنضمّين  3 من 4» with «أنت، سلمان، ومحمد»
  - ~~a locked «التسليم بعد الفعالية»~~ and the «الفعالية» stepper step: removed in M8, the portal has no "submit after the event" rule; the CTA follows `canSubmit`
  - **The description card stays** below (not in the artboard).
  - Non-event tasks get the toast on top of the normal 10 layout.
- **The toast** shows until you leave the task screen (`src/lib/flash.ts`). Joining from a Tasks card opens the task with the toast.
- **Submit (11):**
  - «إرسال للاعتماد» stays disabled until the note has text.
  - **«أضف صورة أو ملف» asks first:** an inline menu offers «صورة من الألبوم» (`expo-image-picker`) or «ملف» (`expo-document-picker`). It's inline rather than a native alert, which doesn't work on web.
  - «تم الرفع» only shows on files already on the server (edit/resubmit). New files show their size only, because they upload with the submission.
- **Edit profile (28):**
  - «حفظ» and «إلغاء» go back to wherever it was opened from (`router.back()`), which is Settings today.
  - Unchanged → «حفظ» just goes back.
  - Offline → «حفظ» is locked and the photo can't be changed.
- **Leave (14)** goes back to Tasks, where the task is under «متاحة للجنتك» again straight away.
- **Android back** closes any open sheet.
- **Copy (not in the design, approved):**
  - file too big: «الملف أكبر من 10 ميقا، اختر ملف أصغر.» («م.ب» reads awkwardly in a sentence; it stays in sizes like «1.2 م.ب»)
  - 409 on join: «ما بقى مكان في هالمهمة.»
  - 403: «ما تقدر تسوي هذا على هالمهمة الحين.»
  - iOS photos permission (`app.json`): «نحتاج نوصل لصورك عشان تغيّر صورتك أو ترفق صور مع تسليمك.»

### M6 notifications (approved in review of PR #7)
- **Grouping:** «اليوم», «هالأسبوع» (up to 6 days back), then «أقدم» for anything older.
- **Time on a row:** relative («قبل ساعة», «أمس», «قبل 4 أيام»), except **today's deadline reminder, which shows its clock time** («9:00 ص») as in the artboard.
- **Tapping a row** marks it read (not while offline) and opens its screen. Back returns to 17.
- **«تحديد الكل كمقروء»** only shows while something is unread and you're online.
- **The bell** on Tasks gets the glow dot while anything loaded is unread, and its label says «الإشعارات، غير مقروء».
- **Settings toggles** save immediately (optimistic, rolled back on error) and are disabled offline. The section only shows once the settings have loaded.
- **Push:**
  - Shown as a banner even while the app is open.
  - Asked for on screen 05. If notifications are blocked in the OS (or never allowed), Settings shows «الإشعارات مقفلة من إعدادات الجوال» with «افتح الإعدادات» and the toggles stay disabled (built in M7).
  - Registered again on each start if the token changed.
  - Unregistered on logout, before the session is revoked.
- **Copy (approved):** «أقدم»; empty state «ما فيه إشعارات الحين» / «أول ما يصير شي يخصّك، بتلقاه هنا.».
- `Toggle` now sets `aria-checked`, so web screen readers (and smoke) can see its state.

### M7 release readiness (approved in review of PR #8)
- **Blocked notifications (27):**
  - «الإشعارات مقفلة من إعدادات الجوال» row with «افتح الإعدادات». Toggles are disabled until permission is granted.
  - If the OS can still ask (the member chose «لاحقًا» on 05), the row asks first; otherwise it opens the phone's settings.
  - The permission is re-checked when the app returns to the foreground, and registers for push once granted.
  - Web screenshots: `EXPO_PUBLIC_MOCK_SCENARIO=push-blocked`.
- **Accessibility:**
  - Audit: every control on 16 screens already had a label. It's now a smoke step, so a new unlabelled icon button fails CI.
  - Text scales with the phone setting up to **1.3×** (approved) (`MAX_FONT_SCALE`, overridable per `Txt`); fixed-height controls stay intact.
  - Checked on web with `EXPO_PUBLIC_FONT_SCALE=1.3`: Tasks, task detail, Leaderboard, Community and the tab bar hold up. Long names truncate on the podium as before.
- **Sentry:**
  - `src/lib/sentry.ts`; on only with a DSN, the real API and native.
  - Sends no user, request body, headers or query strings, and no console breadcrumbs below warning.
  - Crashes only (`tracesSampleRate: 0`) to stay in the free tier.
- **EAS:**
  - `preview` runs on the **mocks with writes and notifications on** until a staging URL exists (approved). `production` points at `https://ftcksu.com/api/mobile/v1` with Phase 2 flags off.
  - Channels: development / preview / production. `runtimeVersion` follows `version`. Android production builds are AAB, submitted to the internal track as a draft.
- **iOS:** `bundleIdentifier: com.ftcksu.app` (same caveat as Android) and `ITSAppUsesNonExemptEncryption: false`.
- **New dependencies:** `@sentry/react-native`, `expo-updates`.
- **`docs/RELEASE.md`:**
  - builds/channels/versions, one-time setup, release checklist
  - Arabic store text (draft)
  - screenshot list
  - Arabic privacy policy draft, plus Play Data safety and App Store privacy answers
  - real-API switch checklist per endpoint

### Layout
- `notifications-permission.tsx` lives at the `app/` root, on the signed-in side of the gate.
- Logout is a component sheet (`src/features/auth/LogoutSheet.tsx`).
- `CLAUDE.md` is updated to match.

### Release
- **Android package:** `com.ftcksu.app` for now. ⚠️ Confirm it with the club before the first store release (also noted in `docs/DEVICE.md`).
- **App icon, adaptive icon and notification icon** come from `assets/ftc-mark-white.svg` on `#0C0A18`; the splash is `ftc-logo-white.svg`.

### Workflow (also in CLAUDE.md)
- One branch per milestone, then a PR into `main`; the owner merges. **Check with `gh pr view N --json state` that a PR is really merged before branching from `main`.**
- Before calling a screen done, compare it on web with `npm run shot -- compare <route> <Artboard>` and extend `npm run smoke` for new flows.
- Every PR lists: design mismatches, API proposals, copy needing sign-off, and choices not in the design.

---

## 3. API proposals (for the portal team)

All of these are in `docs/API.md` and already returned by the mocks. The owner is passing them to the portal team.
- **M3:**
  - `TaskSummary` gains `location`, `timeFrom`, `timeTo`, `creator` (+ `gender`), `submittedAt` and `people` (id + gender).
  - `Task` gains `createdAt` and `myJoinedAt`.
- **M4:**
  - `MemberCard.roleKind`
  - `Committee.title` and `Committee.mixed`
  - typed `Me.recentActivity` (`Activity`)
  - `achievementsUnlocked` / `achievementsTotal` on `GET /members/{id}`
  - `GET /members?q=` is used for search.
- **M5:**
  - `keepFiles[]` on submit (keep already-uploaded files when editing)
  - event tasks: `canSubmit: false` until the event is over
  - `POST /me` + `_method=PATCH` for the multipart profile update, returning `Me`
- **M6:**
  - `DELETE /devices/{expoPushToken}` on logout (and drop push tokens when the Sanctum token is revoked)
  - push `data`: `{notificationId, type, taskId?}`
  - `Notification.league?` for the league item's colour
- **M8 (new, after the portal's API as built):**
  - **A marker on the ban 403**, e.g. `{message, code: 'banned'}`. The app tells a ban from other 403s by the refusal's text today («هذا الحساب موقوف…»), which breaks if the wording changes.
  - **`PersonRef.committee`**, so the creator line can say «قائد التقنية». Without it the app shows the generic «قائد اللجنة» (a shared task's first committee needn't be the creator's).

The portal's answers to M3–M6 are in `docs/API.md` ("Changes the mobile app must make"); M8 applied them all.

Switching to the real API means setting `EXPO_PUBLIC_API_BASE_URL` for `preview` (staging) and working through `docs/RELEASE.md` §8.

---

## 4. Open items

- [ ] **Device check on Android**, by the owner (`docs/DEVICE.md`, including «Push notifications»). Nothing reported yet.
- [ ] **App ids** (owner, with the club): confirm `com.ftcksu.app` for both the Android package and the iOS bundle id before the first release. They can't change afterwards.
- [x] ~~Portal API, Phase 1~~: built (2026-12). M8 aligns the app with it.
- [ ] **Portal API, Phase 2** (writes, notifications): not built yet. Keep `flags.writes` / `flags.notifications` off in production until it is.
- [ ] **Staging URL** for `preview` builds, then RELEASE.md §8 endpoint by endpoint.
- [ ] **M8 review:** the choices and copy in §5.
- [ ] **Push setup:** `eas init` (projectId) and Firebase/FCM credentials, per `docs/DEVICE.md` → «Push notifications». Without them the app can't get a push token.
- [ ] **Store text and privacy policy** (owner, with the club): finish the Arabic store text (RELEASE.md §4) and the privacy policy draft (§6). **The policy must be reviewed by the club or the university against Saudi Arabia's Personal Data Protection Law (PDPL) before publishing.**
- [ ] **Club accounts and URLs:** Google Play and Apple developer accounts, Sentry project (DSN), a staging API URL for `preview`, the privacy policy URL, the club contact email, and an App Review demo account (RELEASE.md §2, §4).

**Possible later features** (not planned, don't build without asking):
- Offline submission queue: save a submission made offline and send it when the connection returns. Would need new screen-19 copy.

---

## 5. M8 in review

**M8 (branch `m8-api-alignment`, PR #10)** applies every item of the portal's "Changes the mobile app must make" (docs/API.md). The choices below are **waiting for the owner's review**. Move them into §2 once approved.

**Design changes forced by the portal (its rules win):**
- **Leaderboard (24):** no hours on the podium or ranks 4–10; each person's committee shows where the hours were. Fewer than 3 ranked → rows only. «ترتيبك هالشهر» shows my position and my own month hours, without «… وتدخل العشرة» (that needed the 10th place's hours). Not shown when I'm not ranked (heads, deputies, advisors, admins).
- **Member profile (23):** no bio or «آخر إنجازاته / 7 من 9» section; no photo for others.
- **Community (20/22):** 15 committees and teams flat, by label; no team chips or «طالبات وطلاب» badge; the committee page has no description.
- **09:** no «التسليم بعد الفعالية» or «الفعالية» step; the CTA follows `canSubmit`.
- **Login (02):** the portal's own messages («البريد الإلكتروني أو كلمة المرور غير صحيحة.», pending, banned) instead of the artboard's sentence.

**My choices (not in the design):**
- **Roles:** the API sends the raw role; the app words it with a port of the portal's `roles.js` (`src/i18n/roles.ts`): «قائدة التصميم», «نائب التسويق», «رئيسة النادي», «عضو». The creator line uses the generic «قائد اللجنة» (see the M8 API proposal). **Advisors** («مستشار») get teal with a star.
- **The 7 new committees' looks:** the colour of the committee they used to sit under (media's teams orange, HR's green, التصميم and «الفعاليات (بنات)» pink), icons Palette, TrendingUp, PenLine, Camera, UserCheck, Building2, PartyPopper.
- **«مهامي»** shows only tasks still in progress: not cancelled, completed or approved (`mine` has them all).
- **Ongoing tasks:** a «مهمة مستمرة» chip where the hours were; no stepper, hours or deadline.
- **Cancelled tasks** (reachable from a notification or a link): «انلغت هالمهمة، وما تحتاج تسوي فيها شي.», no deadline chip, stepper or actions.
- **Deleted creator:** the reviewer is «القائد» («وصل تسليمك للقائد», «ملاحظة القائد»); no creator line.
- **Private hours / no deadline:** those tiles, chips and lines are simply left out.
- **`gender: null`:** a neutral (accent) avatar ring; copy uses the generic masculine form, as the portal does.
- **Activity (25):** «اعتُمدت مهمة …» / «انضممت لمهمة …» (the artboard's wording), also for assigned tasks.
- **Tasks subtitle:** «مهام لجنة التقنية» (the portal's label) instead of «مهام اللجنة التقنية».
- **Submit (11):** the portal's limits; «· حتى 5 م.ب» instead of the design's «10 م.ب»; note optional; send is enabled once anything is filled in (the content, on a content task). iOS photos are picked as JPEG.
- **Edit profile (28):** bio counter /280; the photo is saved as a ≤1024 px JPEG.
- **Banned while signed in:** signed out, and the portal's refusal shows on the login screen.
- **deviceName:** «Pixel 8 · 3f9a2c» (a random id per install), since the portal keeps one token per device name.
- **Task attachments** (`Task.attachments`) aren't shown: no artboard has them. Should 07 get a section?
- **New dependencies:** `expo-file-system`, `expo-sharing`, `expo-image-manipulator`.
- **Copy not in the design, needs sign-off:** «القائد» (fallback reviewer), «انلغت هالمهمة، وما تحتاج تسوي فيها شي.», «مهمة مستمرة», «المحتوى», «خمسة مرفقات بالكثير.», «المرفقات تكون PDF أو صورة PNG أو JPG.», «المرفقات أكبر من 5 ميقا، اختر ملفات أصغر.», «الصورة صغيرة، اختر صورة أكبر.»

**Next:** the device check (`docs/DEVICE.md`), then the staging URL and RELEASE.md §8, and Phase 2 once the portal builds it.

## 6. Gotchas (learned the hard way)

- **Committee URLs carry Arabic:** `/community/committee/[id]` takes the name, and the address bar shows it percent-encoded. Push with `router.push({ pathname, params })` (the router encodes it) and compare decoded paths in smoke.
- **Screens stay mounted under the one you opened** (search under a member, 17 under a task): a `getByText(...).first()` can match the hidden one. Use exact text or `locator('visible=true')`.
- **Backslashes in `node -` heredocs:** template literals eat them (`\.` → `.`), silently breaking regexes. Write regex edits with the Edit tool.

- **Screen 17 lives in the root stack:** opening a task from it keeps 17 mounted underneath, so there are two «رجوع» buttons in the DOM. In smoke, click the visible one (`visibleBack()`).

- **Typed routes** only regenerate when the dev server runs. After adding a route: `CI=1 timeout 90 npx expo start --port 8095`, then `npm run typecheck`. CI doesn't have `.expo/types`, so it's unaffected.
- **Git Bash path rewriting:** it rewrites `/dev/kit`-style arguments, so pass routes to `shot.mjs` without the leading slash.
- **Shell escaping:** inline `node -e` with regex backslashes or Arabic text gets mangled by the shell. Use the Edit tool or a script file instead. `python` is a Windows Store stub that hangs, so don't call it.
- **Line endings:** `.gitattributes` forces LF. Files edited before that may still show CRLF warnings, which is harmless.
- **Web is only for screenshots:**
  - `useScreenInsets()` fakes the iPhone's 47/34 insets so web matches the artboards.
  - RTL on web needs the root `dir="rtl"` prop.
  - Inputs need `outlineStyle: 'none'` on web.
  - NetInfo on web only reacts to window `online`/`offline` through our listener in `src/lib/network.ts`.
- **Design artboards:** `design/artboards/` is git-ignored. If it's missing, re-read `project/*.dc.html` from the design artifact (URL in CLAUDE.md) and copy the files in. The blob → asset map is in `scripts/shot.mjs`.
- **Box-shadow vs layout:** artboards draw rings, halos and focus rings as CSS box-shadows, which take no layout space. Use negative margins (`Avatar` ring and halo) or negative absolute insets (`TextField` focus ring) so sizes match.
- **gorhom sheets read `paddingBottom` from a plain style object.** Pass `BottomSheetView` `style` and `BottomSheetScrollView` `contentContainerStyle` as one object (no arrays, no `false` entries), and never pass `snapPoints={undefined}`. Otherwise the 34pt bottom padding disappears.
- **`BottomSheetTextInput` crashes on web** (`currentlyFocusedInput`). `TextField inSheet` uses it on native only.
- **`npm run shot`** runs `--fill` before `--click`, so it can't type into a sheet; smoke covers that. `--click` can be repeated (applied in order).
- **Smoke tests:** `scripts/smoke.mjs`, 40 steps, built with `EXPO_PUBLIC_FLAG_WRITES=1` and `EXPO_PUBLIC_FLAG_NOTIFICATIONS=1` (so first login goes through screen 05). Write steps after the first navigate inside the app: a reload resets the mock's write state. The hours-privacy regex is `/\d+\s*ساع|\+\d/`, so achievement names like «خمسون ساعة» are allowed.
