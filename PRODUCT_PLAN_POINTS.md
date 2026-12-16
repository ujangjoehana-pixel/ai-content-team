# AI Content Team — Arah Produk dan Sistem Poin

## Keputusan produk
- Proyek utama: AI Content Team untuk membuat konten video pendek dari ide atau referensi.
- AI Clipper dikeluarkan dari proyek ini dan akan dibuat sebagai proyek terpisah.
- Model biaya berubah dari target Rp0 menjadi penggunaan layanan AI berbayar melalui sistem poin.
- Jangan mengaktifkan pembayaran atau pemotongan poin sebelum estimasi biaya, batas harian, dan persetujuan pengguna tersedia.

## Aturan poin yang disarankan
Pisahkan dua jenis poin agar adil dan mudah dipahami:
1. **Jatah poin harian paket**: direset setiap hari pukul 00.00 WIB; sisa jatah hari itu tidak dibawa ke hari berikutnya.
2. **Saldo poin top-up**: poin yang dibeli pengguna; tidak ikut reset harian dan hanya berkurang saat dipakai.

Setiap pekerjaan harus menampilkan estimasi poin sebelum dijalankan. Sistem wajib menolak pekerjaan jika saldo tidak cukup atau batas harian tercapai. Catat transaksi penggunaan dan pengembalian poin jika proses gagal. Jangan pernah mempercayai saldo yang hanya dihitung di browser.

## Pengamanan biaya
- Semua kunci API disimpan sebagai secret di backend, bukan di HTML/browser.
- Harga poin ditetapkan setelah biaya provider yang benar-benar dipilih diketahui; jangan mengarang rasio rupiah/poin.
- Terapkan batas pemakaian harian dan batas pengeluaran provider di sisi server.
- Minta persetujuan eksplisit sebelum pembelian paket, top-up, atau mengaktifkan provider berbayar.
- Tampilkan provider, jenis pekerjaan, estimasi poin, dan kemungkinan biaya tambahan sebelum eksekusi.
- Jika provider gagal, jangan memotong poin final; lakukan reservasi lalu settlement/refund berdasarkan pemakaian nyata.

## Urutan pembangunan
1. Pastikan satu alur produksi end-to-end benar-benar berjalan.
2. Pilih dan uji API video yang dapat menerima instruksi dari backend serta mengembalikan hasil render MP4.
3. Bangun akun pengguna dan penyimpanan saldo/transaksi server-side.
4. Tambahkan jatah poin harian, saldo top-up, batas harian, dan riwayat pemakaian.
5. Hubungkan agen RAKA → SINTA → BIMA → NAYA → DARA dalam satu alur.
6. Baru setelah satu alur berhasil, perluas mode random dan referensi.

## Kondisi saat dokumen dibuat
- Backend Cloudflare Worker yang ada memanggil Gemini API untuk lima tahap teks.
- Backend saat ini belum mengelola akun, saldo, pembayaran, atau poin.
- Backend saat ini belum mengirim media referensi ke AI dan belum merender MP4.
- Tautan Google Flow/Gemini di dashboard bukan integrasi otomatis.
- AI Clipper sudah dihapus dari antarmuka proyek utama; fitur clipper tidak termasuk ruang lingkup proyek ini.

## Larangan klaim
Jangan menyebut proyek sudah otomatis menghasilkan video, sudah memiliki sistem poin, atau sudah menerima pembayaran sampai fungsi tersebut benar-benar dibangun dan diuji.
