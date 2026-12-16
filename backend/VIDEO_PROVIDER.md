# Video Provider — fal.ai / PixVerse V7

## Keputusan teknis awal

Provider video pertama yang akan diuji untuk AI Content Team adalah **fal.ai**, model **PixVerse V7**.

Alasan:
- Mendukung video 3–60 detik dalam satu generasi, lebih sesuai dengan video pendek 15–60 detik.
- Mendukung text-to-video, image-to-video, dan reference-to-video.
- Mendukung referensi gambar/video dan pembuatan audio.
- API HTTP dengan queue, status, dan hasil video MP4.
- API key dapat disimpan sebagai secret backend, tidak perlu diekspos ke browser.

Dokumentasi resmi:
- Text-to-video: https://fal.ai/models/pixverse/v7/text-to-video
- Image-to-video: https://fal.ai/models/pixverse/v7/image-to-video
- Reference-to-video: https://fal.ai/models/pixverse/v7/reference-to-video
- Queue API: https://fal.ai/docs/api-reference/inference-api/queue/submit
- Autentikasi: https://fal.ai/docs/documentation/setting-up/authentication

## Harga acuan yang terlihat saat pemeriksaan

| Resolusi | Harga per detik | 15 detik | 30 detik | 60 detik |
|---|---:|---:|---:|---:|
| 480p | US$0.03552 | US$0.5328 | US$1.0656 | US$2.1312 |
| 720p | US$0.07104 | US$1.0656 | US$2.1312 | US$4.2624 |
| 1080p | US$0.14208 | US$2.1312 | US$4.2624 | US$8.5248 |
| 2K | US$0.26640 | US$3.9960 | US$7.9920 | US$15.9840 |

Harga dapat berubah. Untuk reference-to-video, durasi video referensi juga dapat dihitung sebagai durasi tertagih bersama durasi output. Referensi gambar dan audio tidak menambah biaya pada skema harga yang ditampilkan. Audio generation disertakan tanpa biaya tambahan pada endpoint V7 yang diperiksa.

Estimasi di atas hanya biaya model video, belum termasuk biaya Gemini untuk teks, penyimpanan, pajak, kurs, atau margin. Backend harus mengambil harga terbaru dari konfigurasi/price API dan menolak render jika harga tidak diketahui atau belum diverifikasi.

## Alur yang harus dibangun

1. Pengguna memilih mode: video random, dari ide, atau referensi.
2. Backend membuat naskah dan storyboard.
3. Backend menghitung estimasi biaya provider dan mengonversinya ke poin internal.
4. Dashboard menampilkan provider, resolusi, durasi, estimasi poin, dan meminta persetujuan.
5. Server mereservasi poin dalam ledger atomik.
6. Worker mengirim job ke fal queue menggunakan secret `FAL_KEY`.
7. Backend memeriksa status dan mengambil URL MP4 ketika selesai.
8. Biaya final diselesaikan dari pemakaian yang terverifikasi; kegagalan provider harus melepas reservasi/refund.
9. Riwayat job dan transaksi disimpan di server.

## Keamanan wajib

- `FAL_KEY`, kredensial aplikasi, dan semua rahasia hanya di Cloudflare Worker Secrets.
- Tidak boleh ada endpoint render publik tanpa autentikasi.
- Saldo dan ledger tidak boleh dihitung atau dipercaya dari browser.
- Reservasi poin dan penolakan saldo kurang harus atomik agar request bersamaan tidak menghabiskan saldo dua kali.
- Batasi jumlah job aktif, durasi, resolusi, dan biaya maksimum per hari.
- Jangan jalankan render berbayar sebelum pengguna menyetujui estimasi.
- Jangan mengklaim MP4 tersedia sampai URL hasil benar-benar diterima.

## Hal yang belum tersedia

- Belum ada `FAL_KEY` pada Worker.
- Belum ada database ledger atau autentikasi pengguna.
- Belum ada aturan final besaran poin harian, kurs poin, dan harga jual poin.
- Belum ada pembayaran/top-up otomatis.
- Belum ada render yang dijalankan dari dashboard.

## Tahap implementasi aman

1. Siapkan ledger server-side dan autentikasi.
2. Tetapkan aturan poin harian dan saldo top-up.
3. Tambahkan endpoint estimasi tanpa biaya.
4. Tambahkan render hanya setelah autentikasi, reservasi poin, dan batas biaya lulus pengujian.
5. Uji satu video pendek dengan persetujuan biaya yang jelas.
