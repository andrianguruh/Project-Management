# Technical Stack & Architecture Specification (`TECH_STACK.md`)
**Proyek:** Project Management Dashboard — Project Planning Dashboard

> Dokumen ini merinci tumpukan teknologi (*tech stack*), dependensi, pola arsitektur frontend, strategi *styling*, manajemen *state*, serta panduan integrasi *backend* berdasarkan spesifikasi di folder `reference/` dan [PRD.md](./PRD.md).

---

## 1. Core Tech Stack

Berdasarkan spesifikasi resmi pada `reference/0. Pages.png` dan `reference/0. Source File.png`, aplikasi dibangun dengan arsitektur **lean, modern, zero-bloat SPA (Single Page Application)**:

| Layer | Teknologi | Versi Target | Peran Utama |
| :--- | :--- | :--- | :--- |
| **UI Library** | **React** (`react`, `react-dom`) | `^19.0.0` | Rendering komponen deklaratif, React 19 Context, Hooks, & concurrent UI updates |
| **Language** | **TypeScript** (`typescript`) | `~5.7+` | *Strict static typing* untuk model data (`Person`, `Project`, `Task`), *store actions*, dan props |
| **Build Tool & Bundler** | **Vite** (`vite`, `@vitejs/plugin-react`) | `^6.0.0` | Instant HMR (*Hot Module Replacement*), native ESM dev server, dan optimasi bundle produksi |
| **CSS Framework** | **Tailwind CSS** (`tailwindcss`, `@tailwindcss/vite`) | `^4.0.0` | CSS-first configuration (`@import "tailwindcss"` + `@theme`), *utility classes*, & *responsive variants* |
| **Iconography** | **Lucide React** (`lucide-react`) | Latest | Ikon vektor konsisten & ringan (*tree-shakeable* SVG icons) |
| **Typography** | **Chivo Variable** (`@fontsource-variable/chivo`) | Latest | Self-hosted variable font (tanpa *external blocking request* ke Google Fonts, mendukung `tabular-nums`) |

---

## 2. Filosofi Dependensi ("Zero-Bloat Native Implementation")

Salah satu kekuatan utama arsitektur Project Management Dashboard pada referensi aslinya adalah **hanya menggunakan 2 dependensi UI tambahan** di luar React (`lucide-react` dan `@fontsource-variable/chivo`). Seluruh fitur interaktif dibangun secara *native* agar ringan, cepat (`60fps`), mudah dikustomisasi, dan bebas dari *vendor lock-in*:

| Fitur Kompleks | Pendekatan Implementasi Native (Tanpa Library Berat) |
| :--- | :--- |
| **Interactive Gantt Timeline (Drag & Resize)** | Menggunakan **DOM Pointer Events API** (`onPointerDown`, `onPointerMove`, `onPointerUp` dengan `setPointerCapture`) dan kalkulasi piksel-ke-hari (*snap-to-day*), sehingga tidak memerlukan library Gantt pihak ketiga yang berat. |
| **Charts, Rings, & Sparklines** | Dibangun murni dengan **CSS Flexbox/Grid** (bar chart 5 hari kerja, heatmap 10 hari, segmented progress bars, mini timeline strips) dan **inline SVG** (`stroke-dasharray` / `stroke-dashoffset` untuk *circular progress ring* pada widget *Next to ship*). |
| **State Management & Undo History** | Menggunakan **React 19 Context + `useReducer`** terpusat di `src/lib/store.tsx` dengan *snapshot undo stack* ringan dan sinkronisasi otomatis ke `localStorage`. |
| **Navigation / Routing** | *Lightweight view router* berbasis React state + sinkronisasi URL (`History API` / hash atau path) untuk berpindah antar 7 halaman secara instan tanpa *overhead*. |
| **Custom Calendar Date Picker** | Grid kalender ringan berbasis `Intl.DateTimeFormat` dan aritmetika objek `Date` native (tanpa `moment` atau library kalender besar), mendukung *range highlight* otomatis (`startDate` + `durationDays`). |
| **Modals, Drawers, & Command Palette** | Dibangun dengan React Portal / semantic `<dialog>`, *keyboard listeners* (`Escape`, `Ctrl+K` / `⌘K`, navigasi panah atas/bawah), dan animasi CSS transisi halus. |

---

## 3. Blueprint `package.json`

Berikut adalah konfigurasi dependensi standar yang direkomendasikan saat menginisialisasi proyek:

```json
{
  "name": "project-management-dashboard",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "preview": "vite preview"
  },
  "dependencies": {
    "@fontsource-variable/chivo": "^5.1.0",
    "lucide-react": "^0.475.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@eslint/js": "^9.19.0",
    "@tailwindcss/vite": "^4.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "eslint": "^9.19.0",
    "eslint-plugin-react-hooks": "^5.1.0",
    "eslint-plugin-react-refresh": "^0.4.18",
    "globals": "^15.14.0",
    "tailwindcss": "^4.0.0",
    "typescript": "~5.7.2",
    "typescript-eslint": "^8.22.0",
    "vite": "^6.1.0"
  }
}
```

