import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import type { PageName } from './types';

function getStepsForPage(page: PageName): DriveStep[] {
  switch (page) {
    case 'timeline':
      return [
        {
          popover: {
            title: 'Panduan Halaman Dashboard',
            description:
              'Halaman <strong>Dashboard</strong> merangkum seluruh beban kerja tim minggu ini, jadwal lintas proyek, serta akses cepat navigasi <strong>Kode Kilat Digital</strong>.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="sidebar-nav"]',
          popover: {
            title: 'Menu Navigasi & Drag-and-Drop',
            description:
              'Pindah antar menu <strong>Dashboard</strong>, <strong>Projects</strong> (beserta dropdown <strong>Docs</strong>), <strong>Tasks</strong>, <strong>Team</strong>, dan <strong>Settings</strong>. Urutan menu dapat digeser (drag & drop), dan ikon <strong>?</strong> menampilkan fungsi tiap menu.',
            side: 'right',
            align: 'start',
          },
        },
        {
          element: '[data-tour="topbar-search"]',
          popover: {
            title: 'Pencarian & Perintah Cepat (Ctrl K)',
            description:
              'Tekan <strong>Ctrl K</strong> atau klik kolom ini untuk mencari task, proyek, anggota tim, atau menjalankan aksi cepat dari halaman mana pun.',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="topbar-notifications"]',
          popover: {
            title: 'Notifikasi Real-time (WIB)',
            description:
              'Pantau perubahan status task dan <strong>@mention</strong> secara real-time (GMT+7 WIB). Klik <strong>View all</strong> untuk daftar lengkap, atau hapus notifikasi satuan maupun <strong>Delete all</strong>.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="topbar-theme"]',
          popover: {
            title: 'Mode Terang & Gelap',
            description:
              'Ubah tampilan antara <strong>Light Mode</strong> dan <strong>Dark Mode</strong> dalam sekali klik.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="topbar-new-task"]',
          popover: {
            title: 'Buat Task Baru (+ New task)',
            description:
              'Buka form pembuatan task lengkap dengan <strong>Rich Text Editor</strong>, mention <strong>@member</strong>, pilihan anggota sesuai proyek, dan estimasi waktu <strong>Hr / Min</strong>.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="dashboard-span"]',
          popover: {
            title: 'Rentang Waktu & Ringkasan Tim',
            description:
              'Beralih cepat antara tampilan jadwal <strong>2 weeks</strong> atau <strong>6 weeks</strong>, atau klik badge jumlah orang untuk membuka kapasitas tim.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="dashboard-kpis"]',
          popover: {
            title: 'KPI Summary Widgets (Draggable)',
            description:
              'Pantau <strong>Open tasks</strong>, kapasitas <strong>Next 5 workdays</strong>, dan <strong>Projects on track</strong>. Geser (drag & drop) ketiga kartu ini untuk mengubah urutannya.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="dashboard-timeline"]',
          popover: {
            title: 'All Project Timeline & Member Workload',
            description:
              'Saring tanggal dengan <strong>From → To</strong>, klik bulatan angka task harian atau sel beban mingguan member untuk membuka <strong>modal daftar task</strong>, dan pantau 5 skala warna kapasitas (Netral → Biru → Hijau → Orange → Merah).',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="dashboard-weekly-focus"]',
          popover: {
            title: 'Fokus Minggu Ini',
            description:
              'Rincian proyek aktif, total jam terpakai, dan daftar task yang berjalan pada minggu yang dipilih.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="sidebar-profile"]',
          popover: {
            title: 'Profil Saya & Sign Out',
            description:
              'Klik kartu profil Anda di kiri bawah untuk <strong>Edit my profile</strong> (foto profil, username, email, password) atau keluar akun.',
            side: 'top',
            align: 'start',
          },
        },
      ];

    case 'projects':
      return [
        {
          popover: {
            title: 'Panduan Halaman Projects',
            description:
              'Halaman <strong>Projects</strong> menampilkan seluruh portofolio proyek klien maupun internal beserta status kesehatan jadwal dan progres penyelesaiannya.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="projects-filters"]',
          popover: {
            title: 'Filter Kesehatan Proyek',
            description:
              'Saring tampilan proyek berdasarkan <strong>All</strong>, proyek yang berjalan sesuai jadwal (<strong>On track</strong>), atau proyek yang memiliki task terlambat (<strong>Late work</strong>).',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="projects-new-btn"]',
          popover: {
            title: 'Buat Proyek Baru (+ New project)',
            description:
              'Tambahkan proyek baru lengkap dengan nama klien, <strong>10 pilihan Accent Color</strong>, <strong>Project Lead</strong>, anggota tim proyek, serta target tanggal rilis.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="projects-grid"]',
          popover: {
            title: 'Kartu Proyek Interaktif (Draggable)',
            description:
              'Setiap kartu menampilkan progres, mini timeline, dan cuplikan task. <strong>Drag & drop</strong> kartu untuk mengurutkan prioritas, klik ikon <strong>Pensil</strong> untuk mengedit, atau klik judul proyek untuk masuk ke <strong>Project Detail</strong>.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="nav-projects"]',
          popover: {
            title: 'Submenu Project Docs',
            description:
              'Klik tanda panah (⌄) di sebelah kanan menu <strong>Projects</strong> pada sidebar untuk membuka halaman <strong>Docs</strong> (kelola 14 dokumen proyek & Export ZIP).',
            side: 'right',
            align: 'center',
          },
        },
        {
          element: '[data-tour="sidebar-projects"]',
          popover: {
            title: 'Daftar Cepat Proyek di Sidebar',
            description:
              'Berpindah langsung ke detail proyek mana saja dari sidebar, dan geser (drag & drop) urutannya sesuai kebutuhan Anda.',
            side: 'right',
            align: 'start',
          },
        },
      ];

    case 'project':
      return [
        {
          popover: {
            title: 'Panduan Halaman Project Detail',
            description:
              'Halaman <strong>Project Detail</strong> memfokuskan jadwal timeline, matriks beban kerja mingguan, daftar task, dan anggota tim khusus untuk satu proyek ini.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="project-header-actions"]',
          popover: {
            title: 'Aksi Cepat Proyek',
            description:
              'Kelola anggota tim yang terlibat (<strong>on it</strong>), buka <strong>Docs</strong> khusus proyek ini, klik <strong>Edit</strong> untuk memperbarui info proyek, atau klik <strong>+ Add task</strong>.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="project-kpis"]',
          popover: {
            title: '3 KPI Proyek (Draggable)',
            description:
              'Pantau persentase <strong>Progress</strong>, jam kerja <strong>Booked this week</strong>, dan sisa hari menuju tanggal rilis (<strong>Ships</strong>). Ketiga kartu ini dapat di-drag & drop.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="project-timeline"]',
          popover: {
            title: 'Timeline & Workload Khusus Proyek Ini',
            description:
              'Menampilkan jadwal Gantt dan <strong>Member workload per week (Mon–Fri)</strong> yang sudah otomatis difilter hanya untuk anggota tim dan task di proyek ini.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="project-tasks-list"]',
          popover: {
            title: 'Daftar Task Proyek',
            description:
              'Centang bulatan status untuk menyelesaikan task dengan cepat, atau klik judul task untuk membuka panel detail, checklist, duplikasi, dan komentar.',
            side: 'top',
            align: 'start',
          },
        },
        {
          element: '[data-tour="project-people-list"]',
          popover: {
            title: 'Anggota Tim Proyek (People)',
            description:
              'Lihat distribusi jam kerja tiap anggota pada proyek ini. Klik <strong>Add / remove</strong> untuk menambah atau mengeluarkan member dari proyek.',
            side: 'top',
            align: 'end',
          },
        },
      ];

    case 'docs':
      return [
        {
          popover: {
            title: 'Panduan Halaman Project Docs',
            description:
              'Halaman <strong>Project Docs</strong> memantau kelengkapan <strong>14 dokumen standar proyek</strong> (Brief, SOW, NDA, PRD, UAT, BAST, dll.) dalam bentuk file fisik maupun link URL.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="docs-project-switcher"]',
          popover: {
            title: 'Pilih Proyek & Indikator Dokumen',
            description:
              'Beralih antar proyek untuk melihat dan mengelola dokumen masing-masing klien beserta jumlah dokumen yang sudah terisi.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="docs-export-zip"]',
          popover: {
            title: 'Export Docs & URL ke ZIP',
            description:
              'Klik <strong>Export ZIP</strong> untuk memilih dokumen tertentu atau <strong>Pilih Semua</strong>, lalu unduh sekaligus dalam format <code>&lt;Client&gt;_&lt;Project&gt;_&lt;Tanggal_Waktu&gt;.zip</code> lengkap dengan rekap link URL.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="docs-progress"]',
          popover: {
            title: 'Progress Kelengkapan Dokumen',
            description:
              'Setiap jenis dokumen dapat diisi <strong>File fisik</strong>, <strong>Link URL</strong>, atau <strong>keduanya sekaligus</strong>. Cukup salah satu terisi, status dokumen otomatis terhitung <strong>Terisi (✓)</strong>.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="docs-checklist"]',
          popover: {
            title: 'Upload File & Simpan Link URL',
            description:
              'Gunakan <strong>Add URL</strong> untuk menautkan Google Docs/Sheets/Figma/Notion/Drive, dan <strong>Upload</strong> untuk menyimpan file (Excel, Word, PPT, PDF, gambar) ke Supabase Storage lengkap dengan fitur <strong>View</strong> & <strong>Download</strong>.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'tasks':
      return [
        {
          popover: {
            title: 'Panduan Halaman Tasks',
            description:
              'Halaman <strong>Tasks</strong> adalah pusat eksekusi pekerjaan harian tim dengan mode tabel terkelompok (List), papan Kanban 5 status (Board), filter lengkap, dan aksi massal.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="tasks-view-switcher"]',
          popover: {
            title: 'Mode Tampilan List & Board',
            description:
              'Pilih <strong>List</strong> untuk tabel ringkas dengan pagination (maks. 10 task per status), atau <strong>Board</strong> untuk papan Kanban 5 kolom (<em>To do’s, In progress, Approval, Revision, Done</em>) yang mendukung drag & drop.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="tasks-client-filters"]',
          popover: {
            title: 'Filter berdasarkan Client',
            description:
              'Saring cepat daftar pekerjaan berdasarkan <strong>All clients</strong> atau klik nama klien tertentu.',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="tasks-advanced-filters"]',
          popover: {
            title: 'Filter Tanggal, Member, & Pengelompokan',
            description:
              'Persempit task dengan rentang tanggal <strong>From → To</strong>, filter per <strong>Member</strong>, tampilkan hanya task terlambat (<strong>Late only</strong>), atau ubah pengelompokan (Status / Project / Owner).',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="tasks-content"]',
          popover: {
            title: 'Kelola Task, Mini Plan (?), & Bulk Delete',
            description:
              'Centang kotak di sisi kiri beberapa baris task untuk memunculkan tombol <strong>Delete selected</strong> (hapus massal dengan konfirmasi). Arahkan kursor ke ikon <strong>?</strong> di kolom <strong>Plan</strong> untuk panduan mini timeline, atau klik task untuk membuka detail, duplikasi, dan komentar.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="topbar-new-task"]',
          popover: {
            title: 'Tambah Task (+ New task)',
            description:
              'Buat task baru dengan <strong>Rich Text Editor</strong>, ketik <strong>@nama</strong> untuk mengirim notifikasi mention ke rekan tim, dan atur estimasi usaha dalam satuan <strong>Hr & Min</strong>.',
            side: 'bottom',
            align: 'end',
          },
        },
      ];

    case 'team':
      return [
        {
          popover: {
            title: 'Panduan Halaman Team',
            description:
              'Halaman <strong>Team</strong> memantau beban kapasitas harian seluruh anggota tim selama 10 hari kerja ke depan untuk mencegah jadwal bentrok atau overload.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="team-manage-btn"]',
          popover: {
            title: 'Kelola Anggota Tim (Admin)',
            description:
              'Tombol <strong>Manage members</strong> memungkinkan Admin (Head, Lead, Project Manager) menambah anggota studio baru, mengatur jam kerja harian, atau memperbarui role.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="team-heatmap"]',
          popover: {
            title: 'Heatmap Kapasitas 10 Hari & Total Hours',
            description:
              'Arahkan kursor ke 5 titik warna legend (<strong>Netral → Biru → Hijau → Orange → Merah</strong>) untuk melihat skala kapasitas. Klik sel hari mana saja untuk membuka <strong>modal daftar task</strong> member di hari tersebut, dan cek total jam seluruh tim per hari di baris paling bawah.',
            side: 'bottom',
            align: 'center',
          },
        },
        {
          element: '[data-tour="team-cards"]',
          popover: {
            title: 'Kartu Anggota Tim (Draggable) & Edit Profil',
            description:
              'Menampilkan ringkasan jam minggu ini serta daftar open task berformat <strong>[Client] · [Task]</strong>. Geser kartu untuk mengubah urutan, atau klik ikon <strong>Pensil</strong> untuk memperbarui foto profil, username, email, dan password.',
            side: 'top',
            align: 'center',
          },
        },
      ];

    case 'settings':
      return [
        {
          popover: {
            title: 'Panduan Halaman Settings (Admin)',
            description:
              'Halaman <strong>Settings</strong> khusus diakses oleh role <strong>Head</strong>, <strong>Lead</strong>, dan <strong>Project Manager</strong> untuk mengatur workspace, akun anggota, dan hak akses menu.',
            align: 'center',
          },
        },
        {
          element: '[data-tour="settings-workspace"]',
          popover: {
            title: 'Pengaturan Workspace',
            description:
              'Ubah nama studio/organisasi dan standar kapasitas jam kerja harian default (misal 8 jam/hari atau 40 jam/minggu).',
            side: 'bottom',
            align: 'start',
          },
        },
        {
          element: '[data-tour="settings-appearance"]',
          popover: {
            title: 'Tampilan & Peringatan Otomatis',
            description:
              'Pilih tema <strong>Light</strong>, <strong>Dark</strong>, atau <strong>System</strong>, serta atur indikator peringatan untuk task terlambat dan kapasitas berlebih.',
            side: 'bottom',
            align: 'end',
          },
        },
        {
          element: '[data-tour="settings-active-profile"]',
          popover: {
            title: 'Perspektif Profil Aktif',
            description:
              'Beralih cepat antar profil anggota untuk memeriksa tampilan sapaan, komentar, dan simulasi akses role.',
            side: 'top',
            align: 'start',
          },
        },
        {
          element: '[data-tour="settings-data"]',
          popover: {
            title: 'Cadangan & Portabilitas Data',
            description:
              'Unduh cadangan penuh dalam format <strong>Export JSON</strong>, pulihkan lewat <strong>Import JSON</strong>, atau kembalikan data contoh awal.',
            side: 'top',
            align: 'end',
          },
        },
        {
          element: '[data-tour="settings-users"]',
          popover: {
            title: 'User Accounts & Profiles',
            description:
              'Kelola seluruh akun pengguna: klik <strong>+ Add user</strong> untuk menambah akun baru atau klik <strong>Edit</strong> untuk mengubah foto profil, username, email, role, dan password.',
            side: 'top',
            align: 'center',
          },
        },
        {
          element: '[data-tour="settings-permissions"]',
          popover: {
            title: 'Matriks Hak Akses Menu (Role Permissions)',
            description:
              'Centang menu sidebar yang diizinkan untuk masing-masing role. Menu <strong>Settings</strong> terkunci khusus Admin, dan perubahan langsung berlaku secara real-time.',
            side: 'top',
            align: 'center',
          },
        },
      ];
  }
}

export function startGuidedTour(page: PageName) {
  window.setTimeout(() => {
    const rawSteps = getStepsForPage(page);

    // Filter out any step whose target element isn't currently mounted in the DOM
    // (for example, admin-only buttons when signed in as a non-admin member)
    const activeSteps = rawSteps.filter(
      (step) => !step.element || Boolean(document.querySelector(String(step.element)))
    );

    if (activeSteps.length === 0) return;

    const driverObj = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.55,
      stagePadding: 8,
      stageRadius: 16,
      popoverClass: 'pmd-driver-popover',
      nextBtnText: 'Lanjut →',
      prevBtnText: '← Kembali',
      doneBtnText: 'Selesai ✓',
      progressText: '{{current}} / {{total}}',
      steps: activeSteps,
    });

    driverObj.drive();
  }, 120);
}
