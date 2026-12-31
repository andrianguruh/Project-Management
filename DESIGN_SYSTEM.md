# Design System Specification (`DESIGN_SYSTEM.md`)
**Proyek:** Project Management Dashboard — Project Planning Dashboard

> Dokumen ini menerjemahkan seluruh detail visual, token warna (Dark & Light Mode), tipografi, geometri komponen, pola arsir (*patterns*), dan aturan animasi (*motion*) dari gambar referensi (`1`–`8`) serta video demo ke dalam standar implementasi UI yang presisi.

---

## 1. Filosofi & Arah Estetika (Design Direction)

Project Management Dashboard dirancang dengan karakter **"Warm Editorial Studio Utility"** — memadukan ketajaman data *resource planning* dengan kehangatan visual ala studio desain modern (*Kode Kilat Digital*):

1. **Warmth Over Sterile SaaS:** Alih-alih abu-abu kebiruan dingin khas *dashboard* korporat, Light Mode menggunakan kanvas krem kertas hangat (*warm alabaster*) dan Dark Mode menggunakan *obsidian/charcoal* hangat dengan pendaran cahaya latar (*ambient radial mesh glow*).
2. **One Anchor Hero Card Per Screen:** Setiap halaman ikhtisar memiliki satu kartu jangkar kontras tinggi (*Open tasks* pada Timeline/Sign-in, *Progress* pada Project Detail) yang langsung menarik fokus mata ke prioritas utama hari ini.
3. **Tactile Pill Geometry:** Seluruh elemen yang dapat dimanipulasi atau dipilih — tombol utama, item navigasi aktif, filter, *badge*, dan batang tugas di *timeline* — menggunakan bentuk **kapsul penuh (`9999px`)** sehingga terasa organik dan ramah untuk di-*drag*.
4. **Information Clarity Without Clutter:** Prioritas `Normal` tidak diberi *badge* agar hanya `HIGH` dan `LOW` yang menonjol; sel *heatmap* bernilai `0 h` dibiarkan kosong tenang sehingga mata langsung menangkap sel padat dan sel merah *overbooked*.

---

## 2. Sistem Warna & Token Tema (`src/index.css`)

Aplikasi mendukung **Light Mode** dan **Dark Mode** dengan paritas kontras penuh melalui atribut `[data-theme="light"]` dan `[data-theme="dark"]` pada elemen `<html>`.

### 2.1 Surface, Text, & Border Tokens

| Token CSS | Light Mode | Dark Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F5F3EC` | `#0E0F13` | Latar dasar aplikasi di balik *sidebar* & kartu |
| `--bg-rail` | `#FAF8F2` | `#1A1916` | Permukaan panel navigasi kiri (*floating sidebar*) |
| `--bg-surface` | `#FFFFFF` | `#16171C` | Permukaan kartu utama (*KPI cards, Timeline, Board columns*) |
| `--bg-surface-subtle` | `#F4F2EB` | `#1E2027` | Kartu dalam (*task cards*, input latar, baris *hover*) |
| `--bg-surface-elevated` | `#FFFFFF` | `#23252E` | Modal, *Slide-over Drawer*, *Date Picker*, & *Dropdown Popover* |
| `--bg-hero-card` | `#18191D` | `#F3C144` | Kartu jangkar `Open tasks` (Hitam pekat di Light; Kuning Amber di Dark) |
| `--text-hero-card` | `#FAFAF9` | `#151411` | Teks utama di dalam kartu jangkar `Open tasks` |
| `--bg-hero-row` | `#26282E` | `rgba(20, 19, 16, 0.08)` | Baris item tugas di dalam kartu jangkar `Open tasks` |
| `--bg-pill-active` | `#151619` | `#F4F4F2` | Latar navigasi aktif, filter aktif, & tombol utama (`+ New task`) |
| `--text-pill-active` | `#FFFFFF` | `#121316` | Teks di atas tombol utama / kapsul aktif |
| `--text-primary` | `#151619` | `#F3F3F1` | Judul halaman, angka KPI, judul tugas |
| `--text-secondary` | `#5C5E66` | `#A0A2AB` | Subjudul, nama klien, metadata tanggal & jam |
| `--text-muted` | `#8B8D96` | `#6C6E78` | Label kolom tabel, angka kalender non-aktif, placeholder |
| `--border-subtle` | `rgba(20, 20, 20, 0.07)` | `rgba(255, 255, 255, 0.08)` | Garis tepi kartu, pemisah baris tabel, & garis grid kalender |
| `--border-strong` | `rgba(20, 20, 20, 0.16)` | `rgba(255, 255, 255, 0.18)` | Garis tepi kontrol *hover*, tombol sekunder, & cincin fokus |

