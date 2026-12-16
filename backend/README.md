# AI Content Team — Backend

Backend ini sedang dikembangkan dari prototipe teks menjadi alur produksi video dengan sistem poin.

## Komponen yang direncanakan

- Gemini API: riset, ide, naskah, dan storyboard teks.
- fal.ai / MiniMax H3 Max: kandidat provider render video pertama.
- Cloudflare Worker: backend, autentikasi, kontrol biaya, dan orkestrasi.
- Ledger server-side: jatah poin harian, saldo top-up, reservasi, transaksi, dan refund.

Rincian provider dan estimasi biaya: [VIDEO_PROVIDER.md](./VIDEO_PROVIDER.md).

## Status saat ini

- Worker lama masih menjalankan lima tahap teks melalui Gemini.
- Worker lama belum merender MP4.
- Sistem akun, autentikasi, ledger poin, pembayaran, dan render fal.ai belum aktif.
- Dashboard tidak boleh mengklaim saldo atau render sudah tersedia sampai fungsi tersebut dibangun dan diuji.

## Rahasia yang akan dibutuhkan

- `GEMINI_API_KEY` untuk tahap teks.
- `FAL_KEY` untuk API render video.
- Rahasia autentikasi aplikasi.

Simpan semua rahasia melalui Cloudflare Worker Secrets. Jangan pernah menaruh API key di GitHub, HTML, atau browser.

## Gerbang sebelum render berbayar

Render hanya boleh berjalan jika:
1. Pengguna sudah terautentikasi.
2. Backend sudah menghitung estimasi biaya dan poin.
3. Pengguna menyetujui estimasi.
4. Ledger berhasil mereservasi poin secara atomik.
5. Batas harian dan saldo mencukupi.

Jika provider gagal, reservasi harus dilepas atau dikembalikan sesuai pemakaian yang dapat diverifikasi.

## Uji coba

Jangan melakukan render berbayar untuk pengujian otomatis. Uji endpoint estimasi dan ledger terlebih dahulu. Render uji pertama harus dilakukan setelah pemilik proyek mengatur secret provider dan menyetujui biaya yang ditampilkan.
