# Video Provider — fal.ai / MiniMax H3 Max

## Keputusan teknis awal

Provider video pertama yang akan diuji untuk AI Content Team adalah **fal.ai**, endpoint **`minimax/h3-max/text-to-video`**.

Alasan:
- API HTTP resmi dan dapat dipanggil dari Cloudflare Worker.
- Mendukung antrean request, pemeriksaan status, dan pengambilan hasil MP4.
- Harga dipublikasikan per detik output sehingga estimasi sebelum render dapat dihitung.
- API key dapat disimpan sebagai secret backend; tidak boleh masuk ke HTML atau browser.

Dokumentasi:
- Model/API: https://fal.ai/models/minimax/h3-max/text-to-video/api
- Harga model: https://fal.ai/models/minimax/h3-max/text-to-video
- Queue API: https://fal.ai/docs/api-reference/inference-api/queue/submit
- Autentikasi: https://fal.ai/docs/documentation/setting-up/authentication

## Harga acuan yang terlihat saat pemeriksaan

| Resolusi | Harga per detik | 5 detik | 10 detik | 15 detik |
|---|---:|---:|---:|---:|
| 480p | US$0.05 | US$0.25 | US$0.50 | US$0.75 |
| 768p | US$0.08 | US$0.40 | US$0.80 | US$1.20 |
| 1080p | US$0.16 | US$0.80 | US$1.60 | US$2.40 |

Harga dapat berubah. Backend harus memakai tabel harga konfigurasi yang dapat diperbarui dan menolak render jika harga tidak diketahui atau belum diverifikasi. Estimasi ini hanya biaya model video, belum termasuk biaya teks, penyimpanan, pajak, kurs, atau margin.

## Alur yang harus dibangun

1. Pengguna memilih mode dan mengisi brief.
2. Backend membuat naskah dan storyboard.
3. Backend menghitung estimasi biaya provider dan mengonversinya ke poin internal.
4. Dashboard menampilkan provider, resolusi, durasi, estimasi poin, dan meminta persetujuan.
5. Server mengunci/reservasi poin dalam ledger atomik.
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
- Belum ada aturan final berapa poin harian, kurs poin, dan harga jual poin.
- Belum ada pembayaran/top-up otomatis.
- Belum ada render yang dijalankan dari dashboard.

## Tahap implementasi aman

1. Siapkan ledger server-side dan autentikasi.
2. Tetapkan aturan poin harian dan saldo top-up.
3. Tambahkan endpoint estimasi yang tidak menimbulkan biaya.
4. Tambahkan render hanya setelah autentikasi, reservasi poin, dan batas biaya lulus pengujian.
5. Uji satu video pendek dengan persetujuan biaya yang jelas.
