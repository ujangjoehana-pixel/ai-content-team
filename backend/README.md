# AI Content Team — Backend

Backend Cloudflare Worker untuk lima tahap teks, fondasi poin harian, dan handler video Gemini Omni yang masih terkunci sampai Google Cloud, billing, akses pengguna, dan sistem persetujuan siap.

## File dan endpoint
- `POST /run`: lima tahap teks RAKA → SINTA → BIMA → NAYA → DARA menggunakan Gemini API.
- `GET /points/balance`: membaca saldo ledger dan jatah harian WIB; memerlukan Cloudflare Access dan D1 binding bernama `DB`.
- `POST /video/start` dan `GET /video/status?id=...`: handler Gemini Omni melalui Vertex AI; tetap terkunci sampai semua prasyarat render terpenuhi.
- `backend/migrations/0001_points_ledger.sql`: skema akun, jatah harian, ledger, job render, dan persetujuan.
- `backend/points.js`: autentikasi Cloudflare Access dan pemberian jatah harian satu kali per pengguna per tanggal WIB.
- `backend/video.js`: OAuth service-account JWT dan handler video.

## Status yang jujur
Kode fondasi poin sudah ada, tetapi database D1 belum dibuat/diikat atau migrasinya diterapkan oleh perubahan GitHub ini. Endpoint poin tidak akan aktif sebelum D1, Cloudflare Access, dan konfigurasi jatah harian dipasang. Endpoint saldo hanya membaca/menginisialisasi jatah harian; pembelian, top-up, debit, refund, dan persetujuan render belum tersedia. Jangan aktifkan flag kesiapan poin/render hanya berdasarkan keberadaan file.

Video Gemini Omni memakai Vertex AI Interactions API (bukan Gemini API key teks). Model `gemini-omni-1.2-flash` mendukung klip 3–15 detik dan rasio 9:16/16:9. Endpoint request sudah diselaraskan dengan skema resmi Interactions API, tetapi belum bisa dipakai sampai project Google Cloud, Vertex AI API, billing, service account, akses Cloudflare, ledger D1, dan persetujuan biaya disiapkan. Output inline belum disimpan sebagai file unduhan, dan penggabungan klip/ekspor MP4 panjang belum dibuat. Referensi media belum dikirim ke agen. Google Flow tetap opsi manual.

## Setup yang masih diperlukan
1. Buat database D1 baru untuk staging dan terapkan `backend/migrations/0001_points_ledger.sql`.
2. Tambahkan binding D1 dengan nama `DB` ke Worker.
3. Lindungi Worker menggunakan Cloudflare Access. Atur `CF_ACCESS_REQUIRED=true`, `CF_ACCESS_ISSUER`, dan `CF_ACCESS_AUD`.
4. Atur `DAILY_POINTS_ALLOWANCE` ke jumlah poin harian yang sudah diputuskan. Nilai belum ditetapkan otomatis.
5. Pasang `GEMINI_API_KEY` sebagai Worker secret untuk workflow teks.
6. Untuk video, siapkan Google Cloud project dengan billing aktif, aktifkan Gemini on Vertex AI / Vertex AI API, buat service account dengan izin minimum yang didokumentasikan Google, lalu simpan `GOOGLE_SERVICE_ACCOUNT_JSON` dan `GOOGLE_CLOUD_PROJECT` sebagai secret/variable. Video Omni menggunakan Vertex AI Interactions API, bukan `GEMINI_API_KEY` teks. Biarkan `VIDEO_API_ENABLED` tidak aktif sampai sistem akun, D1, persetujuan biaya, penyimpanan output, dan pengujian lengkap siap.
7. Implementasikan dan uji alur quote → persetujuan → reservasi atomik → render → charge/refund sebelum membuka render berbayar.

## Konfigurasi
- `GEMINI_API_KEY`: Gemini API untuk teks.
- `GEMINI_MODEL`: opsional, default `gemini-3.5-flash-lite`.
- `CF_ACCESS_REQUIRED`: harus `true` untuk endpoint poin.
- `CF_ACCESS_ISSUER`, `CF_ACCESS_AUD`: konfigurasi validasi JWT Cloudflare Access.
- `DAILY_POINTS_ALLOWANCE`: bilangan bulat non-negatif; reset tanggal mengikuti Asia/Jakarta.
- `DB`: binding database Cloudflare D1.
- `GOOGLE_SERVICE_ACCOUNT_JSON`, `GOOGLE_CLOUD_PROJECT`, `GEMINI_VIDEO_MODEL` (default `gemini-omni-1.2-flash`): konfigurasi video Vertex AI, belum disiapkan.

## Batas fitur
- Klip Gemini Omni dibatasi kemampuan model/provider; video 30–60 detik memerlukan beberapa klip dan stitching yang belum dibuat.
- Upload dan analisis referensi belum tersedia.
- Belum ada pembayaran/top-up, harga poin, transaksi debit/refund, approval UI, editor, atau MP4 final.
- API key tidak boleh berada di HTML atau repository.

## Dokumentasi Cloudflare D1
- https://developers.cloudflare.com/d1/reference/migrations/
- https://developers.cloudflare.com/d1/worker-api/d1-database/

## Pemeriksaan otomatis dan deployment
Workflow `.github/workflows/backend-check.yml` menjalankan pemeriksaan sintaks pada modul Worker, poin, dan video.

Workflow `.github/workflows/deploy-worker.yml` men-deploy folder `backend` ke Cloudflare Worker `ai-content-team` setiap ada perubahan backend di branch `main`, atau saat dijalankan manual. Agar aktif, tambahkan dua GitHub Actions secrets pada repository (Settings → Secrets and variables → Actions):
- `CF_API_TOKEN`: Cloudflare API token dengan izin Workers Scripts: Edit untuk akun yang benar.
- `CF_ACCOUNT_ID`: Cloudflare Account ID.

Jangan masukkan token ke chat, source code, atau file repository. Setelah kedua secrets tersedia, push backend berikutnya akan memicu deployment otomatis. Workflow deploy belum dapat berhasil sebelum secrets ini dipasang. Pemeriksaan sintaks bukan pengujian integrasi dan tidak membuktikan kredensial provider valid.

## Dashboard
Frontend mengisi alamat Worker yang sebelumnya diberikan untuk mengurangi input manual. Jika alamat Worker berubah, ubah nilai `backendUrl` di `index.html`. Dashboard tetap membutuhkan Worker yang sudah di-deploy dan secret `GEMINI_API_KEY` untuk menjalankan lima tahap teks.
