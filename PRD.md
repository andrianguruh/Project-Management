# Product Requirements Document (PRD): Project Management Dashboard — Project Planning Dashboard

> **Dokumen ini disusun berdasarkan analisis menyeluruh terhadap seluruh aset gambar dan video demo di dalam folder `reference/`.**

---

## 1. Ringkasan Produk (Product Overview)

### 1.1 Identitas Produk
- **Nama Produk:** Project Management Dashboard
- **Contoh Workspace Default:** Kode Kilat Digital
- **Kategori:** Aplikasi Web Perencanaan Proyek, Manajemen Tugas, & Kapasitas Tim (*Project Planning & Resource Workload Dashboard*)
- **Target Pengguna:** Tim kecil, studio kreatif, konsultan, dan agensi digital (*small teams, studios, or agencies*) yang mengelola beberapa proyek klien secara paralel dan membutuhkan visibilitas langsung terhadap jadwal (*timeline*), tenggat waktu (*deadlines*), serta beban kerja harian anggota tim (*team workload*).

### 1.2 Masalah yang Diselesaikan
1. **Ketidakseimbangan Beban Kerja (*Overbooking*):** Manajer studio sering kali menugaskan pekerjaan tanpa menyadari bahwa jam kerja harian anggota tim sudah melebihi kapasitas pada hari tertentu.
2. **Jadwal yang Kaku:** Mengubah tanggal mulai atau durasi tugas di banyak *tool* manajemen proyek membutuhkan banyak klik; tim membutuhkan interaksi *drag-and-drop* serta *resize* langsung pada *timeline* dengan efek kalkulasi beban kerja secara *real-time*.
3. **Fragmentasi Tampilan:** Tim membutuhkan fleksibilitas berpindah antara pandangan makro lintas proyek (*Timeline* 2–6 minggu & *Projects Portfolio*) dan eksekusi mikro harian (*Task List*, *Kanban Board*, *Checklist*, & *Comments*).

### 1.3 Nilai Utama (Core Value Proposition)
- **Interactive 2-Week & 6-Week Timeline:** Geser (*drag*) batang tugas untuk menjadwalkan ulang atau tarik ujung kiri/kanan (*resize*) untuk mengubah durasi, lengkap dengan kalkulasi kapasitas instan dan fitur *1-click Undo*.
- **Real-Time Workload & Overbooking Detection:** Membandingkan jam kerja terpakai (*booked hours*) dengan kapasitas kerja harian masing-masing anggota tim (misal `8 h/day` atau `6.4 h/day`), menyorot hari yang *overbooked* dengan warna merah, dan merinci tugas apa saja yang menyita waktu seseorang pada hari tersebut.
- **Unified Task Execution:** Beralih mulus antara *Task List* dan *Kanban Board*, dilengkapi filter proyek, pemilik, dan tugas terlambat (*late work*), serta panel detail tugas (*slide-over drawer*) berisi *checklist* dan *comments*.

---

## 2. Spesifikasi Teknis & Arsitektur (Tech Stack & Architecture)

Berdasarkan referensi spesifikasi sistem (`0. Pages.png`, `0. How it Works.png`, `0. Source File.png`):

| Aspek | Spesifikasi |
| :--- | :--- |
| **Frontend Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 6 |
| **Styling** | Tailwind CSS 4 + CSS Custom Properties (`src/index.css`) |
| **Iconography** | `lucide-react` |
| **Typography** | `@fontsource-variable/chivo` (**Chivo Variable**) |
| **Tema Visual** | Light Mode & Dark Mode (dengan transisi instan & penyimpanan preferensi) |
| **Responsivitas** | Desktop (Sidebar tetap + multi-kolom) & Phone/Mobile (Navigasi adaptif + *scrollable timeline/board*) |

### 2.1 Struktur Direktori Referensi
```text
src/
├── index.css                 # Token warna Light/Dark, ambient mesh gradients, layout, dan animasi
├── lib/
│   ├── seed.ts               # Data awal (sample workspace, people, projects, tasks, checklists, comments)
│   └── store.tsx             # State terpusat (React Context/Reducer), kalkulasi kapasitas, undo stack, & titik integrasi API
├── components/
│   ├── rail.tsx              # Sidebar navigasi kiri, daftar proyek cepat, widget "Next to ship", profil aktif
│   ├── topbar.tsx            # Global search / Command Palette trigger (Ctrl+K), Notifikasi, Theme toggle, tombol "+ New task"
│   ├── command-palette.tsx   # Modal pencarian global & eksekusi perintah cepat (Ctrl+K / Cmd+K)
│   ├── signin.tsx            # Halaman & logika autentikasi / demo workspace sign-in
│   ├── task-panel.tsx        # Slide-over drawer kanan untuk detail tugas, status, prioritas, checklist, & komentar
│   ├── task-modal.tsx        # Modal Create/Edit Task + Custom Calendar Date Picker + Live Capacity Check Banner
│   ├── project-modal.tsx     # Modal Create/Edit Project
│   ├── team-modal.tsx        # Modal Manage Team Members
│   └── toast.tsx             # Floating Undo Toast notification di bagian bawah layar
└── pages/
    ├── timeline.tsx          # Halaman utama: sapaan personal, 3 kartu ringkasan mingguan, & draggable Gantt timeline
    ├── projects.tsx          # Grid portofolio seluruh proyek dengan filter status kesehatan proyek
    ├── project.tsx           # Halaman detail satu proyek (KPI proyek, Plan timeline proyek, daftar Tasks & People)
    ├── tasks.tsx             # Halaman manajemen tugas (tampilan List & Kanban Board + multi-filter)
    ├── team.tsx              # Heatmap beban kerja 2 minggu ke depan, drill-down harian, & kartu kapasitas anggota
    └── settings.tsx          # Pengaturan workspace, jam kerja, tema, profil, & reset/ekspor data
```

