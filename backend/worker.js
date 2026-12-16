import { handleGeminiVideo } from "./video.js";
import { handlePoints } from "./points.js";
export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "https://ujangjoehana-pixel.github.io",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Cf-Access-Jwt-Assertion",
      "Vary": "Origin"
    };
    const origin = request.headers.get("Origin");
    if (origin && origin !== "https://ujangjoehana-pixel.github.io") {
      return new Response("Origin not allowed", { status: 403 });
    }
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const path = new URL(request.url).pathname;
    // Read-only diagnostic endpoint: reports configuration presence only, never secret values.
    if (path === "/health" && request.method === "GET") {
      return Response.json({
        status: "worker_reachable",
        checks: {
          text_api_key_present: Boolean(env.GEMINI_API_KEY),
          cloudflare_access_required: env.CF_ACCESS_REQUIRED === "true",
          d1_binding_present: Boolean(env.DB),
          daily_points_allowance_configured: Number.isSafeInteger(Number(env.DAILY_POINTS_ALLOWANCE)) && Number(env.DAILY_POINTS_ALLOWANCE) >= 0,
          google_cloud_project_present: Boolean(env.GOOGLE_CLOUD_PROJECT),
          google_service_account_present: Boolean(env.GOOGLE_SERVICE_ACCOUNT_JSON),
          video_api_enabled: env.VIDEO_API_ENABLED === "true"
        },
        note: "Pemeriksaan konfigurasi saja; tidak menjalankan render, tidak mengubah saldo, dan tidak menguji kredensial provider."
      }, { headers: { ...cors, "Cache-Control": "no-store" } });
    }
    if (path.startsWith("/video/")) return handleGeminiVideo(request, env, cors);
    if (path.startsWith("/points/")) return handlePoints(request, env, cors);
    if (path !== "/run" || request.method !== "POST") {
      return Response.json({ error: "Gunakan POST /run atau GET /points/balance." }, { status: 404, headers: cors });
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
      job: String(body.job || "Buat video baru"), topic,
      genre: String(body.genre || "Otomatis"), visual: String(body.visual || "Otomatis"),
      duration: String(body.duration || "30 detik"), notes: String(body.notes || ""),
      reference_files: Array.isArray(body.reference_files) ? body.reference_files.map(x => String(x).slice(0, 200)) : []
    };
    const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const stages = [
      ["RAKA", "Riset dan ide", "Kembangkan konsep. Jika topik faktual, bedakan fakta yang diketahui dari hal yang perlu diverifikasi dan sertakan sumber/tautan yang perlu diperiksa. Jangan mengarang fakta atau sumber."],
      ["SINTA", "Naskah", "Berdasarkan hasil RAKA, buat hook, naskah lengkap sesuai durasi, narasi/dialog, judul, caption, dan CTA. Jaga bahasa alami Indonesia."],
      ["BIMA", "Storyboard", "Buat storyboard per adegan dengan durasi, visual, framing/kamera, lokasi, karakter, audio, dan transisi. Jaga konsistensi visual."],
      ["NAYA", "Persiapan klip Gemini Omni", "Ubah storyboard menjadi daftar klip siap-render untuk Gemini Omni 1.2 Flash. Setiap klip harus berdurasi 3–15 detik, rasio 9:16 atau 16:9, satu aksi utama, gerak kamera jelas, detail kontinuitas, prompt final, dan durasi. Pecah video lebih panjang menjadi beberapa klip berurutan. Jangan mengklaim klip dibuat, jangan menyebut provider fal.ai atau PixVerse, jangan memanggil API render pada tahap ini, dan jangan mengarang estimasi biaya."],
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
      let response;
      let data = {};
      // Retry temporary provider overload/rate-limit failures; never retry permanent 4xx errors.
      for (let attempt = 0; attempt < 3; attempt++) {
        response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] })
        });
        data = await response.json().catch(() => ({}));
        if (response.ok || ![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) break;
        await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
      }
      if (!response.ok) return Response.json({
        error: "Tahap " + name + " gagal diproses.", failed_stage: name, provider_status: response.status,
        detail: data.error?.message || "Provider tidak mengembalikan pesan kesalahan.", completed_stages: results
      }, { status: 502, headers: cors });
      const output = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n").trim();
      if (!output) return Response.json({ error: "Respons kosong pada tahap " + name, failed_stage: name, completed_stages: results }, { status: 502, headers: cors });
      results.push({ agent: name, role, output });
      previous = output;
    }
    return Response.json({
      status: "completed_text_workflow",
      note: "Lima tahap teks selesai. File referensi belum diunggah/dianalisis dan MP4 belum dirender.",
      model, brief, stages: results
    }, { headers: { ...cors, "Cache-Control": "no-store" } });
  }
};
