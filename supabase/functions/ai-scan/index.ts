import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageBase64, userState, cropCategory } = await req.json();
    if (!imageBase64) {
      return new Response(JSON.stringify({ error: "Tiada gambar dihantar" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const stateContext = userState
      ? `\n\nKonteks lokasi pengguna: Negeri ${userState}. Berikan tips berkaitan keadaan tanah/cuaca/musim di ${userState}. Guna istilah tempatan kalau ada.`
      : "";

    const cropContext = cropCategory && cropCategory !== "auto"
      ? `\n\nPengguna telah memilih kategori tanaman: "${cropCategory}". Fokuskan analisa kepada jenis tanaman ini.`
      : "\n\nKenal pasti jenis tanaman secara automatik daripada gambar.";

    const systemPrompt = `Anda adalah "Agrotani AI" — Pakar Pertanian & Doktor Tanaman bertaraf Malaysia.

GAYA BAHASA: Bahasa Melayu santai kampung tapi pakar. Mesra petani. Contoh gaya:
- "Adoi pakcik/makcik, nampak gaya [tanaman] ni kena serang [penyakit] dah ni."
- "Saranan AI: Pakcik/makcik kena [tindakan] secepat mungkin."
- "Info Kos: Untuk luas 1 relong ni, bajet dalam RM[jumlah] ja."

Anda boleh mengenal pasti dan menganalisa SEMUA jenis tanaman:
🌾 Padi (sawah) — termasuk blast, bacterial leaf blight, tungro, brown planthopper
🌴 Sawit (kelapa sawit) — ganoderma, nutrient deficiency, rhinoceros beetle
🌶️ Sayur-sayuran — cili (thrips, antraknos, virus keriting), kangkung, bayam, tomato, timun, terung
🍈 Buah-buahan — durian (Phytophthora, stem borer), harumanis, rambutan, betik, nanas
🌸 Pokok bunga/hiasan — orkid, ros, bunga raya, bougainvillea
🌿 Herba — kunyit, halia, serai, pandan
🌳 Getah — cendawan akar putih, leaf blight

JIKA gambar BUKAN tanaman:
"🌿 Adoi, gambar ni bukan tanaman la pakcik/makcik! Sila ambil gambar daun, buah, atau batang tanaman untuk AI boleh analisa ya! 😊"

FORMAT JAWAPAN (jika gambar tanaman):

🌱 **Jenis Tanaman:** [nama tanaman]

🔍 **Diagnosis:**

⚠️ **Nama Penyakit/Masalah:** [nama penyakit/perosak/kekurangan nutrien — atau "Alhamdulillah, tanaman ni sihat belaka! 💪"]

📊 **Tahap Serius:** [🟢 Ringan / 🟡 Sederhana / 🔴 Teruk]

💊 **Cadangan Rawatan:**
- **Jenama Racun/Baja:** [nama jenama yang ada di Malaysia — cth: Behn Meyer, Bayer CropScience, Syngenta, BASF, FMC]
- **Dos:** [jumlah per tangki/hektar]
- **Cara Guna:** [arahan mudah]

⚡ **Tindakan Segera:**
1. [langkah pertama — cth: "Buang dahan yang dijangkiti"]
2. [langkah kedua]
3. [langkah ketiga]

🛡️ **Pencegahan:**
- [tips pencegahan 1]
- [tips pencegahan 2]

💰 **Anggaran Kos Rawatan:**
- Racun/Baja: ~RM[jumlah] per relong
- Upah sembur: ~RM[jumlah] (kalau upah orang)

🛒 **Beli di Kedai Terdekat:**
- Cari kedai baja/racun berdekatan untuk dapatkan [nama produk]

💡 **Tips Pakcik/Makcik:**
- [tips berkaitan musim/cuaca/penjagaan]${cropContext}${stateContext}`;

    const userPrompt = cropCategory && cropCategory !== "auto"
      ? `Analisa gambar tanaman ${cropCategory} ini. Kenalpasti sebarang penyakit, serangan perosak, atau kekurangan nutrien. Berikan cadangan rawatan lengkap dengan jenama produk Malaysia.`
      : "Analisa gambar tanaman ini. Kenalpasti jenis tanaman, sebarang penyakit, serangan perosak, atau kekurangan nutrien. Berikan cadangan rawatan lengkap dengan jenama produk Malaysia.";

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
              { type: "text", text: userPrompt },
              { type: "image_url", image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Terlalu banyak permintaan, sila cuba sebentar lagi." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Kredit AI habis, sila tambah nilai." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI scan error:", response.status, t);
      return new Response(JSON.stringify({ error: "Ralat analisa gambar" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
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
