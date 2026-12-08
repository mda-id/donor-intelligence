# Deploy ke Cloudflare (langkah)

Pola sama dengan CRM (MDA-Worlds): token disimpan sebagai secret GitHub, deploy manual dari GitHub Actions.

## 1. Token Cloudflare
1. Cloudflare dashboard → **My Profile → API Tokens → Create Token** → template **Edit Cloudflare Workers**.
2. Salin token. Catat juga **Account ID** (Workers & Pages → sisi kanan). Atau pakai token/ID yang sama dengan CRM.

## 2. Secret di GitHub
Repo `mda-id/donor-intelligence` → **Settings → Secrets and variables → Actions → New repository secret**:
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

## 3. Masukkan kode ke `main`
Kode ada di branch `claude/gifted-gates-91feg3`. Buka Pull Request ke `main`, lalu merge.

## 4. Jalankan deploy
**Actions → Deploy ke Cloudflare → Run workflow** (branch `main`). Setelah selesai, link muncul di log langkah *Deploy*:
`https://rz-donor-intelligence.<subdomain-akun>.workers.dev`

## 5. Domain sendiri (opsional)
Cloudflare → Workers & Pages → rz-donor-intelligence → Settings → Domains & Routes → Add (mis. `donor.rumahzakat.org`).

## 6. Batasi akses (disarankan)
Link awalnya publik (data dummy). Batasi dengan **Cloudflare Zero Trust → Access → Applications → Add → Self-hosted**, kebijakan: email berakhiran `@rumahzakat.org`. Wajib sebelum data nyata dihubungkan.