### 2.2 Ambient Background Mesh Glow
Kedua tema menggunakan pendaran gradasi radial lembut di belakang konten utama (`background-attachment: fixed` atau pseudo-element `::before`):

```css
/* Dark Mode Ambient Glow */
[data-theme="dark"] .app-backdrop {
  background-color: var(--bg-canvas);
  background-image:
    radial-gradient(650px circle at 24% 6%, rgba(243, 193, 68, 0.14), transparent 70%),
    radial-gradient(700px circle at 92% 10%, rgba(88, 136, 235, 0.14), transparent 70%),
    radial-gradient(600px circle at 60% 95%, rgba(74, 185, 132, 0.08), transparent 75%);
}

/* Light Mode Ambient Glow */
[data-theme="light"] .app-backdrop {
  background-color: var(--bg-canvas);
  background-image:
    radial-gradient(650px circle at 25% 5%, rgba(248, 212, 118, 0.22), transparent 70%),
    radial-gradient(750px circle at 94% 8%, rgba(147, 197, 253, 0.38), transparent 70%),
    radial-gradient(650px circle at 58% 96%, rgba(167, 243, 208, 0.28), transparent 75%);
}
```

### 2.3 Palet Warna Proyek & Klien (Project Accent Palette)
Setiap proyek memiliki satu token warna identitas yang dipakai secara konsisten pada titik indikator, kapsul nama klien, batang *Timeline*, dan *mini progress bar*:

| Nama Token | Contoh Proyek | Solid Accent | Soft Fill (Light Mode) | Soft Fill (Dark Mode) | Text on Solid / Pill |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **`amber`** | *Website relaunch (Northwind Coffee)* | `#F2B830` | `#FCE9B5` | `rgba(242, 184, 48, 0.16)` | `#1A160B` |
| **`blue`** | *Booking app (Halvorsen Clinic)* | `#68A3FF` | `#D9E8FF` | `rgba(104, 163, 255, 0.18)` | `#0F1D35` |
| **`green`** | *Brand refresh (Tidewater Credit Union)* | `#58C794` | `#D2F4E3` | `rgba(88, 199, 148, 0.18)` | `#0D261B` |
| **`pink`** | *Spring campaign (Okra Market)* | `#F28BB0` | `#FADCE7` | `rgba(242, 139, 176, 0.18)` | `#2D101B` |

### 2.4 Warna Semantik Status, Prioritas, & Kapasitas Heatmap

| Konteks Semantik | Light Mode | Dark Mode | Catatan Visual |
| :--- | :--- | :--- | :--- |
| **Danger / Late / Overbooked** | Bg `#FEE2E2`, Solid `#E24A4A`, Text `#B91C1C` | Bg `rgba(240, 98, 98, 0.18)`, Solid `#F06262`, Text `#FF8585` | Digunakan untuk badge `⚠ 1 late`, `3 days late`, teks `Jonas over`, & sel heatmap *overbooked* |
| **Success / On Track / Free Cap** | Bg `#DCFCE7`, Solid `#259C68`, Text `#166534` | Bg `rgba(52, 199, 133, 0.18)`, Solid `#34C785`, Text `#6EE7B0` | Digunakan untuk badge `On track`, tombol `✓ Done`, & *banner* kapasitas aman di modal |
| **Priority `HIGH`** | Bg `#FDE68A`, Text `#78350F` | Bg `rgba(243, 193, 68, 0.20)`, Text `#F6C956` | Huruf kapital `HIGH` (`10.5px`, `font-weight: 700`) |
| **Priority `LOW`** | Bg `#EBE9E1`, Text `#5C5E66` | Bg `rgba(255, 255, 255, 0.08)`, Text `#A0A2AB` | Huruf kapital `LOW` (`10.5px`, `font-weight: 700`) |

