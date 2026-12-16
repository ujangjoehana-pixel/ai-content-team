# AI Content Team — Backend

Backend ini sedang dikembangkan dari prototipe teks menjadi alur produksi video dengan sistem poin.

## Komponen yang direncanakan

- Gemini API: riset, ide, naskah, dan storyboard teks.
- Gemini Omni video API: kandidat integrasi video Google resmi pertama.
- fal.ai / PixVerse V7: kandidat provider render alternatif.
- Google Flow: opsi manual; bukan API resmi yang dapat dikendalikan dashboard.
- Cloudflare Worker: backend, autentikasi, kontrol biaya, dan orkestrasi.
- Ledger server-side: jatah poin harian, saldo top-up, reservasi, transaksi, dan refund.

Rincian provider, batas durasi, dan status aktual: [VIDEO_PROVIDER.md](./VIDEO_PROVIDER.md).

## Status saat ini

- Worker lama menjalankan lima tahap teks melalui Gemini.
- Worker lama belum merender MP4.
- Gemini video API belum terhubung.
- fal.ai belum terhubung.
- Google Flow hanya tersedia sebagai tautan manual di dashboard.
- Sistem akun, autentikasi, ledger poin, pembayaran, dan upload referensi belum aktif.

## Rahasia yang mungkin dibutuhkan

- `GEMINI_API_KEY` untuk tahap teks; nantinya integrasi video sesuai API/model yang dipilih.
- `FAL_KEY` untuk API render fal.ai jika diaktifkan.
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
