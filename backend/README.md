# AI Content Team — Backend tahap 1

Backend ini menjalankan lima tahap teks secara berurutan: RAKA, SINTA, BIMA, NAYA, DARA. Ini **belum** mengunggah/menganalisis file referensi, mengendalikan Google Flow, memotong video, atau merender MP4.

## Persyaratan
- Akun Cloudflare Workers.
- Gemini API key dari Google AI Studio.
- Periksa halaman harga dan batas gratis model yang dipilih. Jangan menganggap semua akun/model memiliki kuota gratis. Jika konsol menampilkan biaya atau perlu upgrade, jangan lanjutkan untuk target Rp0.

## Pasang
1. Buat Worker baru di Cloudflare.
2. Salin isi `worker.js` ke editor Worker, lalu deploy.
3. Di Settings → Variables and Secrets, tambahkan secret bernama `GEMINI_API_KEY`. Jangan pernah menaruh key di GitHub atau HTML.
4. Opsional: tambahkan variable `GEMINI_MODEL`, misalnya `gemini-2.5-flash`. Pastikan model tersedia pada akun dan memiliki ketentuan biaya yang sesuai.
5. Uji dengan POST ke `/run` menggunakan JSON:

```json
{
  "topic": "Fakta unik Danau Sunter",
  "job": "Buat video baru",
  "genre": "Fakta / dokumenter",
  "visual": "Dokumenter",
  "duration": "30 detik",
  "notes": "Bahasa Indonesia, vertikal 9:16"
}
```

## Keamanan dan batasan
- CORS hanya mengizinkan GitHub Pages proyek ini.
- Endpoint hanya menerima POST ke `/run`.
- API key hanya dibaca dari secret Worker.
- Jangan kirim data rahasia atau foto orang tanpa izin.
- Versi ini hanya memproses teks. Field daftar file hanya metadata/nama file; isi file tidak dikirim.
- NAYA hanya menyiapkan instruksi render. DARA hanya menyiapkan rencana editing/QC. MP4 belum dibuat.
- Untuk tahap berikutnya, perlu endpoint unggah media yang aman, analisis gambar/video, penyimpanan sementara, dan integrasi renderer. Jalur itu harus diuji terpisah agar biaya tetap Rp0.

## Pengembangan lokal
Gunakan Wrangler dan simpan secret secara lokal melalui mekanisme secret Wrangler; jangan commit file rahasia.