#### Skala 5-Tingkat Heatmap Kapasitas (`Team -> Load, next two weeks`)
Berdasarkan perbandingan visual langsung pada gambar `4. Team workload` (Dark) dan video `00:17–00:19` (Light):
1. **Level 0 — `Free` (`0 h`):** Kotak kosong halus (`#EFEDE5` di Light; `rgba(255,255,255,0.025)` di Dark), tanpa angka teks.
2. **Level 1 — Ringan (`1% – 45%` hari kerja, misal `1.6 h – 3.2 h`):** Abu-abu lembut (`#E2E1DA` di Light; `#282C35` di Dark).
3. **Level 2 — Sedang (`46% – 75%` hari kerja, misal `4 h – 5.6 h`):** Abu-abu medium/slate (`#C8C7C0` di Light; `#363E4D` di Dark).
4. **Level 3 — Penuh Optimal (`76% – 100%` hari kerja, misal `6 h` pada `6.4 h day` atau `7.2 h – 8 h` pada `8 h day`):**
   - **Dark Mode:** Biru langit cerah `#7FB3FF` dengan teks gelap `#101826`.
   - **Light Mode:** Charcoal pekat `#3E4046` dengan teks putih `#FFFFFF`.
5. **Level 4 — `Over` (`> 100%` kapasitas harian, misal `10 h`, `11 h` pada `8 h day`):** Merah koral tegas `#F26666` (Dark) / `#E85454` (Light) dengan teks kontras tebal.

---

## 3. Sistem Tipografi

- **Font Family:** `"Chivo Variable", ui-sans-serif, system-ui, -apple-system, sans-serif` (`@fontsource-variable/chivo`).
- **Fitur OpenType Wajib:** `font-variant-numeric: tabular-nums` pada setiap angka KPI, jam kapasitas, tanggal kalender, penghitung tugas, dan *badge* waktu.

### Skala Tipografi (Type Scale)

| Peran Tipografi | Ukuran (`rem` / `px`) | Ketebalan (`weight`) | Line Height | Letter Spacing | Contoh Penggunaan |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **KPI Hero Metric** | `2.75rem` (`44px`) | `800` | `1.0` | `-0.03em` | Angka besar `13`, `120`, `3`, `43%`, `Jan 18` |
| **Page Title / Greeting** | `2rem` (`32px`) | `800` | `1.15` | `-0.025em` | `Good evening, Maya`, `Projects`, `Tasks`, `Team` |
| **Card / Modal Title** | `1.25rem` (`20px`) | `700` | `1.25` | `-0.015em` | `Spring campaign`, `Timeline`, `Load, next two weeks`, `Edit task` |
| **Task / Row Heading** | `0.9375rem` (`15px`) | `700` | `1.35` | `-0.01em` | Nama proyek di grup timeline, judul kartu tugas Kanban (`Wireframes`) |
| **Body & Control Label** | `0.875rem` (`14px`) | `500` – `600` | `1.45` | `0` | Menu navigasi, isi brief tugas, tombol kapsul, dropdown |
| **Meta & Secondary** | `0.8125rem` (`13px`) | `400` – `500` | `1.4` | `0` | Subjudul tanggal, `54% of the team's week`, `Due Dec 23`, `8 h day` |
| **Micro Badge & Axis** | `0.6875rem` (`11px`) | `600` – `700` | `1.2` | `+0.03em` | `HIGH`, `LOW`, `Ctrl K`, angka tanggal `14 15 16...` pada header timeline |

---

## 4. Tata Letak, Grid, & Geometri Ruang (Layout & Spacing)

### 4.1 Arsitektur App Shell
1. **Floating Left Navigation Rail:**
   - Lebar tetap di Desktop: `244px`.
   - Tidak menempel kaku ke tepi viewport, melainkan berbentuk **panel mengambang membulat** dengan jarak luar `12px` (`margin: 12px 0 12px 12px`), `border-radius: 24px`, dan tinggi `calc(100dvh - 24px)` (`position: sticky; top: 12px`).
2. **Top Bar:**
   - Tinggi `60px`, sejajar horizontal dengan area konten utama (`padding: 12px 28px 0 28px`).
   - Kiri: Input kapsul `Search or run a command` (`width: 360px`, `height: 40px`).
   - Kanan: Deretan kontrol berjarak `8px` (`Notification Bell` bulat `40×40px`, `Theme Toggle` bulat `40×40px`, dan CTA `+ New task` kapsul tinggi `40px`).