### Konfigurasi Vite 6 + Tailwind CSS 4 (`vite.config.ts`)
Tailwind CSS 4 terintegrasi langsung sebagai plugin Vite tanpa membutuhkan `postcss.config.js` atau `tailwind.config.js` terpisah:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

---

## 4. Arsitektur Styling & Sistem Tema (`src/index.css`)

Seluruh token visual, tema terang/gelap, pola arsir (*hatched stripes*), dan animasi dikelola terpusat di dalam `src/index.css`:

1. **Tailwind CSS v4 CSS-First Setup:**
   ```css
   @import "tailwindcss";
   @import "@fontsource-variable/chivo";

   @theme {
     --font-sans: "Chivo Variable", ui-sans-serif, system-ui, sans-serif;
   }
   ```
2. **Dual-Theme Design Tokens (`data-theme="dark"` & `data-theme="light"`):**
   - Menggunakan CSS Custom Properties pada `:root` (Light) dan `[data-theme="dark"]` (Dark), misalnya:
     - `--bg-canvas`, `--bg-surface`, `--bg-surface-elevated`, `--bg-rail`
     - `--bg-hero-card`, `--text-hero-card` (kuning/amber `#F5C443` dengan teks hitam saat Dark Mode; charcoal gelap `#18181B` dengan teks putih saat Light Mode)
     - `--border-subtle`, `--border-strong`
     - `--accent-amber`, `--accent-blue`, `--accent-green`, `--accent-pink`
     - `--status-danger` (merah koral untuk *late tasks* & *overbooked cells*), `--status-success` (hijau *on track*)
   - Preferensi tema disimpan di `localStorage` (`pmd_theme`) dan diinisialisasi sebelum *first paint* untuk mencegah *Flash of Unstyled Theme (FOUT)*.
3. **Ambient Mesh Gradients & Surface Patterns:**
   - Latar halaman menggunakan komposisi `radial-gradient()` berlapis lembut di bagian atas layar untuk menciptakan atmosfer studio modern di kedua tema.
   - Bar progres selesai (*done*) dan kapsul tugas yang tuntas pada *timeline* menggunakan `repeating-linear-gradient(-45deg, ...)` untuk menghasilkan motif garis arsir diagonal (*hatched fill*).
4. **Numeric Alignment:**
   - Kelas utilitas `tabular-nums` (`font-variant-numeric: tabular-nums`) wajib diterapkan pada semua metrik jam, persentase, tanggal kalender, dan sel *heatmap* agar lebar digit seragam dan tidak bergeser saat di-drag secara *real-time*.

---

## 5. Arsitektur Direktori & Pemisahan Tanggung Jawab

Sesuai peta `Explore source files` (`reference/0. Source File.png`):

```text
src/
├── main.tsx                  # Entry point React 19 (createRoot) + import index.css
├── App.tsx                   # App shell controller (Auth gate -> Rail + TopBar + Active Page + Overlays)
├── index.css                 # Tailwind v4, CSS variables (Light/Dark), ambient gradients, keyframe motion
├── lib/
│   ├── types.ts              # Definisi TypeScript interfaces (Workspace, Person, Project, Task, FilterState, dll.)
│   ├── dates.ts              # Helper tanggal murni (workdays math, date range formatting, relative days, snap-to-day)
│   ├── capacity.ts           # Engine kalkulasi beban kerja harian/mingguan, overbooking, & project health/progress
│   ├── seed.ts               # Data awal Kode Kilat Digital (6 people, 4 projects, 15 tasks beserta checklist & comments)
│   └── store.tsx             # Single source of truth: State, Dispatch/Actions, Undo history, & API adapter layer
├── pages/
│   ├── timeline.tsx          # Halaman 2: Sapaan, 3 KPI Cards, & Draggable 2w/6w Gantt Timeline
│   ├── projects.tsx          # Halaman 3: Grid portofolio seluruh proyek + filter status kesehatan
│   ├── project.tsx           # Halaman 4: Detail 1 proyek (KPI proyek, Plan timeline, daftar Tasks & People)
│   ├── tasks.tsx             # Halaman 5: Dual-view Task Manager (Sortable/Grouped List & Kanban Board)
│   ├── team.tsx              # Halaman 6: 10-workday Capacity Heatmap + Inline Day Inspector + Member Cards
│   └── settings.tsx          # Halaman 7: Pengaturan workspace, tema, profil, & ekspor/reset JSON
└── components/
    ├── signin.tsx            # Halaman 1: Form autentikasi + live preview cards
    ├── rail.tsx              # Left navigation sidebar + daftar proyek + widget "Next to ship" + user switcher
    ├── topbar.tsx            # Search/Ctrl+K trigger, Notification popover, Theme toggle, tombol "+ New task"
    ├── command-palette.tsx   # Modal pencarian cepat & navigasi keyboard (Ctrl+K / Cmd+K)
    ├── task-panel.tsx        # Slide-over drawer detail tugas (status, prioritas, effort, checklist, comments)
    ├── task-modal.tsx        # Modal tambah/edit tugas + Custom Date Picker + Live Capacity Check Banner
    ├── date-picker.tsx       # Popover kalender visual dengan sorotan rentang durasi tugas
    ├── project-modal.tsx     # Modal tambah/edit proyek
    ├── team-modal.tsx        # Modal kelola anggota tim & kapasitas jam kerja harian
    └── toast.tsx             # Floating Undo Toast notification
```

