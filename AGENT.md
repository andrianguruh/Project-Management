# AGENT.md — Project Management Dashboard (Kode Kilat Digital)

> Handover & architecture reference for AI agents and developers. Read this file first before modifying the codebase so you don't need to re-scan everything from scratch.

---

## 1. Identity & Local Runtime

- **Product Name:** `Project Management Dashboard`
- **Workspace Name:** `Kode Kilat Digital` (`@kodekilat.digital`)
- **Stack:** React 19, TypeScript 5.7+ (`strict: true`), Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), `lucide-react`, `@fontsource-variable/chivo`
- **No backend required:** Local-first SPA. Domain state persists in `localStorage`; uploaded document binaries persist in `IndexedDB`.
- **Portable Node.js:** `.local-node/bin/node` (`v22.14.0`, gitignored) is installed locally inside the project folder because global `node` may not be in `PATH`.
- **Commands:**
  - Start dev server: `./run-local.sh` (runs at `http://localhost:5173`)
  - Typecheck: `PATH="$PWD/.local-node/bin:/usr/bin:/bin" "$PWD/.local-node/bin/npm" run typecheck`
  - Build: `PATH="$PWD/.local-node/bin:/usr/bin:/bin" "$PWD/.local-node/bin/npm" run build`

---

## 2. Directory & File Map

```text
src/
├── main.tsx                        # React 19 root entry
├── App.tsx                         # Auth gate + App Shell + route switcher + global overlays
├── index.css                       # Tailwind v4, Light/Dark CSS tokens, 10 project colors, 5 heatmap steps, animations
├── lib/
│   ├── types.ts                    # All domain & UI TypeScript interfaces
│   ├── status.ts                   # 5-stage TaskStatus metadata, labels, icons, colors, isActiveStatus()
│   ├── dates.ts                    # Pure YYYY-MM-DD local calendar math (no timezone drift)
│   ├── capacity.ts                 # Daily/weekly workload engine, multi-member effort split, overbooking, project stats, weekly matrices
│   ├── docs.ts                     # 14 document types (3 groups), allowed formats (Excel/Word/PPT/PDF/Image), preview helpers
│   ├── docs-db.ts                  # IndexedDB wrapper (DB: pmd_docs_v1, store: files) for binary document blobs
│   ├── seed.ts                     # Seed data (CURRENT_SEED_VERSION = 'kkd-real-v2'): 12 members, 4 real projects, realistic tasks
│   └── store.tsx                   # Central React Context store, persistence, auto-migration, undo stack, all CRUD actions
├── components/
│   ├── shared.tsx                  # BrandLogo, Avatar, AvatarStack, ProjectDot, ClientBadge, PriorityBadge, SegmentedProgressBar, ModalDialog (<dialog>)
│   ├── rail.tsx                    # Resizable & collapsible floating left sidebar (216–460px, collapsed 76px), Projects + Docs submenu, Next to ship ring, user switcher
│   ├── topbar.tsx                  # Search/Command trigger (Ctrl+K), notification bell popover, theme toggle, "+ New task" CTA
│   ├── command-palette.tsx         # Keyboard command palette (Ctrl+K / Cmd+K)
│   ├── toast.tsx                   # Floating Undo Toast (5.2s auto-dismiss, pauses on hover)
│   ├── signin.tsx                  # Demo sign-in view + live preview cards
│   ├── gantt-timeline.tsx          # Pointer-drag move & edge-resize Gantt bars with live tooltip & multi-member avatars
│   ├── timeline-workload.tsx       # MemberWeeklyLoadMatrix (per-member h/wk table + drill-down) & WeeklyFocusBreakdownSection (By project / By member)
│   ├── task-panel.tsx              # Right slide-over drawer: 5 statuses, owner + co-assignees picker, priority, effort, brief, checklist, comments
│   ├── task-modal.tsx              # Create/Edit Task modal: owner + multi-member selector, Split vs Each effort toggle, custom DatePicker, live capacity banner
│   ├── date-picker.tsx             # 6-week continuous calendar range popover
│   ├── project-modal.tsx           # Create/Edit/Delete Project modal: 10 accent colors, lead selector, team member multi-select
│   └── team-modal.tsx              # Full CRUD team members modal: inline edit (name, role, email, hours/day, 10 avatar colors), add, delete
└── pages/
    ├── timeline.tsx                # Home: greeting, 3 KPI cards, 2w/6w + From/To date filter, Gantt + Member h/wk matrix, This Week breakdown
    ├── projects.tsx                # 2-col portfolio grid: health filter (All/On track/Late), progress, mini timeline, edit & add task buttons
    ├── project.tsx                 # Single project detail: KPI cards, Plan Gantt, Docs shortcut, Tasks list, People card with inline add/remove roster
    ├── docs.tsx                    # Project Docs checklist (14 types in 3 groups), checkmark status, upload/replace/preview/download/delete
    ├── tasks.tsx                   # Dual view: List (grouped, sortable, sparkline, From/To filter) & 5-col Kanban Board (drag & drop + quick transitions)
    ├── team.tsx                    # 10-workday load heatmap + inline day drill-down + 3-col member cards with edit button
    └── settings.tsx                # Workspace name/default hours, theme (Light/Dark/System), alerts, active profile switcher, JSON export/import/reset
```

---

## 3. Core Features Implemented

