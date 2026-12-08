# Rumah Zakat · Donor Intelligence

Aplikasi otomasi pemasaran (WhatsApp + Email) berbasis machine learning: pengiriman menyasar donatur dengan probabilitas donasi tinggi, bukan blast.

- **Zakat & Infak** — mesin siklus adaptif: pengingat hanya setelah donatur melewati siklusnya sendiri (jatuh tempo + toleransi); sebelum itu tidak ada notifikasi. Logika: `src/lib/cycle.ts` (+ tes).
- **Campaign** — audiens dibuat dari kecocokan campaign × skor probabilitas donasi: `src/lib/audience.ts`.
- **Reminder Zakat** — terhubung ke BigQuery `data-gold-rz.projects` lewat Worker (lihat `docs/bigquery.md`).
- **Segmen**, **Sumber Data**, **Kepatuhan**, **Donatur 360**, **Model**, **Pengaturan siklus**.

> Status: **belum terhubung ke data nyata.** Semua data berasal dari dummy (`data/dummy`, `public/mock`).

## Menjalankan
```bash
npm install
npm run dev        # pengembangan
npm test           # uji mesin siklus
npm run build      # typecheck + build
npm run mock-data  # regenerasi data dummy (python3)
```

## Menyambung data nanti
UI hanya memakai `DataSource` (`src/data/source.ts`). Ganti `dataSource` dengan implementasi API (Cloud Run → Serving DB ← BigQuery `data-gold-rz`) tanpa mengubah halaman. Arsitektur: `docs/arsitektur.png`, siklus: `docs/siklus_adaptif.png`.