---

## 3. Persona Pengguna & Data Referensi (Seed Data Context)

Aplikasi menggunakan skenario realistis studio kreatif **Kode Kilat Digital** dengan 6 anggota tim dan 4 proyek aktif sebagai data awal (`seed.ts`):

### 3.1 Anggota Tim (`People`)
| Inisial | Nama Lengkap | Peran (Role) | Kapasitas Harian | Kapasitas Mingguan (5 Hari Kerja) |
| :---: | :--- | :--- | :---: | :---: |
| **MO** | Maya Okafor | Studio lead | `8 h/day` | `40 h/wk` |
| **JB** | Jonas Berg | Designer | `8 h/day` | `40 h/wk` |
| **PR** | Priya Raman | Engineer | `8 h/day` | `40 h/wk` |
| **TR** | Tomás Ruiz | Engineer | `6.4 h/day` | `32 h/wk` |
| **AS** | Aiko Sato | Content | `6.4 h/day` | `32 h/wk` |
| **DM** | Dev Malhotra | Producer | `8 h/day` | `40 h/wk` |

> **Catatan Kalkulasi Kapasitas Tim:** Total kapasitas harian studio adalah `(4 × 8) + (2 × 6.4) = 44.8 h/day` (dibulatkan pada label garis batas grafik sebagai `45 h a day`), sehingga total kapasitas tim selama 5 hari kerja adalah **`224 h/week`**.

### 3.2 Portofolio Proyek Awal (`Projects`)
1. **Website relaunch** — Klien: *Northwind Coffee* | Warna: Amber/Yellow | Lead: Maya Okafor
2. **Booking app** — Klien: *Halvorsen Clinic* | Warna: Blue | Lead: Priya Raman / Maya (Next to ship)
3. **Brand refresh** — Klien: *Tidewater Credit Union* | Warna: Mint/Green | Lead: Jonas Berg
4. **Spring campaign** — Klien: *Okra Market* | Warna: Rose/Pink | Lead: Dev Malhotra (memiliki contoh *late task*: `Copy`)

---

## 4. Model Data & Aturan Bisnis (Data Models & Business Logic)

### 4.1 Entitas Data Utama

```typescript
type TaskStatus = 'todo' | 'in_progress' | 'done';
type TaskPriority = 'high' | 'normal' | 'low';

interface Person {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: string;
  avatarColor: string;      // Warna pastel/aksen untuk avatar inisial
  hoursPerDay: number;      // Contoh: 8 atau 6.4
}

interface Project {
  id: string;
  name: string;
  client: string;
  color: 'amber' | 'blue' | 'green' | 'pink' | 'purple' | 'teal';
  leadId: string;
  startDate: string;        // ISO Date (YYYY-MM-DD)
  shipDate: string;         // Target deadline / milestone date (YYYY-MM-DD)
  description?: string;
}

interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

interface TaskComment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;        // ISO Timestamp
}

interface Task {
  id: string;
  projectId: string;
  ownerId: string;
  title: string;
  brief?: string;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: string;        // ISO Date (YYYY-MM-DD)
  durationDays: number;     // Durasi dalam hari kalender (>= 1)
  hoursPerWeek: number;     // Estimasi beban jam per minggu (contoh: 10, 16, 20, 24, 28, 30)
  completedAt?: string;     // Tanggal selesai jika status === 'done'
  checklist: ChecklistItem[];
  comments: TaskComment[];
}
```

### 4.2 Rumus & Logika Bisnis Utama
1. **Tanggal Selesai Tugas (`endDate / dueDate`):**
   - Dihitung secara inklusif dari `startDate + (durationDays - 1)` hari kalender (contoh: Mulai `Jan 4`, durasi `9 days` → rentang `Jan 4 – Jan 12`).
2. **Alokasi Jam Harian (`dailyBookedHours`):**
   - Beban harian sebuah tugas pada hari kerja (Senin–Jumat) adalah `hoursPerWeek / 5` (contoh: `28 hours a week` → `5.6 hours a day`; `24 hours a week` → `4.8 hours a day`).
   - Akhir pekan (Sabtu & Minggu) tidak dibebani jam kerja reguler dalam heatmap hari kerja.
   - Tugas yang sudah berstatus `done` tidak lagi membebani kapasitas masa depan, atau hanya tugas aktif (`todo` & `in_progress`) yang dihitung dalam beban kerja aktif sesuai rentang tanggalnya.
3. **Deteksi *Overbooked*:**
   - Pada hari kerja $d$, total beban anggota $p$ adalah $\text{Load}(p, d) = \sum \text{dailyBookedHours}$ dari seluruh tugas aktif milik $p$ yang mencakup tanggal $d$.
   - Jika $\text{Load}(p, d) > p.\text{hoursPerDay}$, hari tersebut ditandai **Overbooked** (warna sel merah/koral), dengan selisih `Load - hoursPerDay` ditampilkan sebagai `<X> h over`.
   - Pada ringkasan mingguan anggota (5 hari kerja), jika total jam > `hoursPerDay * 5`, angka jam ditampilkan berwarna merah (contoh: `42 / 40 h` dan badge teks merah `Jonas over`).
4. **Deteksi Keterlambatan (*Late Task & Project Health*):**
   - Tugas dianggap **Late** apabila `status !== 'done'` dan `endDate < today`. Selisih hari ditampilkan sebagai `<N>d late` atau `⚠ <N> days late`.
   - Proyek berstatus **Late work** (`⚠ <N> late`) apabila memiliki minimal 1 tugas yang *late*; jika tidak ada, proyek berstatus **On track**.