1. **5-Stage Task Workflow (`src/lib/status.ts`):**
   - Statuses: `todo` (**To do's**) → `in_progress` (**In progress**) → `approval` (**Approval**) → `revision` (**Revision**) → `done` (**Done**).
   - Kanban board in `Tasks` has 5 horizontally scrollable columns with drag-and-drop and contextual quick buttons (`Start`, `Submit`, `Revise`, `Approve`, `Resubmit`, `Reopen`).
   - Tasks in `in_progress`, `approval`, and `revision` count as active workload until marked `done`.
2. **Multi-Member Task Assignment:**
   - Every task has a primary `ownerId` plus optional `assigneeIds[]` (collaborators).
   - Toggle `splitEffort` in `TaskModal`: **`Split <N>h`** (divides `hoursPerWeek` evenly across all assigned people) or **`<N>h each`** (books full hours per person).
   - Capacity calculations, `Team` heatmap, `Timeline` weekly load matrix, and `Project Detail` hours all account for every participant.
   - Assigning someone to a task automatically ensures they are in the parent project's `memberIds`.
3. **10 Dual-Theme Accent Colors:**
   - `ProjectColor`: `amber | orange | red | pink | purple | indigo | blue | cyan | teal | green` (defined in `src/index.css` for both Light and Dark themes).
   - `TeamModal` offers 10 matching pastel avatar swatches for creating/editing members.
4. **Interactive Timeline & Workload Views:**
   - `2 weeks` / `6 weeks` presets **plus custom `From → To` date range filter** on both **Timeline** and **Tasks**.
   - Timeline display switcher: `Schedule + Member h/wk`, `Schedule only`, `Member h/wk only`.
   - **`MemberWeeklyLoadMatrix`**: per-member total booked vs capacity hours for every week column, team totals row, and click-to-inspect task breakdown.
   - **`WeeklyFocusBreakdownSection`**: shows what projects & tasks are running in a selected week (`<` | `This week` | `>`), grouped `By project` or `By member`.
5. **Project Docs Submenu (`src/pages/docs.tsx`):**
   - Nested under **Projects** in the left rail and accessible from the **`Docs`** button on Project Detail.
   - 14 document slots in 3 groups with automatic green checkmark (`Terisi`) status:
     - *Client & Commercial:* Client Brief, Scope Of Work, Contract Agreement & NDA, Quotation
     - *Planning & Requirements:* Internal Brief, Project Charter, Timeline, PRD, BRD, Flow / Step Apps
     - *Delivery & Handover:* UAT, BAST, User Manual, Weekly / Monthly Report
   - Supports Excel, Word, PowerPoint, PDF, Image, TXT, MD (up to 30 MB).
   - Inline browser preview for images, PDFs, CSV, TXT, and MD; direct download for Office files.
   - Binaries stored in IndexedDB (`src/lib/docs-db.ts`); metadata stored in `localStorage`.
6. **Resizable & Collapsible Sidebar (`src/components/rail.tsx`):**
   - Drag right edge (`216px`–`460px`), double-click handle to toggle wide/default, or click header collapse button (`76px` icon mode).
   - Long project names wrap cleanly without ellipsis truncation.
7. **Full CRUD & Undo:**
   - CRUD for **Projects** (with `memberIds` multi-select), **Team Members** (inline edit + delete), **Tasks** (with checklist & comments), and **Project Docs**.
   - Mutations push snapshots to a 1-click **Undo** toast banner.

---

## 4. Seed Data (`src/lib/seed.ts`, `CURRENT_SEED_VERSION = 'kkd-real-v2'`)

- **4 Projects:**
  1. `iCAR Indonesia - Website Development & Maintenance` (Lead: Andri)
  2. `Suzuki Hyperlocal - Website maintenance` (Lead: Rafi)
  3. `BidRadar - Internal Project` (Lead: Bayu)
  4. `Remotion / Floothink Studio - Internal Project` (Lead: Vises)
- **12 Team Members:** Andri (PM), Rafi (PM), Doni (Backend/Ops), Rifky (Backend/Black Ops), Hilmi (Backend), Aep (Frontend), Yusuf (Frontend), Yanto (QA), Jullia (UI/UX), Bayu (Lead), Vises (Head), Adek (Mobile).

---

## 5. Persistence Keys & Migrations

- `localStorage['pmd_workspace_state_v1']` — main persisted workspace state (`workspace`, `people`, `projects`, `tasks`, `documents`, `notifications`, `currentUserId`, `isSignedIn`, `seedAnchorDate`, `seedVersion`). Legacy key `loadstar_workspace_state_v1` is auto-migrated if present.
- `localStorage['pmd_theme_v1']` — `'dark' | 'light' | 'system'` (legacy `loadstar_theme_v1` fallback).
- `localStorage['pmd_rail_width_v1']` & `localStorage['pmd_rail_collapsed_v1']` — sidebar layout preferences.
- `IndexedDB['pmd_docs_v1']` → object store `'files'` — uploaded document blobs keyed by `ProjectDocument.id`.

---

## 6. Conventions & Gotchas

- **Always use `src/lib/dates.ts`** for `YYYY-MM-DD` arithmetic to avoid UTC/local timezone off-by-one bugs.
- **Always use `src/lib/status.ts`** (`TASK_STATUS_LIST`, `TASK_STATUS_META`, `isActiveStatus`) rather than hardcoding status strings or counts.
- **Always use `getTaskParticipantIds` / `isPersonAssignedToTask` / `getTaskDailyHoursForPerson`** from `src/lib/capacity.ts` instead of checking `task.ownerId` directly.
- **Modals use native `<dialog>`** via `ModalDialog` in `src/components/shared.tsx` (do not add redundant `role="dialog"` or `aria-modal`).
- **Dual-theme tokens:** Use CSS variables (`var(--bg-surface)`, `var(--text-primary)`, `var(--proj-<color>-solid)`, etc.) so both Light and Dark modes stay legible.
- **TypeScript strictness:** `noUnusedLocals` and `noUnusedParameters` are enabled; always run `typecheck` and `build` after edits.