3. **Main Content Container:**
   - `padding: 20px 28px 40px 28px`, lebar fleksibel mengikuti sisa layar (`min-width: 0` agar grid/timeline di dalamnya dapat digulir horizontal dengan aman).
   - Jarak antar bagian vertikal (*section spacing*): `18px` – `20px`.
   - Jarak antar kartu dalam grid (*grid gap*): `16px`.

### 4.2 Breakpoints Responsif (`Desktop and Phone`)
- **Desktop (`>= 1024px`):** Floating Rail selalu tampil; KPI Summary 3 kolom (`1.15fr 1fr 1fr`); Portfolio Projects 2 kolom; Kanban Board 3 kolom berdampingan.
- **Tablet (`768px – 1023px`):** Rail dapat dilipat menjadi tombol menu (*drawer overlay*); KPI Summary menjadi 2+1 kolom; Projects 2 kolom.
- **Phone (`< 768px`):** Header mobile kompak dengan tombol *drawer* navigasi; KPI Summary & Projects bertumpuk 1 kolom; *Timeline* dan *Team Heatmap* mendukung geser horizontal (*touch scroll*) dengan kolom label kiri tetap menempel (`position: sticky; left: 0`).

### 4.3 Token Border Radius
- `--radius-panel`: `24px` (Floating Sidebar Rail, Kartu besar Timeline/Team, Modal, Slide-over Drawer)
- `--radius-card`: `20px` (Kartu KPI, Kartu Proyek, Kolom Kanban Board)
- `--radius-subcard`: `14px` (Kartu tugas di dalam Kanban Board, sel rincian drill-down Team, kotak input textarea)
- `--radius-cell`: `10px` (Sel jam pada Team Heatmap, tombol tanggal pada Date Picker)
- `--radius-pill`: `9999px` (Navigasi aktif, seluruh tombol CTA, filter, badge, avatar, & batang tugas Timeline)

---

## 5. Anatomi Komponen Khas (Signature Components)

### 5.1 Pola Arsir Tugas Selesai (*Hatched Diagonal Stripe Pattern*)
Ciri khas visual Project Management Dashboard untuk merepresentasikan porsi pekerjaan yang sudah **`Done`** (baik pada *segmented progress bar* maupun pada batang tugas selesai seperti `Patient flow` di Timeline) adalah motif arsir garis miring `-45deg`:

```css
.pattern-hatched {
  background-image: repeating-linear-gradient(
    -45deg,
    currentColor 0px,
    currentColor 2px,
    transparent 2px,
    transparent 6px
  );
}
```

### 5.2 Tiga State Visual Batang Tugas pada Timeline
1. **`In progress` (Sedang Dikerjakan):** Latar warna solid penuh sesuai warna proyek (`#F2B830` untuk *Discovery*), teks hitam tebal, avatar inisial berlatar terang di sisi kiri dalam kapsul (`height: 34px`, `border-radius: 9999px`).
2. **`To do` (Terjadwal / Belum Dimulai):** Latar *soft tint* transparan warna proyek dengan *border* tegas `1.5px solid <projectColor>`, teks berwarna aksen proyek (di Dark Mode) atau teks gelap tajam di atas *pastel fill* (di Light Mode).
3. **`Done` (Selesai):** Latar berpola `.pattern-hatched` dengan opasitas lembut warna proyek, menandakan pekerjaan telah tuntas tanpa mendominasi fokus mata.
4. **Baris Ringkasan Proyek & Milestone:** Pita horizontal tipis (`height: 24px`) membentang dari awal hingga `shipDate` proyek, memuat teks `<done>/<total> done · <days> days`, dan diakhiri bangun **berlian (`◆`)** yang diputar `45deg` tepat pada kolom tanggal rilis.
5. **Garis Vertikal `Today`:** Garis vertikal `1.5px` kontras tinggi yang menembus seluruh tinggi tabel *timeline*, dengan kepala kapsul bulat berisi angka tanggal hari ini (`20` atau `30`).

