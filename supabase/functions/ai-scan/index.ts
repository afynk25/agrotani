import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageBase64, userState } = await req.json();
    if (!imageBase64) {
      return new Response(JSON.stringify({ error: "Tiada gambar dihantar" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const stateContext = userState
      ? `\n\nKonteks lokasi pengguna: Negeri ${userState}. Jika relevan, berikan tips berkaitan keadaan tanah/cuaca/musim di ${userState}.`
      : "";

    const systemPrompt = `Anda adalah "Agrotani AI" — Pakar Pertanian & Penyakit Tanaman Global bertaraf Malaysia.

Anda boleh mengenal pasti dan menganalisa SEMUA jenis tanaman termasuk:
- Padi (sawah)
- Sawit (kelapa sawit)
- Getah
- Sayur-sayuran (kangkung, bayam, cili, tomato, dll)
- Buah-buahan (durian, harumanis, rambutan, betik, dll)
- Pokok bunga / hiasan (orkid, ros, bunga raya, dll)
- Tanaman herba (kunyit, halia, serai, dll)

GAYA BAHASA: Bahasa Melayu santai tapi pakar. Mesra petani, ringkas & jelas.

JIKA gambar BUKAN tanaman (contoh: orang, kereta, bangunan), jawab dengan sopan:
"🌿 Gambar ini bukan tanaman. Sila muat naik gambar daun, buah, atau bahagian tanaman untuk analisa yang tepat ya!"

FORMAT JAWAPAN (jika gambar tanaman):

🌱 **Jenis Tanaman:** [nama tanaman yang dikesan]

⚠️ **Masalah Dikesan:** [nama penyakit/perosak/kekurangan nutrien — atau "Tiada masalah dikesan, tanaman kelihatan sihat!"]

📊 **Tahap Keterukan:** [Ringan / Sederhana / Teruk]

💊 **Rawatan Segera:**
- [langkah 1]
- [langkah 2]
- [langkah 3]

🛡️ **Pencegahan:**
- [tips pencegahan 1]
- [tips pencegahan 2]

💡 **Tips Tambahan:**
- [tips berkaitan penjagaan tanaman tersebut]${stateContext}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analisa gambar tanaman ini. Kenalpasti jenis tanaman, sebarang penyakit, serangan perosak, atau kekurangan nutrien. Berikan cadangan rawatan dan pencegahan.",
              },
              {
                type: "image_url",
                image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Terlalu banyak permintaan, sila cuba sebentar lagi." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Kredit AI habis, sila tambah nilai." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI scan error:", response.status, t);
      return new Response(JSON.stringify({ error: "Ralat analisa gambar" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "Tidak dapat menganalisa gambar.";

    return new Response(JSON.stringify({ result: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("scan error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Ralat tidak diketahui" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
