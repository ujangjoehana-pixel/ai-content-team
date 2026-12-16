import { handleGeminiVideo } from "./video.js";
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://ujangjoehana-pixel.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    const origin = request.headers.get("Origin");
    if (origin && origin !== "https://ujangjoehana-pixel.github.io") {
      return new Response("Origin not allowed", { status: 403 });
    }
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (new URL(request.url).pathname.startsWith("/video/")) return handleGeminiVideo(request, env, cors);
    if (new URL(request.url).pathname !== "/run" || request.method !== "POST") {
      return Response.json({ error: "Use POST /run" }, { status: 404, headers: cors });
    }
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: "Backend belum dikonfigurasi: secret GEMINI_API_KEY belum dipasang." }, { status: 503, headers: cors });
    }
    let body;
    try { body = await request.json(); } catch {
      return Response.json({ error: "Body harus berupa JSON yang valid." }, { status: 400, headers: cors });
    }
    const topic = String(body.topic || "").trim();
    if (!topic || topic.length > 3000) {
      return Response.json({ error: "Topik wajib diisi (maksimal 3.000 karakter)." }, { status: 400, headers: cors });
    }
    const brief = {
      job: String(body.job || "Buat video baru"),
      topic,
      genre: String(body.genre || "Otomatis"),
      visual: String(body.visual || "Otomatis"),
      duration: String(body.duration || "30 detik"),
      notes: String(body.notes || ""),
      reference_files: Array.isArray(body.reference_files) ? body.reference_files.map(x => String(x).slice(0, 200)) : []
    };
    const model = env.GEMINI_MODEL || "gemini-2.5-flash";
    const stages = [
      ["RAKA", "Riset dan ide", "Kembangkan konsep. Jika topik faktual, bedakan fakta yang diketahui dari hal yang perlu diverifikasi dan sertakan sumber/tautan yang perlu diperiksa. Jangan mengarang fakta atau sumber."],
      ["SINTA", "Naskah", "Berdasarkan hasil RAKA, buat hook, naskah lengkap sesuai durasi, narasi/dialog, judul, caption, dan CTA. Jaga bahasa alami Indonesia."],
      ["BIMA", "Storyboard", "Buat storyboard per adegan dengan durasi, visual, framing/kamera, lokasi, karakter, audio, dan transisi. Jaga konsistensi visual."],
      ["NAYA", "Rencana render", "Siapkan rencana render melalui provider fal.ai / PixVerse V7. Sertakan prompt video, rasio, resolusi, durasi yang didukung, dan estimasi biaya provider jika tarif tersedia. Jangan memanggil API render pada tahap ini, jangan menganggap poin sudah aktif, dan jangan mengklaim video telah dirender."],
      ["DARA", "Editing dan QC", "Buat urutan editing, subtitle, audio, daftar pemeriksaan kualitas, dan spesifikasi ekspor. Tegaskan bahwa MP4 belum ada sampai benar-benar di-render."]
    ];
    const results = [];
    let previous = "";
    for (const [name, role, task] of stages) {
      const prompt = [
        "Anda adalah anggota tim produksi konten AI. Kerjakan hanya tahap Anda.",
        "Brief pengguna: " + JSON.stringify(brief),
        "Tahap sebelumnya: " + (previous || "Belum ada; Anda tahap pertama."),
        "Tugas: " + task,
        "Aturan: jangan mengarang hasil kerja yang belum dilakukan; beri label asumsi; output ringkas tetapi dapat langsung dipakai."
      ].join("\n\n");
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] })
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return Response.json({
          error: "Tahap " + name + " gagal diproses.",
          failed_stage: name,
          provider_status: response.status,
          detail: data.error?.message || "Provider tidak mengembalikan pesan kesalahan.",
          completed_stages: results
        }, { status: 502, headers: cors });
      }
      const output = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n").trim();
      if (!output) {
        return Response.json({ error: "Respons kosong pada tahap " + name, failed_stage: name, completed_stages: results }, { status: 502, headers: cors });
      }
      results.push({ agent: name, role, output });
      previous = output;
    }
    return Response.json({
      status: "completed_text_workflow",
      note: "Lima tahap teks selesai. Tidak ada file referensi yang dianalisis dan tidak ada MP4 yang dirender oleh endpoint ini.",
      model,
      brief,
      stages: results
    }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }
};
ai-content-team.ujangjoehana.workers.dev