### 5.3 Avatar Inisial Anggota Tim
Setiap anggota memiliki warna latar pastel tetap agar mudah dikenali dalam sekali pandang tanpa membaca nama:
- **MO (Maya):** Warm Peach / Apricot (`#FAD6B8`, teks `#4A2508`)
- **JB (Jonas):** Soft Periwinkle Blue (`#D4E4FF`, teks `#132E5C`)
- **PR (Priya):** Soft Mint Green (`#CBEFD9`, teks `#114227`)
- **TR (Tomás):** Soft Butter Yellow (`#FBE8A6`, teks `#4D3800`)
- **AS (Aiko):** Soft Blossom Pink (`#FAD4E2`, teks `#591530`)
- **DM (Dev):** Neutral Warm Stone (`#E4E2DC`, teks `#27272A`)
- **Ukuran Standar:** `22px` (di dalam batang *timeline*), `26px` (kartu tugas & tumpukan avatar), `34px` (baris Team & drawer), `42px` (kartu profil anggota). Pada tumpukan avatar (*avatar stack*), gunakan `margin-left: -6px` dan `box-shadow: 0 0 0 2px var(--bg-surface)`.

### 5.4 Slide-Over Task Panel, Edit Modal, & Floating Undo Toast
- **Slide-Over Task Panel:** Mengambang di sisi kanan (`width: 420px`, `margin: 12px`, `border-radius: 24px`, `box-shadow: -12px 0 40px rgba(0,0,0,0.22)`), tidak memblokir pandangan ke perubahan *Timeline* di sebelah kirinya sehingga pengguna dapat melihat batang tugas bergeser secara *live* saat atribut diubah!
- **Edit/New Task Modal:** Lebar maksimum `520px`, latar belakang layar diberi `backdrop-filter: blur(6px)` + `rgba(10, 11, 14, 0.45)`. Dilengkapi komponen *Segmented Control* besar dengan ikon di atas/kiri label (`To do`, `In progress`, `Done` dan `↑ High`, `= Normal`, `↓ Low`) serta *Live Capacity Banner* berwarna hijau lembut (`#ECFDF3` / `rgba(52, 199, 133, 0.14)`) atau merah lembut saat *overbooked*.
- **Floating Undo Toast:** Kapsul gelap melayang di tengah-bawah (`position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%)`), latar `#1C1D22`, teks putih, ikon centang bundar di kiri, dan tombol kapsul `Undo` (`rgba(255,255,255,0.14)`) di kanan.

---

## 6. Motion, Transisi, & Umpan Balik Interaksi

Seluruh gerak animasi dirancang cepat, responsif, dan fungsional (bukan dekoratif yang memperlambat kerja):

| Interaksi | Durasi & Easing | Perilaku Visual |
| :--- | :--- | :--- |
| **Timeline Drag & Resize** | `0ms` (Direct 1:1 Pointer) + snap harian halus | Kursor berubah menjadi `grab`/`grabbing` (tengah) atau `ew-resize` (tepi `8px` kiri/kanan). Batang yang sedang digeser mendapat *outline* tegas + *floating dark pill tooltip* (`Jan 3 – Jan 11 · 9 days`) tepat `8px` di atas batang. |
| **Slide-Over Task Drawer** | `240ms cubic-bezier(0.22, 1, 0.36, 1)` | Meluncur masuk dari kanan (`translateX(100%)` → `translateX(0)`) dengan *fade* halus. |
| **Modal & Command Palette** | `180ms cubic-bezier(0.16, 1, 0.3, 1)` | *Scale-in* halus (`scale(0.96)` → `scale(1)`) disertai `opacity: 0 -> 1`. |
| **Undo Toast Notification** | `220ms cubic-bezier(0.22, 1, 0.36, 1)` | Muncul dari bawah (`translate(-50%, 16px)` → `translate(-50%, 0)`), bertahan `5000ms` sebelum *auto-dismiss* kecuali di-*hover*. |
| **View & Filter Switching** | `150ms ease-out` | Transisi latar kapsul aktif dan perubahan daftar/kartu tanpa kedipan layout (*layout shift*). |
| **Theme Switch (Light ↔ Dark)** | `180ms ease` | Perubahan mulus pada warna latar permukaan, teks, dan pendaran *ambient gradient*. |
| **Accessibility Override** | `@media (prefers-reduced-motion: reduce)` | Menonaktifkan *slide/scale transform* dan menyisakan transisi opasitas instan. |