---

## 6. Manajemen State & Strategi Integrasi Backend

Sesuai panduan pada `reference/0. How it Works.png`:
> *"Replace the sample projects, tasks and team members in `src/lib/seed.ts`. Connect your API in `src/lib/store.tsx` and your sign-in service in `src/components/signin.tsx`."*

### 6.1 Pola State Terpusat (`src/lib/store.tsx`)
Seluruh *state* aplikasi diekspos melalui custom hook `useStore()` yang mencakup:
- **Data Domain:** `workspace`, `people`, `projects`, `tasks`, `notifications`, `currentUser`.
- **UI State Global:** `theme` (`'dark' | 'light'`), `activeRoute` (halaman & parameter seperti `projectId`), `selectedTaskId` (untuk *slide-over drawer*), `editingTask` / `isNewTaskOpen`, `isCommandOpen`, dan `toast` (beserta snapshot `previousState` untuk fitur **Undo**).
- **Actions Terstandarisasi:**
  - `moveTaskSchedule(taskId, newStartDate, newDurationDays)`
  - `setTaskStatus(taskId, status)`
  - `setTaskPriority(taskId, priority)`
  - `saveTask(taskInput)` / `deleteTask(taskId)`
  - `toggleChecklistItem(taskId, itemId)` / `addChecklistItem(...)`
  - `addTaskComment(taskId, body)`
  - `saveProject(...)` / `saveMembers(...)`
  - `undoLastAction()`
  - `resetSeedData()` / `exportWorkspaceJson()`

### 6.2 Strategi Koneksi ke Backend Produksi (Opsional / Fase Lanjutan)
Karena seluruh mutasi sudah terisolasi di dalam `src/lib/store.tsx` dan autentikasi di `src/components/signin.tsx`, aplikasi dapat dijalankan dalam **2 mode**:
1. **Local-First / Demo Mode (Default):**
   - Menggunakan data awal dari `src/lib/seed.ts` dan menyimpannya secara persisten di `window.localStorage`. Tidak membutuhkan server eksternal.
2. **Connected Backend Mode (Saat Siap Produksi):**
   - **REST API / GraphQL / Next.js Route Handlers:** Ganti pembacaan awal `localStorage` dengan `fetch('/api/workspace')` dan terapkan *optimistic UI updates* pada setiap action di `store.tsx` (dengan *rollback* otomatis melalui mekanisme *Undo snapshot* yang sudah ada jika request gagal).
   - **BaaS (Supabase / Firebase):** Hubungkan `signin.tsx` ke Supabase Auth / Firebase Auth, dan sinkronkan tabel `projects`, `tasks`, serta `people` secara *real-time*.

---

## 7. Standar Kualitas, Responsivitas, & Aksesibilitas

1. **Responsivitas Layar (`Desktop and Phone`):**
   - **Desktop (`>= 1024px`):** Sidebar kiri tetap (*fixed/sticky rail* `240px–260px`), grid KPI 3 kolom, grid *Projects* 2 kolom, dan *Timeline* / *Board* penuh.
   - **Tablet & Mobile (`< 1024px`):** Sidebar berubah menjadi *collapsible drawer* atau navigasi bar atas/bawah yang ringkas; kartu KPI menumpuk vertikal (1 kolom); area *Gantt Timeline*, *10-day Heatmap*, dan *Kanban Board* mendukung *smooth horizontal touch scrolling* dengan kolom nama tetap (*sticky left column*).
2. **Aksesibilitas (a11y) & Keyboard UX:**
   - Pintasan global `Ctrl+K` / `⌘K` untuk membuka *Command Palette* dan `Esc` untuk menutup modal/drawer secara bertingkat.
   - Kontras warna memenuhi standar keterbacaan WCAG AA baik di Dark Mode maupun Light Mode (termasuk teks gelap di atas kartu aksen kuning dan teks terang di atas sel merah *overbooked*).
   - Fokus keyboard (`:focus-visible`) yang jelas pada seluruh tombol kapsul, sel heatmap, dan kontrol input.
3. **TypeScript Strictness:**
   - `strict: true`, `noUnusedLocals: true`, dan `noUnusedParameters: true` diaktifkan pada `tsconfig.json` untuk menjamin keamanan tipe di seluruh kalkulasi tanggal dan kapasitas jam kerja.
