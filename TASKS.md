# Engineering Implementation Plan & Task Checklist (`TASKS.md`)
**Proyek:** Project Management Dashboard — Project Planning Dashboard

> Dokumen ini berisi rincian daftar tugas (*actionable tasks*) bertahap dari inisialisasi repositori hingga verifikasi akhir, disusun berdasarkan spesifikasi pada [PRD.md](./PRD.md), [TECH_STACK.md](./TECH_STACK.md), dan [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).

---

## Panduan Eksekusi
- Kerjakan fase secara berurutan (**Fase 1 → Fase 6**) karena setiap fase menjadi fondasi bagi fase berikutnya.
- Tandai kotak `[ ]` menjadi `[x]` setelah setiap sub-tugas selesai diimplementasikan dan diverifikasi.
- Pastikan tidak ada *error* kompilasi TypeScript (`npm run typecheck`) sebelum berpindah ke fase berikutnya.

---

## Fase 1: Project Scaffolding & Design System Foundation
*Tujuan: Menyiapkan kerangka proyek Vite 6 + React 19 + TypeScript + Tailwind CSS 4 beserta seluruh token visual Light/Dark Mode.*

- [x] **1.1 Inisialisasi Proyek & Konfigurasi Build**
  - [x] Buat konfigurasi `package.json` dengan React 19, TypeScript 5.7+, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), `lucide-react`, dan `@fontsource-variable/chivo`.
  - [x] Konfigurasikan `tsconfig.json` (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`), `vite.config.ts`, dan `index.html` (judul `Project Management Dashboard — Kode Kilat Digital`, favicon logo Project Management Dashboard, serta skrip inisialisasi `data-theme` anti-flicker).
  - [x] Jalankan instalasi paket dan pastikan `npm run dev` serta `npm run typecheck` berjalan bersih.

- [x] **1.2 Implementasi Design Tokens & Global CSS (`src/index.css`)**
  - [x] Impor `@import "tailwindcss";` dan `@import "@fontsource-variable/chivo";` serta daftarkan `--font-sans: "Chivo Variable", ...` pada blok `@theme`.
  - [x] Definisikan seluruh CSS Custom Properties untuk `[data-theme="light"]` dan `[data-theme="dark"]` (kanvas, floating rail, surface kartu, hero card `#F3C144` / `#18191D`, teks, border, 4 warna identitas proyek, warna status `danger`/`success`, dan 5 level warna heatmap).
  - [x] Buat kelas `.app-backdrop` untuk efek *ambient radial mesh glow* pada Light Mode dan Dark Mode.
  - [x] Buat kelas utilitas `.pattern-hatched` (`repeating-linear-gradient` `-45deg`) untuk indikator tugas/progres berstatus `Done`, aturan `tabular-nums`, dan keyframe transisi untuk drawer, modal, serta toast.

---

## Fase 2: Data Models, Calculation Engines, Seed Data, & Central Store
*Tujuan: Membangun logika inti bisnis (penanggalan hari kerja, kalkulasi beban kapasitas tim, kesehatan proyek) dan pusat state aplikasi.*

- [x] **2.1 Definisi Tipe TypeScript (`src/lib/types.ts`)**
  - [x] Definisikan tipe & interface domain: `TaskStatus`, `TaskPriority`, `ProjectColor`, `Workspace`, `Person`, `Project`, `ChecklistItem`, `TaskComment`, `Task`, dan `NotificationItem`.
  - [x] Definisikan tipe UI & navigasi: `ThemeMode`, `PageRoute` (`signin` | `timeline` | `projects` | `project` | `tasks` | `team` | `settings`), `TaskFilterState`, dan `UndoToastState`.

- [x] **2.2 Utilitas Kalender & Hari Kerja (`src/lib/dates.ts`)**
  - [x] Buat fungsi murni manipulasi ISO Date (`YYYY-MM-DD`) bebas bug zona waktu: `addDays`, `diffDays`, `getEndDate(startDate, durationDays)`, `isWeekend`, dan `getNextWorkdays(fromDate, count)`.
  - [x] Buat pembangkit kolom tanggal untuk **2-Week Timeline** (14 hari) dan **6-Week Timeline** (42 hari) lengkap dengan pengelompokan label awal minggu (`Dec 14`, `Dec 21`, dst.).
  - [x] Buat pemformat tanggal ramah-baca (`Dec 14 – Jan 24`, `Due Dec 23`, `3 days late`, `Starts in 5 days`).

- [x] **2.3 Engine Kapasitas Tim & Metrik Proyek (`src/lib/capacity.ts`)**
  - [x] Implementasikan konversi beban harian tugas: `dailyHours = task.hoursPerWeek / 5` pada hari kerja (Senin–Jumat) dalam rentang `startDate..endDate` untuk tugas aktif (`status !== 'done'`).
  - [x] Implementasikan kalkulator beban harian per anggota (`getPersonDayLoad(person, date, tasks)`) beserta daftar tugas penyusun hari tersebut dan status *overbooked* (`booked > person.hoursPerDay`).
  - [x] Implementasikan agregator mingguan studio (`getTeamWeekSummary`) untuk menghitung total jam terpakai vs kapasitas tim (`224 h`), data grafik batang 5 hari kerja, garis ambang kapasitas harian (`45 h a day`), dan persentase utilisasi.
  - [x] Implementasikan kalkulator *Live Capacity Impact* untuk modal tugas (`calculateOwnerBookingPreview`) yang menghitung proyeksi jam kerja pemilik tugas selama 5 hari kerja ke depan beserta sisa jam kosong atau kelebihan jam (*overbooked*).
  - [x] Implementasikan kalkulator kesehatan proyek (`getProjectStats`): persentase progres, rincian jumlah `done / in_progress / todo`, deteksi `On track` vs `Late work` (jumlah tugas *late*), dan pemilih proyek `Next to ship`.

- [x] **2.4 Dataset Awal Kode Kilat Digital (`src/lib/seed.ts`)**
  - [x] Masukkan data workspace `Kode Kilat Digital` dan 6 anggota tim (`Maya Okafor 8h`, `Jonas Berg 8h`, `Priya Raman 8h`, `Tomás Ruiz 6.4h`, `Aiko Sato 6.4h`, `Dev Malhotra 8h`) dengan warna pastel avatar yang sesuai spesifikasi.
  - [x] Masukkan 4 proyek aktif (*Website relaunch — Northwind Coffee*, *Booking app — Halvorsen Clinic*, *Brand refresh — Tidewater Credit Union*, *Spring campaign — Okra Market*).
  - [x] Masukkan seluruh ~15 sampel tugas lintas proyek (termasuk `Discovery`, `Wireframes`, `Visual design`, `Build`, `Launch`, `Patient flow`, `Booking API`, `iOS screens`, `Testing`, `Audit`, `Logo routes`, `Guidelines`, `Copy` yang berstatus *late*, `Shoot`, `Social posts`) lengkap dengan *brief*, *checklist items*, *comments*, serta skenario hari *overbooked* milik Jonas agar seluruh fitur langsung teruji nyata.

- [x] **2.5 State Store Terpusat & Persistensi (`src/lib/store.tsx`)**
  - [x] Implementasikan React Context + `useReducer` dengan hidrasi awal dari `localStorage` (fallback ke `seed.ts`).
  - [x] Implementasikan seluruh *actions*: autentikasi (`signIn`, `signOut`, `switchUser`), navigasi rute (`navigate`), pergantian tema (`toggleTheme`, `setTheme`), mutasi jadwal *timeline* (`rescheduleTask`), perubahan status/prioritas cepat, CRUD `Task`, CRUD `Checklist` & `Comment`, CRUD `Project`, pengelolaan `People`, serta `exportJson`, `importJson`, dan `resetDemoData`.
  - [x] Implementasikan mekanisme **1-Click Undo Stack**: simpan *snapshot* sebelum mutasi tugas, tampilkan pesan toast (`Wireframes now runs Jan 4 – Jan 12`, `Wireframes moved to In progress`, dll.), dan pulihkan state saat `undo()` dipanggil.

---

## Fase 3: Global App Shell & Shared Navigation Components
*Tujuan: Membangun kerangka navigasi utama yang membungkus seluruh halaman terautentikasi.*

- [x] **3.1 Floating Left Navigation Rail (`src/components/rail.tsx`)**
  - [x] Bangun sidebar mengambang (`244px`, `border-radius: 24px`, margin `12px`) berisi logo Project Management Dashboard + `Kode Kilat Digital`.
  - [x] Buat 5 item menu utama (`Timeline`, `Projects`, `Tasks`, `Team`, `Settings`) dengan *active pill state*.
  - [x] Buat daftar pintasan `Projects` dengan tombol `+` (buka modal proyek baru), titik warna tiap proyek, dan *badge* merah penghitung tugas terlambat (`1`).
  - [x] Bangun kartu widget `Next to ship` dengan *SVG circular progress ring*, nama proyek terdekat, tanggal rilis, dan sisa hari.
  - [x] Bangun footer profil pengguna aktif (`Maya Okafor · Studio lead`) dengan *popover* untuk berganti akun anggota tim atau *Sign out*, serta mode *drawer* responsif untuk layar mobile.

- [x] **3.2 Top Bar & Notification Popover (`src/components/topbar.tsx`)**
  - [x] Bangun tombol pemicu pencarian global `🔍 Search or run a command` dengan label `Ctrl K` / `⌘K`.
  - [x] Bangun tombol lonceng notifikasi dengan *badge* merah jumlah *unread* dan *popover* daftar notifikasi interaktif (klik item membuka tugas/halaman terkait + tombol *Mark all read*).
  - [x] Bangun tombol *Theme Toggle* (ikon Sun/Moon) dan tombol kapsul utama `+ New task`.

- [x] **3.3 Command Palette (`src/components/command-palette.tsx`) & Undo Toast (`src/components/toast.tsx`)**
  - [x] Implementasikan modal `Command Palette` yang merespons `Ctrl+K` / `⌘K` dan `Escape`, mendukung pencarian *fuzzy/substring* instan atas tugas, proyek, anggota tim, serta perintah cepat (*New task*, *New project*, *Switch theme*, *Go to page*) menggunakan navigasi keyboard (`↑`, `↓`, `Enter`).
  - [x] Implementasikan kapsul `Undo Toast` melayang di bagian tengah-bawah dengan timer *auto-dismiss* 5 detik (tertahan saat *hover*) dan tombol `Undo`.

---

## Fase 4: Interactive Drawers, Modals, & Custom Date Picker
*Tujuan: Membangun seluruh overlay pengelolaan tugas, proyek, dan anggota tim.*

- [x] **4.1 Slide-Over Task Detail Panel (`src/components/task-panel.tsx`)**
  - [x] Bangun panel geser kanan (`420px`) dengan kapsul warna proyek, tombol `Edit (✎)`, `Delete (🗑)`, dan `Close (×)`.
  - [x] Implementasikan *3-way Segmented Control* interaktif untuk **Status** (`To do`, `In progress`, `Done`) dan **Priority** (`↑ High`, `= Normal`, `↓ Low`).
  - [x] Tampilkan baris metadata `Owner` (avatar + nama + peran), `Dates` (rentang tanggal + durasi + relatif mulai/tenggat), `Effort` (`<N> hours a week · About <N/5> hours a day`), dan kotak `Brief`.
  - [x] Implementasikan bagian **Checklist** (`<done> of <total>`, toggle centang item, tambah item baru, hapus item) dan **Comments** (daftar komentar + form kirim komentar baru sebagai pengguna aktif).

- [x] **4.2 Custom Range Calendar Date Picker (`src/components/date-picker.tsx`)**
  - [x] Bangun *popover* kalender (grid Senin–Minggu) yang menampilkan 2 bulan berurutan atau navigasi bulan.
  - [x] Sorot tanggal hari ini (*Today*) dengan cincin tegas, sorot tanggal mulai terpilih, dan beri blok latar biru lembut pada seluruh rentang `durationDays` tugas (`Starts` hingga `Ends`). Tambahkan tombol pintas `Today`.

- [x] **4.3 Create / Edit Task Modal (`src/components/task-modal.tsx`)**
  - [x] Bangun form modal lengkap: `Task name`, `Brief (optional)`, custom dropdown `Project` (dengan titik warna), dan custom popover `Owner` (menampilkan avatar, nama lengkap, peran, dan centang `✓`).
  - [x] Bangun baris kontrol jadwal & beban: pemilih tanggal `Starts` (terhubung ke `date-picker.tsx` + label pratinjau rentang di bawahnya), *stepper* `Days` (`− / +`), dan *stepper* `Hours a week` (`− / +`).
  - [x] Tambahkan pemilih `Status` dan `Priority`.
  - [x] Pasang **Live Capacity Impact Banner** yang bereaksi *real-time* menampilkan status hijau (`✓ <Name> would be booked X of Y h over the next 5 workdays. Z h still free.`) atau peringatan merah ketika *overbooked*.
  - [x] Lengkapi tombol `Delete` (mode edit), `Cancel`, dan `Save changes` beserta validasi input.

- [x] **4.4 Project Modal & Team Management Modal**
  - [x] Bangun `src/components/project-modal.tsx` untuk menambah/mengedit proyek (nama proyek, klien, pilihan warna aksen, project lead, tanggal mulai, dan tanggal rilis `shipDate`).
  - [x] Bangun `src/components/team-modal.tsx` untuk menambah/mengedit anggota tim (nama, email, peran, warna avatar, dan kapasitas kerja harian `hoursPerDay`, misal `8` atau `6.4`).

---

## Fase 5: Implementasi 7 Halaman Utama (Pages)
*Tujuan: Membangun ketujuh layar aplikasi sesuai tata letak, visual, dan interaksi di folder referensi.*

- [x] **5.1 Halaman 1 — Sign In (`src/components/signin.tsx`)**
  - [x] Bangun layout 2 kolom di atas latar gelap dengan *ambient radial glow*.
  - [x] Kolom kiri: kartu login `Project Management Dashboard · Kode Kilat Digital`, `Welcome back`, input email (`maya@kodekilat.digital`) & password, tombol kapsul `Sign in →`, tumpukan 6 avatar (`6 people plan here`), dan catatan demo workspace.
  - [x] Kolom kanan: kartu pratinjau kuning/amber `Open tasks` (angka besar, badge `late`, 3 tugas teratas, *segmented hatched bar*) dan kartu gelap `This month` (4 baris proyek dengan garis vertikal *Today* dan kapsul tugas aktif).

- [x] **5.2 Halaman 2 — Timeline / Home Dashboard (`src/pages/timeline.tsx`)**
  - [x] Bangun header sapaan dinamis (`Good morning/afternoon/evening, <FirstName>`), subjudul ringkasan hari ini, kapsul avatar `6 people`, dan *switcher* **`2 weeks` | `6 weeks`**.
  - [x] Bangun **3 Kartu KPI Mingguan**:
    1. Kartu Hero `Open tasks` (daftar 3 tugas mendesak yang bisa diklik + *segmented progress bar* + legenda `done / in progress / to do`).
    2. Kartu `Booked this week` / `Next 5 workdays` (`<booked> / 224 h`, garis putus-putus `45 h a day`, grafik batang 5 hari kerja yang reaktif *real-time*, persentase utilisasi, & tautan `↗` ke `Team`).
    3. Kartu `Projects on track` (`<onTrack> / <total>`, daftar progres semua proyek dengan sorotan merah bagi proyek yang memiliki tugas terlambat, & tautan `↗` ke `Projects`).
  - [x] Bangun **Interactive Draggable Gantt Timeline**:
    - [x] Header filter kapsul anggota (`Everyone` + tiap anggota tim) dan header kalender (minggu, tanggal harian, penanda kolom akhir pekan, serta garis vertikal penuh **Today** dengan kapsul tanggal).
    - [x] Pengelompokan baris per Proyek (baris induk proyek dengan pita `<done>/<total> done · <days> days` dan berlian milestone `◆` pada `shipDate`, diikuti baris anak tugas).
    - [x] Implementasikan **Pointer Drag & Edge Resize**: geser tengah batang (`grab`) untuk menjadwalkan ulang dan tarik tepi kiri/kanan (`ew-resize`) untuk mengubah durasi hari, lengkap dengan *floating dark tooltip* tanggal *live* selama digeser dan pemicu *Undo Toast* saat dilepas.

- [x] **5.3 Halaman 3 — Projects Portfolio (`src/pages/projects.tsx`)**
  - [x] Bangun header ringkasan portofolio, filter kapsul (`All`, `On track`, `Late work`), dan tombol `+ New project`.
  - [x] Bangun grid 2 kolom **Project Cards**: badge nama klien berwarna, badge kesehatan (`On track` / `⚠ N late`), judul proyek (klik ke Project Detail), persentase besar + *segmented hatched bar*, **mini timeline strip** internal dengan garis *Today*, pratinjau 3 tugas teratas, serta footer avatar tim + `Lead` + rentang tanggal + tombol bulat `+` tambah tugas.

- [x] **5.4 Halaman 4 — Single Project Detail (`src/pages/project.tsx`)**
  - [x] Bangun navigasi `← All projects`, badge klien, judul proyek, info Lead & rentang tanggal, kapsul `<N> on it`, tombol `Edit`, dan tombol `+ Add task`.
  - [x] Bangun 3 Kartu KPI Proyek (`Progress` beraksen warna proyek, `Booked this week`, dan `Ships` beserta hitung mundur sisa hari).
  - [x] Pasang komponen timeline proyek (`Plan`) yang mendukung *drag/resize* tugas proyek tersebut beserta penanda `Ships <Date> ◆`.
  - [x] Bangun grid bawah 2 kolom: kartu daftar **Tasks** proyek (dengan tombol `+ Add`) dan kartu **People** yang menampilkan alokasi jam mingguan tiap anggota pada proyek ini.

- [x] **5.5 Halaman 5 — Tasks List & Kanban Board (`src/pages/tasks.tsx`)**
  - [x] Bangun header penghitung tugas terbuka & terlambat, *switcher* **`☰ List` | `▥ Board`**, serta bilah filter lengkap (kapsul proyek, dropdown pemilik `Everyone ▾`, toggle `⚠ Late only`, dropdown `Group: Status ▾` untuk List, dan tombol `× Clear filters`).
  - [x] Bangun **List View**: tabel terkelompok dengan pengurutan kolom `Due ↑/↓`, lingkaran cek status, badge `HIGH`/`LOW`, indikator checklist & komentar, kolom `Owner`, kolom **mini `Plan` sparkline** terhadap garis *Today*, kolom `Hours` (`h/wk`), dan tombol aksi 1-klik (`→ Start`, `✓ Done`, `↺ Reopen`).
  - [x] Bangun **Board View (Kanban)**: 3 kolom (`To do`, `In progress`, `Done`) dengan tombol `+` per kolom, *empty state* `Nothing here`, kartu tugas kaya informasi (strikethrough saat `Done`, mini checklist progress bar), tombol transisi cepat, serta dukungan *drag-and-drop* kartu antar kolom.

- [x] **5.6 Halaman 6 — Team Workload & Overbooked Days (`src/pages/team.tsx`)**
  - [x] Bangun header ringkasan beban tim minggu ini (dengan peringatan merah jika ada anggota yang *overbooked*, misal `Jonas over`) dan tombol `Manage members`.
  - [x] Bangun matriks **`Load, next two weeks` (10-Workday Heatmap)** lengkap dengan legenda 5-tingkat warna (`Free` → `Over`), baris anggota beserta kapasitas hariannya (`8 h day` / `6.4 h day`), dan sel angka jam terpakai yang otomatis berwarna merah koral saat melebihi kapasitas harian.
  - [x] Bangun **Inline Day Drill-Down Panel**: saat sebuah sel hari diklik, tampilkan cincin aktif pada sel dan buka kartu rincian di bawah matriks yang memuat `<Nama> · <Tanggal>`, status selisih jam (`2.4 h over` atau `0.8 h free`), serta daftar tugas penyumbang jam pada hari tersebut (klik tugas membuka *Task Detail Drawer*).
  - [x] Bangun grid bawah 3 kolom **Team Member Cards** yang menampilkan beban mingguan (`<booked> / <weeklyCap> h`), jumlah tugas terbuka, dan kapsul tugas aktif masing-masing anggota.

- [x] **5.7 Halaman 7 — Settings (`src/pages/settings.tsx`)**
  - [x] Bangun form pengaturan nama workspace & jam kerja default.
  - [x] Bangun pemilih tema visual (`Light`, `Dark`, `System`) dan pengalih profil pengguna aktif.
  - [x] Bangun pengaturan preferensi notifikasi serta panel manajemen data (**Export Workspace JSON**, **Import JSON**, dan **Reset to Default Demo Data**).

---

## Fase 6: Polish, Responsivitas, & Quality Assurance (QA)
*Tujuan: Memastikan kualitas interaksi 60fps, paritas Light/Dark Mode, responsivitas mobile, dan kesiapan produksi.*

- [x] **6.1 Audit Reaktivitas Silang (*Cross-View Sync Check*)**
  - [x] Verifikasi bahwa menggeser batang tugas di `Timeline` atau mengubah pemilik/jam di `Edit Task Modal` secara seketika memperbarui: (1) grafik `Booked this week`, (2) warna & angka sel `Team Heatmap`, (3) status `Late` proyek, dan (4) dapat dibatalkan utuh lewat tombol `Undo` pada toast.

- [x] **6.2 Audit Responsivitas (`Desktop & Phone`) & Aksesibilitas**
  - [x] Uji tampilan layar sempit (`375px` – `768px`): pastikan *navigation drawer* mobile berfungsi, kolom nama kiri pada *Timeline* dan *Team Heatmap* tetap *sticky* saat digeser horizontal, serta modal dan *task drawer* nyaman digunakan di layar ponsel.
  - [x] Verifikasi seluruh pintasan keyboard (`Ctrl+K` / `⌘K`, `Escape`, navigasi `Tab` / `:focus-visible`) dan dukungan `prefers-reduced-motion`.

- [x] **6.3 Audit Paritas Tema & Validasi Build Produksi**
  - [x] Periksa kontras seluruh halaman dan modal pada **Dark Mode** maupun **Light Mode** sesuai [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).
  - [x] Jalankan `npm run typecheck`, `npm run lint`, dan `npm run build` hingga lulus 100% tanpa *error* maupun *warning*.
