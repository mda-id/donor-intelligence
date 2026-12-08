# Menghubungkan Reminder Zakat ke BigQuery

Halaman **Reminder Zakat** membaca tiga tabel di `data-gold-rz.projects` lewat Cloudflare Worker (`worker/`). Peramban **tidak pernah** berbicara langsung ke BigQuery.

| Tabel | Dipakai untuk | Endpoint |
|---|---|---|
| `data_remender_antrian` | Antrean kirim (nama & HP disamarkan di SQL) | `/api/reminder/queue` |
| `data_remender` | Semua data / bahan analisis (tanpa nama & HP) | `/api/reminder/records` |
| `laporan_remender` | Hasil pengiriman (hanya agregat) | `/api/reminder/report` |

## Keamanan (gagal-tertutup)
- API hanya melayani permintaan dengan JWT **Cloudflare Access** yang valid. Bila Access belum dikonfigurasi → 503, tidak ada data yang keluar; aplikasi menampilkan data contoh.
- Hanya query `SELECT` dan hanya hak baca (`bigquery.readonly`).
- Hasil di-cache 60 detik per isolat untuk menekan biaya BigQuery.

## Langkah (sekali)
1. **Service account** (Google Cloud → IAM → Service Accounts) di project `data-gold-rz`. Beri peran **BigQuery Job User** (project) dan **BigQuery Data Viewer** pada dataset `projects` saja. Buat kunci JSON.
2. **Secret di Cloudflare** (Worker `donor-intelligence` → Settings → Variables and Secrets → Secret):
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL` = `client_email` dari JSON
   - `GOOGLE_PRIVATE_KEY` = `private_key` dari JSON (utuh)
3. **Cloudflare Access**: Zero Trust → Access → Applications → Add → Self-hosted, domain `donor-intelligence.<subdomain>.workers.dev`, kebijakan: email berakhiran `@rumahzakat.org`. Salin **Application Audience (AUD) tag** dan **team domain**, lalu simpan sebagai secret `CF_ACCESS_AUD` dan `CF_ACCESS_TEAM_DOMAIN` (mis. `namatim.cloudflareaccess.com`).
4. Deploy ulang. Banner di halaman Reminder Zakat berubah menjadi "Terhubung ke BigQuery".

## Catatan data (per 8 Des 2026)
- `waktu_kirim` kosong untuk seluruh grup kirim → jam kirim belum bisa dianalisis.
- `sumber_penghimpun` kosong di ±85% baris laporan.
- Semua baris laporan masih `final = false`.
