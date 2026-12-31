# Project Management Dashboard — Kode Kilat Digital

Aplikasi perencanaan proyek, manajemen tugas (*List* & *Kanban Board*), *interactive Gantt timeline* (2 minggu & 6 minggu), serta pemantauan kapasitas beban kerja harian tim (*Kode Kilat Digital*).

## Menjalankan di Local

### Cara Cepat (1 Perintah — Termasuk Portable Node.js)
Jika Mac Anda belum terpasang `node` / `npm` secara global, gunakan skrip peluncur lokal yang sudah disertakan:

```bash
./run-local.sh
```

Skrip ini otomatis memakai Node.js sistem (atau *portable runtime* di `.local-node/`), memastikan `node_modules` terpasang, lalu menjalankan server di:
- **URL Lokal:** http://localhost:5173

### Cara Standar (Jika `node` & `npm` Sudah Ada di PATH)
```bash
npm install
npm run dev
```

## Perintah Lainnya
- `npm run typecheck` — Pemeriksaan tipe TypeScript (`tsc --noEmit`)
- `npm run build` — Build produksi ke folder `dist/`
- `npm run preview` — Menjalankan pratinjau hasil build produksi

## Dokumentasi Proyek
- [PRD.md](./PRD.md) — Spesifikasi kebutuhan produk & aturan bisnis
- [TECH_STACK.md](./TECH_STACK.md) — Arsitektur teknis & dependensi
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) — Token desain Light/Dark Mode, tipografi, & komponen
- [TASKS.md](./TASKS.md) — Daftar tugas implementasi