5. **Kalkulasi Persentase Progres Proyek:**
   - Memperhitungkan bobot tugas yang selesai (`done`) dan progres parsial tugas yang sedang berjalan (`in_progress` / item *checklist* yang selesai) sehingga menghasilkan metrik progres proyek yang akurat, disertai rincian teks `<X> of <Y> tasks done · <Z> in progress`.
6. **Next to Ship Widget:**
   - Menampilkan proyek aktif (belum 100% selesai) dengan `shipDate` terdekat dari hari ini, lengkap dengan cincin persentase progres (`%`), tanggal rilis, dan sisa hari (`<N> days left`).

---

## 5. Arsitektur Navigasi & Komponen Global (Global App Shell)

Setiap halaman terautentikasi (kecuali *Sign in*) dibungkus oleh *App Shell* yang konsisten:

### 5.1 Left Navigation Rail (Sidebar Kiri)
1. **Header Brand:** Ikon Project Management Dashboard (kotak kuning membulat dengan 3 garis timeline bertingkat), judul **Project Management Dashboard**, dan subjudul nama workspace **Kode Kilat Digital**.
2. **Menu Utama (5 Item):**
   - `Timeline`
   - `Projects`
   - `Tasks`
   - `Team`
   - `Settings`
   *(Item aktif berbentuk kapsul penuh/pill kontras tinggi: putih di Dark Mode, hitam pekat di Light Mode).*
3. **Daftar Pintasan Proyek (`Projects` Section):**
   - Header `Projects` dengan tombol ikon `+` untuk langsung membuka modal pembuatan proyek baru.
   - Daftar seluruh proyek aktif dengan titik warna (*color dot*) masing-masing.
   - Jika proyek memiliki tugas yang terlambat, muncul *badge* lingkaran merah berisi jumlah tugas terlambat di sebelah kanan nama proyek (contoh: `Spring campaign [1]`).
4. **Widget `Next to ship`:**
   - Kartu ringkas di atas profil pengguna yang menampilkan *circular progress ring* (misal `43%`), label `Next to ship`, nama proyek (`Booking app`), serta tanggal & hitung mundur (`Dec 31 · 11 days left`). Klik kartu mengarahkan ke halaman detail proyek tersebut.
5. **User Switcher / Profile Footer:**
   - Menampilkan avatar inisial (`MO`), nama lengkap (`Maya Okafor`), jabatan (`Studio lead`), dan ikon chevron `⌄` untuk mengganti pengguna aktif (simulasi perspektif anggota tim) atau *Sign out*.

### 5.2 Top Bar (Bilah Atas)
1. **Search / Command Palette Input:**
   - Tombol input berbentuk kapsul `🔍 Search or run a command` dengan petunjuk pintasan keyboard `Ctrl K` (atau `⌘K` di macOS).
   - Membuka modal Command Palette untuk mencari tugas, proyek, anggota tim, berpindah halaman, mengganti tema, atau membuat tugas baru lewat keyboard.
2. **Notification Bell:**
   - Tombol ikon lonceng dengan *badge* merah jumlah notifikasi belum dibaca (`3` / `2`).
   - Klik membuka *popover* daftar pemberitahuan (tugas terlambat, jadwal berubah, hari *overbooked*, komentar baru) dengan opsi tandai sudah dibaca.
3. **Theme Toggle:**
   - Tombol ikon Matahari (`☀`) / Bulan (`☾`) untuk mengganti tema **Dark Mode** ↔ **Light Mode** secara instan tanpa *reload*.
4. **Primary CTA `+ New task`:**
   - Tombol kapsul kontras tinggi di pojok kanan atas yang selalu tersedia di semua halaman untuk membuka modal pembuatan tugas baru.

### 5.3 Sistem Undo Toast
- Setiap aksi mutasi cepat (menggeser jadwal di *timeline*, mengubah durasi, mengubah status tugas, menyimpan perubahan tugas) memunculkan *floating toast* di tengah-bawah layar selama beberapa detik:
  - Format: `✓ <Pesan ringkas perubahan>  [Undo]`
  - Contoh:
    - `✓ Wireframes now runs Jan 4 – Jan 12  [Undo]`
    - `✓ Wireframes moved to In progress  [Undo]`
    - `✓ Wireframes saved  [Undo]`
- Mengklik **Undo** mengembalikan *state* persis ke kondisi sebelum perubahan terakhir.

---

## 6. Spesifikasi Fungsional Per Halaman (7 Pages)

### Halaman 1: Sign In (`/signin`)
*Referensi: `8. Sign in to the project planner.jpg`*

- **Layout:** Dua kolom terpusat di atas latar gelap dengan efek *ambient radial glow* lembut.
- **Kolom Kiri (Kartu Form Login):**
  - Logo & identitas `Project Management Dashboard · Kode Kilat Digital`.
  - Judul besar: `Welcome back` dan subjudul `Sign in to see who is working on what this week.`
  - Input `Work email` (terisi default `maya@kodekilat.digital` untuk kemudahan demo) dan `Password`.
  - Tombol penuh berbentuk kapsul `Sign in →`.
  - Baris bukti sosial tim: deretan 6 avatar inisial berwarna (`MO`, `JB`, `PR`, `TR`, `AS`, `DM`) + teks `6 people plan here`.
  - Catatan kaki mode demo: `"Demo workspace: any details work, and nothing leaves this browser."`
