# AI Content Team — Backend

Backend ini mengorkestrasi lima tahap teks dan menyiapkan endpoint video Gemini Omni pada Cloudflare Worker.

## Status implementasi kode

- `/run`: menjalankan lima tahap teks RAKA → SINTA → BIMA → NAYA → DARA menggunakan Gemini API key.
- `/video/start`: handler untuk mengirim job video ke Gemini Omni melalui Vertex AI Interactions API.
- `/video/status?id=...`: handler untuk memeriksa status dan mengambil output video yang dikembalikan API.
- `backend/video.js`: implementasi OAuth service-account JWT dan endpoint video.
- `backend/worker.js`: mengimpor handler video.

**Penting:** endpoint video sengaja dikunci. Kode belum berarti fitur siap digunakan. Permintaan render akan ditolak kecuali Cloudflare Access, konfigurasi Google Cloud, ledger poin, dan gerbang persetujuan biaya sudah tersedia. Tidak ada render atau pemotongan poin yang dilakukan oleh commit ini.

## Prasyarat untuk menguji Gemini Omni

1. Buat/pilih Google Cloud project dan aktifkan Vertex AI API.
2. Pastikan project memiliki billing dan akses model Gemini Omni yang sesuai.
3. Buat service account dengan izin minimum yang diperlukan untuk menjalankan Vertex AI (misalnya peran Vertex AI User sesuai kebijakan organisasi).
4. Simpan seluruh JSON service account sebagai Cloudflare Worker Secret bernama `GOOGLE_SERVICE_ACCOUNT_JSON`.
5. Tambahkan secret `GOOGLE_CLOUD_PROJECT` berisi project ID.
6. Deploy Worker dengan file `backend/worker.js` dan `backend/video.js` dalam satu direktori modul.
7. Lindungi hostname Worker dengan Cloudflare Access dan validasi JWT Access pada konfigurasi produksi. Kode awal memeriksa keberadaan assertion; pemeriksaan kriptografis dan kebijakan audience/issuer tetap wajib diperketat sebelum membuka akses pengguna.
8. Simpan `CF_ACCESS_ISSUER` (contoh `https://nama-tim.cloudflareaccess.com`) dan `CF_ACCESS_AUD` (audience tag aplikasi Access) sebagai Worker secrets/vars. Handler memvalidasi tanda tangan JWT, issuer, audience, dan masa berlaku.
9. Bangun ledger poin dan persetujuan biaya server-side. Jangan set `POINTS_LEDGER_READY=true` atau `RENDER_APPROVAL_READY=true` sebelum keduanya benar-benar selesai diuji.
10. Hanya setelah semua prasyarat lulus, atur `CF_ACCESS_REQUIRED=true` dan `VIDEO_API_ENABLED=true`.

Secret/variable yang dikenali:
- `GEMINI_API_KEY`: Gemini API untuk tahap teks.
- `GEMINI_MODEL`: opsional, default `gemini-2.5-flash`.
- `GOOGLE_SERVICE_ACCOUNT_JSON`: service account JSON untuk OAuth Vertex AI video.
- `GOOGLE_CLOUD_PROJECT`: project ID Google Cloud.
- `GEMINI_VIDEO_MODEL`: opsional, default `gemini-omni-1.2-flash`.
- `VIDEO_API_ENABLED`: harus tetap `false`/tidak disetel selama pengamanan belum lengkap.
- `CF_ACCESS_REQUIRED`: harus tetap `false`/tidak disetel sampai Access terpasang dan JWT diverifikasi.
- `CF_ACCESS_ISSUER`, `CF_ACCESS_AUD`: issuer dan audience untuk verifikasi JWT Cloudflare Access.
- `POINTS_LEDGER_READY`, `RENDER_APPROVAL_READY`: jangan aktifkan sebelum ledger/approval benar-benar berfungsi.

## Batas saat ini

- Durasi tiap klip Gemini Omni: 3–15 detik sesuai model/dokumentasi.
- Video 30–60 detik harus dibagi menjadi beberapa klip lalu dirangkai; fitur stitching belum ada.
- Input referensi media belum diaktifkan pada endpoint Worker ini.
- Output video masih berupa payload/URI provider; belum ada penyimpanan file dan ekspor final MP4 dari editor.
- Belum ada autentikasi pengguna aplikasi, ledger, reset jatah harian, top-up, pembayaran, atau refund.
- Google Flow tetap tautan manual; bukan API otomatis resmi.

Dokumentasi API Google:
- https://docs.cloud.google.com/gemini/platform/models/video/generate-videos-from-text
- https://docs.cloud.google.com/gemini/platform/models/video/generate-videos-from-an-image
- https://docs.cloud.google.com/gemini/platform/models/video/generate-videos-from-references

## Aturan biaya dan keselamatan

Jangan jalankan render berbayar sebelum pengguna melihat estimasi provider/poin dan menyetujuinya. Saldo harus dikelola server-side dengan reservasi atomik, batas harian, dan refund terverifikasi. API key tidak boleh berada di HTML, browser, atau repository.
