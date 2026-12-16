# AI Content Team — Arah Produk dan Sistem Poin

## Keputusan produk
- Proyek utama: AI Content Team untuk membuat video pendek dari ide atau referensi.
- AI Clipper dikeluarkan sepenuhnya dari proyek utama dan akan dibuat sebagai proyek terpisah.
- Sistem biaya memakai poin internal; poin harian direset setiap hari pukul 00.00 WIB.
- Jika nanti tersedia top-up, saldo poin yang dibeli dipisahkan dari jatah harian dan tidak ikut reset.
- Provider video pertama yang akan diuji: fal.ai / MiniMax H3 Max. Rincian harga dan API ada di [backend/VIDEO_PROVIDER.md](backend/VIDEO_PROVIDER.md).

## Aturan poin
1. Jatah poin harian dan saldo top-up harus dipisahkan.
2. Sisa jatah harian tidak dibawa ke hari berikutnya.
3. Poin top-up tidak hangus saat reset harian.
4. Setiap pekerjaan menampilkan provider, resolusi, durasi, estimasi biaya provider, estimasi poin, dan batas maksimum sebelum dijalankan.
5. Poin hanya boleh dipotong setelah persetujuan pengguna dan reservasi berhasil di server.
6. Jika job gagal, reservasi dilepas/refund berdasarkan status provider yang terverifikasi.
7. Saldo dan transaksi hanya dihitung di server, bukan di browser.

## Pengamanan biaya
- API key hanya disimpan sebagai Cloudflare Worker Secrets.
- Jangan mengaktifkan render berbayar sebelum autentikasi, ledger atomik, limit harian, dan persetujuan biaya tersedia.
- Harga provider dapat berubah; jangan mengunci harga jual poin berdasarkan angka lama.
- Terapkan batas durasi, resolusi, job aktif, dan total biaya harian.
- Pembayaran/top-up membutuhkan integrasi gateway dan persetujuan pemilik proyek; jangan membuat transaksi nyata tanpa izin.

## Urutan pembangunan
1. Stabilkan dashboard dan hapus AI Clipper dari proyek utama.
2. Bangun autentikasi dan ledger server-side.
3. Tetapkan besaran jatah harian, nilai tukar poin, dan kebijakan top-up.
4. Bangun endpoint estimasi tanpa biaya.
5. Integrasikan fal.ai melalui Cloudflare Worker dengan reservasi poin.
6. Uji satu render pendek setelah pengguna menyetujui biaya.
7. Sambungkan tahap RAKA → SINTA → BIMA → NAYA → DARA sampai MP4 benar-benar tersedia.
8. Tambahkan unggah dan analisis referensi gambar/video.

## Status aktual
- Frontend masih prototipe; tidak ada saldo atau transaksi poin aktif.
- Worker yang ada hanya menjalankan lima tahap teks dengan Gemini.
- Belum ada akun/autentikasi, ledger, pembayaran, atau endpoint render MP4.
- Tautan Google Flow dan Gemini di dashboard bukan integrasi otomatis.
- AI Clipper tidak termasuk ruang lingkup proyek utama.

## Larangan klaim
Jangan menyebut sistem poin, pembayaran, render otomatis, analisis media, atau ekspor MP4 sudah aktif sebelum fungsi tersebut benar-benar dibangun dan diuji.