- **Kolom Kanan (Live Workspace Preview Cards):**
  - **Kartu Atas (Amber Accent — `Open tasks`):** Menampilkan angka besar jumlah tugas terbuka (`13`), badge `⚠ 1 late`, 3 tugas teratas beserta status tenggat (`Copy · 4d late`, `Discovery · Wed`, `Booking API · Wed`), dan *segmented progress bar* (arsir miring untuk *done*, solid untuk *in progress*, redup untuk *to do*).
  - **Kartu Bawah (`This month · 4 projects`):** Pratinjau mini *timeline* bulan berjalan dengan garis vertikal putih penanda hari ini (*Today line*) serta kapsul tugas aktif utama untuk ke-4 proyek lengkap dengan avatar pemiliknya.

---

### Halaman 2: Timeline — Home Dashboard (`/timeline` atau `/`)
*Referensi: `1. Project timeline (dark mode).jpg`, `5. Project timeline (light mode).jpg`, Video `00:00–00:16`*

1. **Header Sapaan Personal:**
   - Sapaan dinamis sesuai waktu lokal pengguna (`Good morning, Maya` / `Good afternoon, Maya` / `Good evening, Maya`).
   - Subjudul ringkasan hari ini: `<Hari, Tanggal> · <X> open tasks · <Y> late` (teks `<Y> late` berwarna merah jika $> 0$).
   - Kontrol kanan:
     - Kapsul avatar tim (`MO JB PR TR AS DM · 6 people`) → klik menuju halaman `Team`.
     - Segmented toggle rentang waktu: **`2 weeks`** | **`6 weeks`**.
2. **Tiga Kartu KPI Ringkasan Mingguan (Week Summary Grid):**
   - **Kartu 1 — `Open tasks` (Kartu Aksen Utama: Kuning/Amber di Dark Mode, Hitam/Charcoal di Light Mode):**
     - Angka besar total tugas belum selesai (`13`) dan badge `⚠ 1 late` di kanan atas.
     - Daftar 3 tugas prioritas/terdekat yang diklik langsung membuka *Task Detail Drawer*.
     - *Segmented progress bar* (arsir *done*, solid *in progress*, transparan/redup *to do*) + legenda angka (`2 done · 5 in progress · 8 to do`).
   - **Kartu 2 — `Booked this week` / `Next 5 workdays`:**
     - Rasio jam besar: `<Booked> / 224 h` (misal `120 / 224 h`) dan tombol ikon panah `↗` ke halaman `Team`.
     - Garis putus-putus horizontal batas kapasitas harian tim (`45 h a day`).
     - Grafik batang vertikal 5 hari kerja (`Mo Tu We Th Fr` atau 5 hari kerja ke depan) dengan angka jam di atas tiap batang (hari ini disorot kontras).
     - Teks kaki persentase utilisasi mingguan: `54% of the team's week`.
     - **Reaktivitas Wajib:** Angka dan tinggi batang berubah seketika saat pengguna menggeser atau mengubah durasi tugas di *timeline* bawahnya!
   - **Kartu 3 — `Projects on track`:**
     - Rasio besar: `3 / 4` dan tombol panah `↗` ke halaman `Projects`.
     - Daftar seluruh proyek aktif dengan *mini progress bar* horizontal berwarna dan persentase di kanan. Proyek yang memiliki tugas terlambat ditampilkan dengan nama merah dan batang progres merah (contoh: `Spring campaign — 20%`).
     - Teks kaki status: `Spring campaign has late work` (atau `All projects on track` jika aman).
3. **Interactive Gantt Timeline (`Timeline` Card):**
   - **Toolbar Timeline:** Judul `Timeline`, rentang tanggal aktif (`Dec 14 – Jan 24 · six weeks`), dan deretan kapsul filter anggota di sisi kanan (`Everyone`, `MO Maya`, `JB Jonas`, `PR Priya`, `TR Tomás`, `AS Aiko`, `DM Dev`). Memilih satu anggota memfilter/menyorot tugas milik anggota tersebut.
   - **Header Kalender:** Penanda awal minggu (`Dec 14`, `Dec 21`, dst.) dan angka tanggal harian di bawahnya. Hari ini (*Today*) ditandai dengan lingkaran/kapsul kontras pada angka tanggal serta garis vertikal penuh membelah seluruh *timeline*. Kolom akhir pekan diberi latar sedikit berbeda.
   - **Baris Proyek & Tugas:**
     - **Baris Induk Proyek:** Titik warna proyek, Nama Proyek tebal (`Website relaunch`), Nama Klien di bawahnya (`Northwind Coffee`), dan pita rentang proyek di area kalender bertuliskan `<done>/<total> done · <totalDays> days` yang diakhiri ikon berlian milestone (`◆`) pada tanggal rilis (*ship date*).
     - **Baris Tugas Anak:** Judul tugas di kolom kiri; kapsul batang tugas di area kalender sesuai `startDate` dan `durationDays`, memuat avatar inisial pemilik + nama tugas.
       - Visualisasi status batang tugas: tugas `done` memiliki pola arsir diagonal (*hatched stripes*); tugas aktif (`in_progress`) berwarna solid/tegas sesuai warna proyek; tugas `todo` berwarna *tinted* dengan *border* warna proyek.
   - **Interaksi Drag & Resize pada Timeline:**
     - **Drag Tengah Batang:** Menggeser `startDate` maju/mundur per satuan hari (*snap-to-day*) tanpa mengubah durasi. Selama digeser, muncul *floating tooltip* gelap di atas batang: `<Start> – <End> · <N> days`.
     - **Drag Tepi Kiri / Tepi Kanan Batang:** Mengubah `startDate` atau `durationDays` (minimal 1 hari) lengkap dengan *tooltip* tanggal *real-time*.
     - **Klik Batang Tugas:** Membuka **Task Detail Slide-over Panel** di sisi kanan layar.

