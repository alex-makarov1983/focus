# Focus

A mobile-first personal workspace that runs in Safari on iPhone and installs to the Home Screen as an app (PWA). Tasks, projects, notes, calendar, kanban, Safe Storage, income and expenses, and major purchases in one place.

Plain HTML, CSS and JavaScript with no frameworks and no build step, so there is nothing to compile and nothing that can fail to load from a third-party server.

## What's inside

Full description in Russian: [docs/FEATURES.md](docs/FEATURES.md).

Main screens: Home, All tasks, Inbox, Today, Most important & Urgent, Upcoming, Anytime, Someday, your own lists, Follow-up, Delegated, Paused, Archive, Logbook, Calendar, Kanban, Areas, Projects, Notes, Safe Storage, Money, Major Purchases, Habits, Journal, Whole life, Friends, Travel, Bookmarks, Watch · Read · Listen, AI assistant, Settings, and Lists, tags & layout.

- **Navigation.** Hamburger menu on the left of every screen. Sections are grouped (Tasks, Views, Areas & projects, Life, Knowledge, Vault, Money, App); tap a group name to fold it, and the menu remembers. Areas show their projects underneath with a progress ring. Back returns to the previous screen; the iOS swipe-back gesture works too. Bottom bar has Home, Today, **+**, Calendar and Inbox (with a count).
- **Add where you are.** Every task list ends with a one-line field: type a title and press Return. The task lands in the section you're on (Today gets today's date, Most important gets Urgent, Follow-up and Paused set the status, a project or area files it there, Deadlines asks for the date), and the line stays open for the next one. Undo is in the message that appears. The ⋯ button opens the full form, already set to that section.
- **+ button** adds to the screen you're on: a one-line task (or a note, from Notes), with Task, Assistant, Note, Safe, Income, Expense, Balance and Bookmark below it. On Money, Safe, Bookmarks, Watch · Read · Listen, Habits, Friends, Travel, Major Purchases and Journal it opens that section's own form.
- **Tasks.** From Home and Inbox, new tasks go to **Inbox** (or the list you choose in settings). Priorities are Urgent, High, Medium and Low. Each task has a list, date and time, status, tags, area, project, repeat, notes, subtasks and an optional **Hard deadline**. Completing a repeating task creates the next one. Every completion can be undone.
- **v1.19.** Trash for 30 days (every kind of deleted item; restore, delete forever, empty); daily backups — in the cloud by a server trigger (the state before each day's first change, 30 days, also covers the Claude connector) and on the device (7 daily copies plus one before import, restore and erase); Backups screen with restore and Undo; the code is split into `src/` and built into app.js (`npm run build`).
- **v1.20.** A new left menu (everyday sections first, then collapsible Projects by type, Areas, Knowledge, Money, Life, App settings, More); ASAP merged with Most important and Backlog with Someday; the Safe syncs with the account like the rest (its key is kept in the account, `focus_vault_keys`, owner only; records merge one by one; can be turned off); Home: weather & traffic, currencies, converter & calculator as separate modules, no index links; notes linked to tasks both ways; Export, Import and Erase all data moved to Settings.
- **v1.20.1.** iPad and Mac: one centered column on Home and every screen (Kanban and Calendar stay full width); evenly filled card rows, roomier type and spacing.
- **v1.21.** Task form: details under the description, links one at a time, AI research link with Ask Claude / Ask ChatGPT, a task in several lists, Done / Move to backlog / Archive / Delete / Duplicate, repeat every two weeks or every N days; priorities Now, ASAP, High, Medium, Low; statuses Not started … Archived; swipe left for a full action sheet, right to Someday / Backlog; place tags set the location; new Inbox tasks on top; Upcoming menu group with Next month, This year, Next year and list counts; Home Edit mode, grouped shortcuts, scrolling clocks and stats with last week, last month and quarters, time left to quarter, birthday, 50 and 100; important days in the calendar.
- **v1.21.1.** Simple mode menu in a fixed order (Home, Inbox, ASAP, Купить, Ideas, Wishlist, All tasks, Deadlines, Repeating, Projects, Notes, Safe, Copy-paste, Settings); Settings links to every settings page.
- **v1.21.2.** Currencies on Home in one row that scrolls sideways.
- **v1.22.** Compact task card (names inside fields, details grouped, Claude / ChatGPT / Gemini / Grok, buttons one under another with Save); Whole life by weeks, months or days; Lists on Home in one row; Focus in the menu opens Home; Home edit frames no longer overlap.
- **v1.18.** Life balance: wheel of life, importance/progress/joy per life area, needs pyramid, snapshots and trend, quarter focus (3 stars), goals/projects/habits/wishlist per area, principles, and a coach (the AI assistant) that sees all of it plus recent notes; a Russian interface (Settings → Display → Language).
- **v1.17.** Swipe a task right to complete it, left for When / Move (right-click on a computer); every one-line add understands trailing dates, times, ! , #project and @person and shows what it understood, with Today / Tomorrow / Weekend / Next week / ASAP / Now chips; Past due moves to Today, Tomorrow or Next week in one tap.
- **v1.16.** Home leads with Now (first task of the Now list), a one-line Add task, Past due (5 + Show all), Today (5 + Show all) and ASAP (5 + Show all); Notes before Time left; Free text at the bottom of Home (Copy, → Note, → Tasks, Clear); no suggestion bubbles under the assistant line; show/hide Home sections; a short everyday menu with the rest under All sections (Full menu in Settings); Simple mode; metric ⇄ imperial units in the converter.
- **v1.15.** Long press anywhere on an entry to drag it (lists, Home sections, Kanban in every direction, calendar); menu Edit mode to reorder groups and entries; every Home section title opens its page; a Stats page and Home block (tasks closed today, week, month, year, streak, 14-day chart); the open-task count on Home, All tasks and the menu; Regular routines renamed Repeating tasks; bold, italic, strikethrough, headings, bulleted and numbered lists and tables in notes, task descriptions and Safe notes, with a formatted view; Duplicate for tasks and notes; a compact layout (on by default, Settings → Display); full-width desktop with Home in columns.
- **v1.14.** Tomorrow / This week / This month lists after Today; new tasks go to Inbox (at the bottom, or the end of a section line); an Ideas list; life areas in the menu with their own pages; every section as a Home shortcut; one bar for search and the assistant; date and time in Today; EUR→RUB and a currency converter; Kanban by status, priority, list, type, area, project, location or delegate; calendar drag to another day or hour, and + Task on every day; a trip's name in the top bar.
- **Places visited map (v1.13).** Countries show on a world map (tap to mark, with Undo) and as completion per region — Europe, Asia, North & Central America, South America, Africa, Oceania — each opening into its own checklist. The map data (Natural Earth via world-atlas, 110m) lives in data/world.json and loads only on that screen.
- **Types and life areas (v1.13).** Tasks and notes are Personal or Business and belong to a life area: Health & Wellness, Peace of mind & Meaning, Love & Family, Business & Income, Wealth & Assets, Household & Comfort, Friends & Community, Relatives, Freedom & Joy, Learning & Self-improvement, Self-realization, Creation & Recognition, Betterment & Legacy. Each area has a short description; all of them can be edited.
- **Home sections (v1.12).** Every Home section folds with ▾ and moves with ⋮⋮; folds and order are remembered, Reset Home restores the default. Today on Home shows the first 5 tasks of Today; Most important shows the next 10 urgent tasks that are not among those 5.
- **Task fields (v1.11).** Title, description (a large field), date and time, priority, status, list (Inbox, Today, Anytime, Someday, Backlog and your own), type (Personal or Business), life area, project, tags, location (Online, USA, Russia, Bali), repeat, subtasks, delegated to (AI, personal, business assistant), photos, links and a link to the AI chat about the task. Every option list — priorities, statuses, lists, types, life areas, tags, locations, delegated to — can be added to, renamed, reordered and deleted in Lists, tags & layout. The full feature description (Russian) is in Settings → What Focus can do.
- **Lists (v1.10).** Inbox, Today, Most important & Urgent, Anytime and Someday, plus lists you create (Errands, Calls, a client…). Your lists can be renamed, sorted and deleted (their tasks move to Inbox); built-in ones can be renamed, sorted and hidden. Today and Most important are smart lists: Today shows tasks dated today or earlier, Most important shows Urgent tasks. Every list has its own page, a menu entry with a count and a Home tile.
- **All tasks (v1.10).** Every list on one page. Drag ⋮⋮ to move a task from one list to another, also into an empty list. Dropping into Today sets today's date, into Most important sets Urgent, into Anytime clears today's date and Urgent. Undo is in the message.
- **Statuses and tags (v1.10, v1.11).** Statuses: Not started, In progress, Follow-up, Paused, Done, Archive, plus your own, each with a colour. Not started and Done can be renamed but not deleted; deleting another status returns its tasks to Not started. Archive takes a task out of every list and keeps it under Archive. Tags start as Moscow, Bali and USA; add your own, pick them in the task form, each has its own page.
- **More sections (v1.10).** Places visited (200 countries, 63 US national parks, 50 top destinations), Message inboxes (where to check messages, ticked off each day), Copy-paste data (text to copy in one tap; not encrypted), Shopping lists (Shopping, Groceries, Travel packing and your own), My social media, Feature requests (with “copy the list for Claude”). Home adds EUR and AUD rates, S&P 500 and Dow Jones links, a calculator and Readme mindset. Watch · Read · Listen takes just a title or a link. Pull down to refresh.
- **Lists, tags & layout (v1.10).** Settings → Lists, statuses, tags, Home tiles and menu: create, rename, recolour, reorder and delete lists, statuses and tags; choose and order the Home tiles; hide menu entries you don't use; pick the start page and the list new tasks go to; show or hide empty lists on All tasks, statuses and tags on task rows.
- **Deadlines.** Tasks with a hard due date, grouped into Overdue, Next 7 days and Later, each showing how many days are left. The menu shows when the next one is due; Home lists this week's.
- **Home.** Clocks (LA, New York, Moscow, Bali), weather, sunrise/sunset and a traffic map for where you are, exchange rates, Today's focus (the first three tasks in Today), Most important, a tile with the count for each list (Inbox, Today, Most important, Anytime, Someday, your lists, Follow-up, Delegated, Paused, Done, All; configurable), time left in the day/week/month/year/80 years, Safe, Money (hidden until you tap Show), shortcuts, then My priorities, Habits today and How was today.
- **Assistant.** Tap ✦ and type or dictate several items at once. Pick a type with one tap (Auto, Task, Note, Expense, Income, Link, Habit, Watch/Read) or let it guess. It understands dates (tomorrow, in 3 days, next week, Friday, 25.12), times, “every week”, “someday”, “waiting”, “deadline”, “!” for urgent, #project and @assistant, and amounts like “taxi 1200 руб”. Tasks go to the screen you opened it from. Undo is in the message after Apply.
- **Edits save themselves.** Closing a form with ✕, a swipe or a tap outside saves what you changed. A form with a required field left empty just closes.
- **Location.** Weather, sunrise and the traffic map follow the phone's time zone when the saved position is clearly from somewhere else (for example Moscow while you're on Bali time). Tap the weather tile to refresh your exact position.
- **Search.** The search field at the top of Home (and the 🔍 in the top bar on every screen) finds tasks, projects, notes, links, Watch · Read · Listen, habits, friends, trips, purchases, accounts, money records, the journal and, when unlocked, Safe titles.
- **Regular routines.** Every repeating task in one place, grouped by how often it repeats, with a one-line add and a frequency picker.
- **AI assistant.** A chat that knows your life priorities, tasks, projects, deadlines, habits, journal and money totals (never the Safe). It plans your day, asks you questions, creates and updates tasks and notes, and researches on the web with links. Uses your own Anthropic API key, stored only on the device. “Research this task with AI” is in every task.
- **Journal.** Rate each day with one of five faces and add a note. Today's rating is also at the bottom of Home.
- **Drag and drop.** Hold the ⋮⋮ handle to reorder anything: tasks in every list, Today's focus, projects, areas, notes (in “My order”), bookmarks, Watch · Read · Listen, habits, friends, trips, trip checklists, major purchases, Safe records, accounts (Money → Reorder), subtasks, My priorities and Home shortcuts (tap Edit). On Kanban, drag cards between columns; hold at the screen edge to shift the board one column. Lists sorted by date (Upcoming, Deadlines, Calendar, Logbook, money history, Journal) stay in date order.
- **Forms.** The main button (Save, Add, Apply) sits at the top of every form, next to ✕, so the keyboard never hides it. The one-line add field sits at the top of each task list.
- **Areas.** Exactly two: Personal and Business. Every project belongs to one of them.
- **Calendar.** Month, Week and Day views.
- **Notes.** Autosaved, searchable, pinnable, linkable to an area or project. "Lines → tasks" turns each line into an Inbox task.
- **Income & Expenses.** Add Income and Add Expense buttons. Each record has Planned or Actual, date, amount, currency, category and note. Totals, balance and category bars recalculate from records, per currency, by month or year. Currencies are never mixed.
- **Major Purchases.** Budget, saved amount, currency, priority, status and target date, with totals per currency.
- **Safe Storage.** Link, login, password and note records (plus contacts, cards, documents), encrypted on the device with AES-GCM using a key derived from your Safe password (PBKDF2-SHA256, 310,000 iterations). Auto-locks after 5 minutes. **This has not had a security audit.** Keep real passwords and card numbers in a dedicated password manager until it has.
- **iPad and desktop.** On screens 900 px and wider (iPad in landscape, a laptop or desktop browser) the menu stays open as a sidebar with **New** and **Search** at the top, the bottom bar is hidden, and forms open as dialogs in the middle of the screen. Keyboard: **N** adds, **/** searches, **Esc** closes. iPad in portrait and phones keep the phone layout.
- **Safe in the cloud.** The 4-digit PIN and Face ID only unlock the Safe on the device. The Safe goes to the cloud only after you set a **Safe password** (at least 10 characters; Settings → Safe Storage), and the cloud copy can only be opened with that password. On a new device you enter it once, then choose a PIN for that device.
- **Security.** Strict Content Security Policy (no inline scripts), links that could run code (javascript:, data:) are blocked, the app refuses to run inside another site's frame, no referrer is sent, and the AI assistant treats web pages as data, not instructions.
- **Offline.** After the first visit the app opens without a connection.
- **Data** stays in the browser on your device (localStorage). Export and Import are at the bottom of the menu. There is no server and no account yet.

## Publish on GitHub Pages

1. Create a new **public** repository on github.com, for example `focus`. Don't add a README.
2. Upload this folder. From a terminal inside the folder:

   ```bash
   git init
   git add .
   git commit -m "Focus PWA"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/focus.git
   git push -u origin main
   ```

   (Or use GitHub Desktop: *Add existing repository* → *Publish*. The hidden `.github` folder must be included; it holds the deploy workflow.)
3. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Open the **Actions** tab. The workflow runs the browser tests (iPhone WebKit and Chromium), publishes the site, then runs the tests again against the live https address. When it is green, the address is shown on the deploy step, typically `https://YOUR-USERNAME.github.io/focus/`.

Every later `git push` to `main` re-tests and re-deploys. If tests fail, nothing is published.

## Install on iPhone

Open the https address in **Safari** → Share → **Add to Home Screen**. Focus then opens full screen like a native app.

Don't test by opening `index.html` from Files, Mail or a chat attachment: those previews don't run JavaScript, which is why earlier prototypes looked empty and buttons did nothing.

## Run and test locally

```bash
npm install
npx playwright install chromium webkit
npm start            # http://localhost:4173
npm test             # all browser tests
```

Tests live in `tests/focus.spec.js`. They cover every screen, navigation, Back, every button being wired, task capture to Inbox, persistence after reload, Today/Logbook, repeats, notes, finance math, calendar views, touch drag-and-drop (list and Kanban), areas and projects, Safe Storage encryption and locking, purchases, and offline start.

## Privacy

The repository and the public site contain **demo data only**. Your own data never leaves your device unless you export it. Don't commit exported backups or real credentials to this repository.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | App shell |
| `styles.css` | Styles, light and dark mode |
| `app.js` | All app logic |
| `sw.js` | Service worker (offline) |
| `manifest.webmanifest`, `icons/` | Home Screen install |
| `tests/`, `playwright.config.js` | Automated browser tests |
| `.github/workflows/deploy.yml` | Test → deploy → live check |
| `docs/QA.md` | Test report and iPhone checklist |

## Cloud sync (Supabase)

Focus syncs to a private Supabase project when you sign in under **Settings → Cloud** (or ☰ → Cloud & account).

1. In Supabase open **SQL Editor → New query**, paste `supabase/schema.sql`, press **Run**.
2. **Authentication → URL Configuration:** set Site URL to the app address.
3. Create your account in the app, then turn off new sign-ups in **Authentication → Sign In / Providers** so nobody else can register.

Each user sees only their own row and photo folder (row-level security). Safe Storage is uploaded only as ciphertext. Edits from two devices are merged per item; the device that changed an item wins for that item.

## Shared lists (v1.23)

A shared list (for example a family to-do list) is seen and changed by several Focus accounts. Lists, members and items live in their own tables (`shared_lists`, `shared_list_members`, `shared_items`, see `supabase/migrations/20261218_focus_shared_lists.sql`) with row-level security: the owner and anyone signed in with a member's email can read the list and add, tick, edit and delete its items. Items are soft-deleted and stamped with who added and last changed them.
The owner invites people by email through the `focus-share` edge function (`supabase/functions/focus-share`): it checks that the caller owns the list, adds the member and, for an email with no account yet, sends a Supabase invitation that opens Focus signed in. Sign-ups stay closed to everyone else.
Changes made offline wait in a queue (`focus.shared.v1` in localStorage) and are sent when the connection returns.

## Claude connector (voice and chat)

Claude can read and edit Focus through an MCP server deployed as a Supabase edge function (`supabase/functions/focus-mcp`, workflow `mcp.yml`). Setup and the list of tools: [docs/CLAUDE-CONNECTOR.md](docs/CLAUDE-CONNECTOR.md).

## Sign-in options and app lock (v1.5)

- **Email code.** Cloud & account → Email code: Focus asks Supabase to email a one-time code (`/auth/v1/otp` with `create_user: false`, so it never creates accounts) and verifies it with `/auth/v1/verify`. For the email to contain the code, the Supabase **Magic Link** and **Confirm signup** templates must include `{{ .Token }}`.
- **Email links** (magic link, confirmation, password recovery) that open Focus are read from the URL hash and turned into a session; expired links show a hint to use a code.
- **Change password** in Cloud & account (`PUT /auth/v1/user`).
- **App lock** (per device, stored in `focus.applock.v1`): a 6-digit PIN (PBKDF2-SHA-256, 310k iterations, 5 tries then growing waits) and optional Face ID (platform WebAuthn with user verification). Locks on launch and after leaving the app for the chosen time. A forgotten PIN is reset with an email code to the account the lock belongs to. The lock covers the screen; it doesn't encrypt the data stored in the browser (Safe Storage is encrypted separately).
