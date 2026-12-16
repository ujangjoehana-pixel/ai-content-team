# Video Provider — Gemini API, Google Flow, fal.ai / PixVerse V7

## Keputusan arsitektur

AI Content Team akan mendukung tiga jalur yang berbeda. Jangan samakan aplikasi konsumen dengan API developer.

1. **Gemini API / Gemini Omni** — kandidat integrasi resmi Google untuk pembuatan video otomatis dari backend. Ini pilihan integrasi Google yang utama untuk diuji.
2. **fal.ai / PixVerse V7** — kandidat provider alternatif melalui API, khususnya bila dibutuhkan klip lebih panjang dan alur referensi video.
3. **Google Flow** — opsi manual dari dashboard. Google Flow adalah aplikasi kreator; Google tidak menyediakan public developer API resmi untuk mengendalikan Flow secara langsung. Jangan memasukkan layanan pihak ketiga yang mengemulasikan Flow sebagai integrasi resmi Google.

## 1. Gemini API untuk video

Dokumentasi Google saat ini mendokumentasikan Gemini Omni untuk pembuatan video dari prompt dan referensi multimodal. Model yang tercantum antara lain `gemini-omni-1.2-flash` dan model preview terkait. Ketersediaan model, wilayah, akun, serta harga harus diperiksa kembali pada saat integrasi.

Dokumentasi:
- Video generation: https://ai.google.dev/gemini-api/docs/video
- Gemini API models: https://ai.google.dev/gemini-api/docs/models
- Google Cloud video generation guide: https://docs.cloud.google.com/gemini/platform/models/video/generate-videos-from-text

**Catatan teknis:** dokumentasi Google Cloud untuk Veo 3.1 mencantumkan durasi 4, 6, atau 8 detik per generasi, rasio 9:16 dan 16:9, serta output MP4. Veo 3.1 Fast juga menghasilkan klip 4/6/8 detik. Jangan menjanjikan satu panggilan menghasilkan video 30–60 detik; untuk video lebih panjang, sistem perlu membuat beberapa klip lalu merangkainya.

Model/fitur dan batas dapat berbeda antara Gemini API, Google AI Studio, dan Vertex AI. Integrasi harus memakai API dan model yang memang tersedia pada akun/proyek pengguna, bukan mengasumsikan nama model selalu sama.

## 2. Google Flow

- Link aplikasi: https://labs.google/fx/tools/flow
- Flow tetap ditampilkan sebagai opsi manual yang bisa dibuka pengguna.
- Tidak ada public API resmi Google Flow yang didokumentasikan untuk aplikasi pihak ketiga.
- Ada proyek/layanan tidak resmi yang mengendalikan sesi Flow atau membungkus akses Flow. Itu bukan API resmi Google, dapat berubah sewaktu-waktu, dan berisiko terhadap akun/privasi/ketentuan layanan. Tidak akan diaktifkan tanpa pilihan dan persetujuan eksplisit pemilik proyek.

Jika pengguna membuat hasil di Flow, file MP4 dapat diunduh lalu diunggah ke dashboard ketika fitur upload server sudah dibangun. Saat ini upload server belum tersedia.

## 3. fal.ai / PixVerse V7

Dokumentasi:
- Text-to-video: https://fal.ai/models/pixverse/v7/text-to-video
- Image-to-video: https://fal.ai/models/pixverse/v7/image-to-video
- Reference-to-video: https://fal.ai/models/pixverse/v7/reference-to-video
- Queue API: https://fal.ai/docs/api-reference/inference-api/queue/submit
- Authentication: https://fal.ai/docs/documentation/setting-up/authentication

Harga acuan yang pernah diperiksa (bukan jaminan harga saat transaksi):

| Resolusi | Harga/detik | 15 detik | 30 detik | 60 detik |
|---|---:|---:|---:|---:|
| 480p | US$0.03552 | US$0.5328 | US$1.0656 | US$2.1312 |
| 720p | US$0.07104 | US$1.0656 | US$2.1312 | US$4.2624 |
| 1080p | US$0.14208 | US$2.1312 | US$4.2624 | US$8.5248 |
| 2K | US$0.26640 | US$3.9960 | US$7.9920 | US$15.9840 |

Harga dapat berubah. Untuk reference-to-video, durasi video referensi juga dapat dihitung sebagai durasi tertagih bersama durasi output. Backend harus memeriksa harga terbaru sebelum estimasi.

## Alur produksi yang dituju

1. Pengguna memilih mode: random, dari ide, atau memakai referensi.
2. RAKA, SINTA, dan BIMA menyiapkan ide, naskah, dan storyboard.
3. Dashboard menampilkan pilihan provider, resolusi, durasi, estimasi biaya provider, dan estimasi poin.
4. Pengguna menyetujui estimasi.
5. Server mengautentikasi pengguna dan mereservasi poin secara atomik.
6. NAYA mengirim job ke provider yang dipilih (Gemini video API atau fal.ai).
7. Backend memeriksa status job, mengambil hasil MP4, dan menyimpan metadata/URL.
8. DARA merangkai klip, subtitle, dan audio; hasil akhir baru disebut selesai setelah ekspor berhasil.
9. Biaya final diselesaikan dari pemakaian provider yang terverifikasi. Jika job gagal, reservasi dilepas atau dikembalikan sesuai pemakaian aktual.

## Keamanan wajib

- Semua API key hanya di Cloudflare Worker Secrets.
- Tidak boleh ada endpoint render publik tanpa autentikasi.
- Saldo/ledger tidak boleh dihitung atau dipercaya dari browser.
- Reservasi poin dan penolakan saldo kurang harus atomik.
- Batasi durasi, resolusi, jumlah job aktif, serta biaya harian.
- Jangan jalankan render berbayar sebelum pengguna menyetujui estimasi.
- Jangan mengklaim MP4 tersedia sampai URL/file hasil benar-benar diterima.
- File referensi harus diunggah melalui endpoint aman, dibatasi ukuran/tipe, dan tidak boleh hanya mengirim nama file.

## Status implementasi saat ini

- Worker saat ini hanya menjalankan lima tahap teks melalui Gemini.
- Belum ada API video Gemini/Omni atau fal.ai yang dipanggil oleh Worker.
- Belum ada upload/analisis file referensi.
- Belum ada autentikasi, database ledger, saldo poin, reset harian, top-up, pembayaran, atau endpoint render MP4.
- Google Flow hanya link manual.
- Tidak ada render berbayar yang dijalankan oleh pembaruan dokumentasi ini.

## Tahap implementasi aman berikutnya

1. Tambahkan pilihan provider dan estimasi tanpa biaya.
2. Bangun autentikasi serta ledger server-side dan aturan jatah harian.
3. Implementasikan satu integrasi video resmi (Gemini Omni API) dengan status job dan penyimpanan output.
4. Uji batas durasi, harga, kegagalan, dan refund.
5. Tambahkan fal.ai/PixVerse sebagai provider kedua setelah integrasi pertama stabil.
6. Bangun upload/analisis referensi dan penyuntingan/penyatuan klip.
7. Baru lakukan render nyata setelah pemilik proyek menyetujui biaya uji.