---

### Halaman 3: Projects — Portfolio Overview (`/projects`)
*Referensi: `6. Progress across all projects.jpg`*

- **Header:** Judul `Projects`, subjudul `<X> active · <Y> on track · <Z> with late work`.
- **Toolbar Filter & Aksi:**
  - Filter kapsul dengan penghitung: `All 4` | `On track 3` | `Late work 1`.
  - Tombol aksi utama `+ New project` (membuka modal tambah proyek).
- **Grid Kartu Proyek (2 Kolom di Desktop):**
  Setiap kartu proyek menampilkan:
  1. **Baris Badge Atas:** Kapsul nama klien berwarna proyek (`Okra Market`, `Northwind Coffee`, dll.) di kiri, dan badge kesehatan proyek di kanan (`⚠ 1 late` merah muda/merah atau `On track` hijau).
  2. **Judul Proyek** (klik membuka halaman Detail Proyek `/projects/:id`).
  3. **Metrik Progres:** Angka persentase besar (`20%`, `43%`), *segmented progress bar* (arsir selesai + solid sedang berjalan + sisa), dan teks `<done> of <total> tasks done · <inProgress> in progress`.
  4. **Mini Timeline Strip:** Visualisasi mikro seluruh batang tugas proyek tersebut terhadap garis vertikal *Today*.
  5. **Daftar Tugas Ringkas:** Hingga 3–4 baris tugas terpenting proyek tersebut (ikon bulat status, judul tugas, tanggal tenggat atau badge merah `3 days late`, serta avatar pemilik).
  6. **Footer Kartu:** Tumpukan avatar anggota yang terlibat + teks `Lead: <Nama>`, rentang tanggal proyek (`📅 Dec 14 – Jan 5`), dan tombol bulat `+` untuk langsung menambah tugas baru ke proyek tersebut.

---

### Halaman 4: Project Detail (`/projects/:id`)
*Referensi: `3. Project progress, deadlines and tasks.jpg`*

- **Navigasi Balik:** Tautan `← All projects` di bagian atas.
- **Header Proyek:**
  - Kapsul warna nama klien (`Northwind Coffee`).
  - Judul besar proyek (`Website relaunch`) dan subjudul `Lead: Maya Okafor · Dec 16 – Jan 18`.
  - Kontrol kanan: kapsul avatar tim proyek (`MO JB PR DM · 4 on it`), tombol `✎ Edit` (edit metadata & tanggal proyek), dan tombol utama `+ Add task`.
- **3 Kartu KPI Proyek:**
  1. **Progress (Kartu Aksen Warna Proyek):** Persentase besar (`10%`), badge status (`On track` / `Late`), *segmented progress bar*, dan legenda `<X> done · <Y> in progress · <Z> to do`.
  2. **Booked this week:** Total jam kerja tim yang teralokasi ke proyek ini dalam 5 hari kerja ke depan (`34 h`) + subjudul `Next five working days, across 4 people`.
  3. **Ships:** Tanggal target selesai/rilis (`Jan 18`) dengan ikon bendera, serta sisa hari (`29 days left`).
- **Kartu `Plan` (Project Timeline):**
  - *Interactive timeline* khusus untuk tugas-tugas dalam proyek ini (`📅 Dec 16 – Jan 18 · 34 days`), mendukung *drag*, *resize*, klik detail tugas, garis vertikal *Today*, dan penanda `Ships Jan 18 ◆` di pojok kanan bawah.
- **Grid Bawah 2 Kolom (`Tasks` & `People`):**
  - **Kolom Kiri — `Tasks`:** Header `Tasks` dengan tombol `+ Add`, menampilkan daftar lengkap tugas proyek beserta lingkaran cek status, judul, status teks, rentang tanggal, indikator checklist (`☑ 2/4`), jumlah komentar (`💬 2`), dan avatar pemilik.
  - **Kolom Kanan — `People`:** Header `People` dengan label `Hours this week`, menampilkan setiap anggota yang bertugas di proyek ini, badge `Lead` pada pemimpin proyek, jumlah tugas & peran (`1 task · Studio lead`), serta alokasi jam minggu ini (`12 h`).

---

### Halaman 5: Tasks — List & Kanban Board (`/tasks`)
*Referensi: `2. Task board by status.jpg`, `7. Task list with owners and due dates.jpg`, Video `00:20–00:24`*

- **Header:** Judul `Tasks`, subjudul dinamis `<open> open of <total> · <late> late` (menyesuaikan filter aktif).
- **View Switcher (Kanan Atas):** Toggle kapsul **`☰ List`** | **`▥ Board`**.
- **Baris Filter Multi-Dimensi:**
  - **Kiri (Project Pills):** `All projects` dan kapsul masing-masing proyek dengan titik warnanya (`● Website relaunch`, dll.).
  - **Kanan (Attribute Filters):**
    - Dropdown anggota: `Everyone ▾` (filter per pemilik tugas).
    - Toggle kapsul keterlambatan: `⚠ Late only · <count>`.
    - Dropdown pengelompokan (khusus tampilan List): `Group: Status ▾` (opsi: *Status*, *Project*, *Owner*).
    - Tombol `× Clear filters` (muncul otomatis saat ada filter non-default yang aktif).
- **Mode Tampilan 1: `List` View:**
  - Header kolom tabel: `Task`, `Owner`, `Plan`, `Due ↑` (dapat diurutkan naik/turun), `Hours`, dan kolom aksi cepat.
  - Baris dikelompokkan sesuai pilihan `Group` (default: `● In progress <count>`, `○ To do <count>`, `⊘ Done <count>`).
  - Setiap baris menampilkan:
    - Tombol lingkaran cek di kiri untuk menandai selesai/buka kembali.
    - Judul tugas + badge prioritas (`HIGH` berlatar kuning/amber, `LOW` berlatar netral; `Normal` tidak menampilkan badge agar tampilan bersih).
    - Sub-baris metadata: titik warna + nama proyek, progres checklist (`☑ 1/3`), dan jumlah komentar (`💬 2`).
    - Kolom `Owner`: Avatar inisial + nama panggilan.
    - Kolom `Plan`: *Sparkline* batang posisi jadwal tugas relatif terhadap garis vertikal kecil *Today*.
    - Kolom `Due`: `Due Dec 23` atau teks merah `⚠ 3 days late`.
    - Kolom `Hours`: `<N> h/wk` (misal `20 h/wk`).
    - Kolom Aksi Kanan: Tombol kapsul transisi status 1-klik (`→ Start` untuk *To do*, `✓ Done` untuk *In progress*, `↺ Reopen` untuk *Done*).
- **Mode Tampilan 2: `Board` View (Kanban 3 Kolom):**
  - Kolom: **`○ To do <count>`**, **`● In progress <count>`**, **`⊘ Done <count>`**.
  - Setiap header kolom memiliki tombol `+` untuk membuat tugas baru langsung dengan status kolom tersebut. Jika kolom kosong, tampil kotak *empty state* bertuliskan `Nothing here`.
  - Mendukung pemindahan status baik lewat *drag-and-drop* kartu antar kolom maupun lewat tombol aksi cepat di sudut kanan bawah kartu (`→ Start`, `✓ Done`, `↺ Reopen`).
  - Setiap kartu menampilkan: titik warna & nama proyek, badge prioritas (`HIGH` / `LOW`), judul tugas (dicoret/*strikethrough* bila `Done`), indikator checklist dengan *mini progress bar* berwarna (`☑ 1/3 ▬`), indikator komentar (`💬 2`), avatar pemilik, tanggal tenggat / peringatan merah `⚠ 3 days late` / tanggal selesai `Done · Dec 17`, dan tombol transisi cepat.

---

### Halaman 6: Team — Workload & Overbooked Days (`/team`)
*Referensi: `4. Team workload and overbooked days.jpg`, Video `00:17–00:19`*

- **Header:**
  - Judul `Team`.
  - Subjudul kapasitas tim: `6 people · 120 of 224 h booked this week · Jonas over` (nama anggota yang melebihi kapasitas mingguan/harian disorot merah).
  - Tombol kanan atas: `Manage members` (membuka modal untuk menambah/mengedit anggota tim, peran, dan jam kerja harian `hoursPerDay`).
- **Kartu Utama: `Load, next two weeks` (10-Workday Heatmap):**
  - Subjudul: `Hours booked each day against each person's working day`.
  - Legenda skala warna di kanan atas: `Free` → 4 tingkat kepadatan warna → merah menyala `Over`.
  - **Kolom (10 Hari Kerja):** Menampilkan hari kerja Senin–Jumat untuk 2 minggu ke depan (nama hari `Mon..Fri` dan tanggal angka; tanggal hari ini dilingkari kontras).
  - **Baris (Per Anggota Tim):** Avatar inisial, Nama panggilan, dan label kapasitas harian (`8 h day` atau `6.4 h day`).
  - **Sel Heatmap:**
    - Kosong/redup jika `0 h`.
    - Terisi angka jam terpakai (dibulatkan rapi, misal `4`, `5.6`, `7.2`, `10`, `11`) dengan warna latar proporsional terhadap rasio `booked / hoursPerDay`.
    - **Kondisi Overbooked:** Jika jam pada sel $> \text{hoursPerDay}$ (misal Jonas memiliki `10` atau `11` jam pada `8 h day`), sel berwarna **merah/koral terang**.
  - **Panel Drill-Down Harian Interaktif (Inline Day Inspector):**
    - Jika belum ada sel dipilih, tampil petunjuk: `Pick a day to see the work that fills it.`
    - Saat pengguna mengklik salah satu sel hari milik seorang anggota (misal `Jonas · Tue Dec 22` atau `Maya · Tue Jan 5`):
      - Sel tersebut diberi *focus ring* tegas.
      - Panel rincian muncul di bawah tabel memuat:
        - Avatar + `<Nama> · <Hari, Tanggal>` + ringkasan kapasitas hari itu (`10.4 of 8 h · 2.4 h over` berwarna merah jika *overbooked*, atau `7.2 of 8 h · 0.8 h free` jika masih longgar) + tombol tutup `×`.
        - Daftar tugas yang mengisi hari tersebut, masing-masing menampilkan titik warna proyek, judul tugas, nama proyek & rentang tanggal tugas, serta angka jam harian (`5.6 h`, `4.8 h`) dengan *mini progress bar* proporsional. Mengklik baris tugas akan membuka *Task Detail Drawer* sehingga manajer bisa langsung menggeser jadwal atau mengganti pemilik tugas untuk mengatasi *overbooking*!
- **Grid Kartu Profil Anggota Tim (Bagian Bawah — 3 Kolom):**
  - Menampilkan kartu untuk tiap anggota tim berisi: Avatar besar, Nama Lengkap, Peran (`Studio lead`, `Designer`, dll.), total beban kerja minggu ini dibanding kapasitas mingguan (`17 / 40 h`, atau merah `42 / 40 h` jika berlebih), jumlah tugas terbuka (`3 open tasks`), dan daftar kapsul tugas yang sedang dipegang.

---

### Halaman 7: Settings (`/settings`)
*Referensi: `0. Pages.png`, Navigasi Sidebar*

Halaman pengaturan terstruktur untuk kustomisasi workspace dan preferensi pengguna:
1. **Workspace General:** Mengubah nama studio/workspace (default: `Kode Kilat Digital`), hari awal minggu (Senin), dan jam kerja standar default untuk anggota baru.
2. **Appearance / Theme:** Pilihan eksplisit mode tampilan (**Light**, **Dark**, atau **System**) yang tersinkronisasi dengan tombol *Theme Toggle* di *Top Bar*.
3. **Profile & Active User:** Mengedit nama, email, dan peran pengguna yang sedang masuk, atau berpindah akun anggota dalam mode demo.
4. **Notifications:** Pengaturan *toggle* pengingat untuk tugas terlambat (*overdue tasks*) dan peringatan kapasitas berlebih (*overbooked days*).
5. **Workspace Data (Demo & Portability):**
   - **Export JSON:** Mengunduh seluruh *state* proyek, tugas, dan tim ke file `.json`.
   - **Import JSON / Reset Demo Data:** Mengembalikan seluruh data ke kondisi segar `src/lib/seed.ts` dengan konfirmasi.

---

## 7. Spesifikasi Panel & Modal Interaktif (Shared Overlays)

### 7.1 Task Detail Slide-Over Panel (Drawer Kanan)
*Referensi: Video `00:04–00:06`, `00:14–00:15`*

Terbuka dari sisi kanan layar saat pengguna mengklik tugas mana pun di *Timeline*, *Projects*, *Tasks*, atau *Team*:
- **Header Bar:** Kapsul warna proyek (`Website relaunch`) di kiri; tombol ikon `✎` (buka *Edit Task Modal*), `🗑` (hapus tugas), dan `×` (tutup panel) di kanan.
- **Judul & Klien:** Judul tugas besar (`Wireframes`) dan subjudul nama klien (`Northwind Coffee`).
- **Status Segmented Switcher (Langsung Aktif):** `To do` | `In progress` | `Done` (mengklik langsung memperbarui status dan memunculkan *Undo Toast*).
- **Tabel Atribut Ringkas:**
  - `Owner`: Avatar + Nama Lengkap + Peran (`Jonas Berg · Designer`).
  - `Dates`: Ikon kalender + Rentang tanggal (`Jan 4 – Jan 12`) + subteks durasi & waktu mulai relatif (`9 days · Starts in 5 days`).
  - `Priority`: Kontrol 3-pilihan interaktif (`↑ High` | `= Normal` | `↓ Low`).
  - `Effort`: Ikon jam + beban mingguan (`28 hours a week`) + subteks konversi harian otomatis (`About 5.6 hours a day`).
- **Brief Box:** Kotak deskripsi/catatan konteks tugas.
- **Checklist Sub-tugas:**
  - Header `Checklist` dengan indikator `<done> of <total>` (misal `0 of 4`).
  - Daftar item *checkbox* interaktif (mencentang item langsung memperbarui penghitung checklist di kartu Kanban/List) + input tambah item checklist baru.
- **Comments Thread:**
  - Daftar komentar berurutan kronologis dengan avatar penulis, nama, waktu relatif, isi komentar, serta kolom input untuk mengirim komentar baru.

### 7.2 Create / Edit Task Modal & Live Capacity Checker
*Referensi: Video `00:07–00:13`*

Modal terpusat dengan *backdrop blur* saat mengklik `+ New task`, `+ Add task`, atau ikon `✎` pada tugas:
- **Input Fields:**
  1. `Task name` (teks wajib).
  2. `Brief` (label `optional`, *textarea* multi-baris).
  3. Baris 2 kolom: Dropdown `Project` (dengan titik warna proyek) & Dropdown `Owner` (popover kustom menampilkan avatar, nama lengkap, peran, dan tanda centang `✓`).
  4. Baris 3 kolom penjadwalan:
     - `Starts`: Tombol tanggal (`📅 Jan 4, 2027`) yang membuka **Custom Calendar Date Picker Popover** (grid kalender Senin–Minggu, menyorot tanggal hari ini dengan cincin biru, menyorot seluruh rentang hari durasi tugas dengan blok warna biru muda, serta tombol pintas `Today`). Di bawah input tampil teks pratinjau rentang `Jan 4 – Jan 12`.
     - `Days`: *Numeric stepper* (`−` `9` `+`).
     - `Hours a week`: *Numeric stepper* (`−` `28` `+`, langkah kelipatan 2 atau 1 jam).
  5. Baris 2 kolom status & prioritas:
     - `Status`: `To do` | `In progress` | `Done`.
     - `Priority`: `↑ High` | `= Normal` | `↓ Low`.
- **Live Capacity Impact Banner (Fitur Kunci!):**
  - Tepat di bawah pilihan Status & Priority, terdapat *banner* umpan balik kapasitas *real-time* yang menghitung ulang setiap kali `Owner`, `Starts`, `Days`, atau `Hours a week` berubah:
    - **Jika masih dalam batas kapasitas (Hijau):**
      `✓ Maya would be booked 22 of 40 h over the next 5 workdays. 18 h still free.`
    - **Jika melebihi kapasitas / Overbooked (Merah/Kuning Peringatan):**
      `⚠ Jonas would be booked 44 of 40 h over the next 5 workdays. 4 h overbooked.`
- **Footer Modal:** Tombol `🗑 Delete` di kiri (hanya saat mode Edit), tombol `Cancel` dan `Save changes` di kanan.

---

## 8. Sistem Desain, Tema, & Estetika Visual (Design System)

Berdasarkan seluruh tangkapan layar Dark Mode & Light Mode:

1. **Tipografi:**
   - Menggunakan **Chivo Variable** (`@fontsource-variable/chivo`) secara konsisten.
   - Angka KPI (`13`, `120`, `3/4`, `43%`, angka jam heatmap) menggunakan ukuran besar, *font-weight* tebal (`700–800`), dan `tabular-nums` agar sejajar vertikal dengan presisi tinggi.
2. **Palet Dua Tema (Dual Theme System):**
   - **Dark Mode:**
     - Latar dasar obsidian/charcoal hangat (`#0E0F12` – `#17181D`) dengan *subtle ambient radial mesh glow* (bias hangat kuning-amber dan biru lembut di latar atas).
     - Permukaan kartu (`#191A20` dengan *border* halus `rgba(255,255,255,0.08)`).
     - Kartu aksen utama menggunakan **Warm Amber/Gold** (`#F5C443` / `#F2C037`) dengan teks hitam kontras tajam.
   - **Light Mode:**
     - Latar dasar krem/off-white hangat (`#F6F4EE` – `#FAF9F5`) dengan *subtle pastel mesh gradient* (biru langit lembut, hijau mint tipis, dan krem hangat).
     - Permukaan kartu putih bersih (`#FFFFFF` / `#FBFBF9` dengan *border* lembut `rgba(0,0,0,0.07)`).
     - Kartu aksen utama (`Open tasks`) berbalik menggunakan **Deep Charcoal/Near-Black** (`#18181B`) dengan teks putih agar tetap menjadi jangkar visual (*visual anchor*).
3. **Warna Semantik & Proyek:**
   - **Project Colors:** Amber/Yellow (`#F5B82E`), Blue (`#6CA6FF`), Mint/Green (`#5CC995`), Rose/Pink (`#F48FB1`).
   - **Alert / Overbooked / Late:** Coral Red (`#F06565` / `#E5484D`) untuk sel *overbooked*, badge `late`, dan teks peringatan.
   - **On Track / Safe Capacity:** Emerald Green (`#2E9E6B`).
4. **Bentuk & Sudut (*Border Radius*):**
   - Kartu utama & modal menggunakan sudut membulat lembut (`16px` – `24px`).
   - Tombol aksi, navigasi aktif, filter, dan batang tugas di *timeline* menggunakan bentuk kapsul penuh (*full pill*, `9999px`).

---

## 9. Kebutuhan Non-Fungsional & Kriteria Penerimaan (Acceptance Criteria)

### 9.1 Performa & Interaktivitas
- **Zero-Lag Dragging:** Interaksi menggeser dan mengubah ukuran tugas pada *Timeline* harus berjalan mulus pada `60fps` dengan pembaruan *tooltip* tanggal secara instan.
- **Single Source of Truth:** Seluruh halaman (`Timeline`, `Projects`, `Project Detail`, `Tasks`, `Team`) membaca dari *store* yang sama (`src/lib/store.tsx`). Mengubah jadwal, pemilik, atau jam per minggu pada satu tugas harus langsung memperbarui:
  1. Angka KPI `Booked this week` / `Next 5 workdays`.
  2. Sel angka jam dan status warna *overbooked* pada `Team` heatmap.
  3. Status `On track` / `Late work` serta progres pada `Projects`.
- **Persistensi Lokal & Kemudahan Integrasi API:** Secara *default* perubahan disimpan di `localStorage` browser agar tahan terhadap *refresh* (sesuai pesan pada layar Sign in), namun seluruh aksi dimodularisasi di dalam `src/lib/store.tsx` sehingga dapat dihubungkan langsung ke REST API / Backend eksternal.

### 9.2 Checklist Kriteria Penerimaan (Definition of Done)
- [ ] Ketujuh halaman (`Sign in`, `Timeline`, `Projects`, `Project Detail`, `Tasks`, `Team`, `Settings`) terimplementasi lengkap dan dapat dinavigasi tanpa *broken state*.
- [ ] Toggle `2 weeks` dan `6 weeks` serta filter per anggota berfungsi akurat pada halaman `Timeline`.
- [ ] Batang tugas pada `Timeline` dan `Project Detail -> Plan` dapat di-*drag* untuk pindah tanggal dan di-*resize* dari ujung kiri/kanan untuk ubah durasi, diikuti kemunculan *Undo Toast* yang berfungsi.
- [ ] Halaman `Tasks` mendukung perpindahan tampilan `List` dan `Board`, filter proyek, filter pemilik, filter `Late only`, pengelompokan (`Group`), dan tombol transisi cepat (`Start`, `Done`, `Reopen`).
- [ ] Klik tugas dari halaman mana pun membuka *Task Detail Drawer* yang mendukung perubahan status, prioritas, pencentangan/penambahan item *Checklist*, dan pengiriman *Comments*.
- [ ] Modal `New task` / `Edit task` memiliki pemilih tanggal kalender visual yang menyorot rentang durasi tugas dan menampilkan *Live Capacity Impact Banner* yang akurat bagi pemilik tugas terpilih.
- [ ] Halaman `Team` menampilkan *heatmap* 10 hari kerja ke depan, menyorot sel merah ketika jam harian melebihi kapasitas kerja anggota (`hoursPerDay`), dan menampilkan rincian tugas harian saat sel diklik.
- [ ] Pencarian cepat `Ctrl+K` / `⌘K`, panel notifikasi, pergantian tema Light/Dark, serta tampilan responsif Desktop & Mobile berfungsi dengan baik.
