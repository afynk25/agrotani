import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Build context-aware system prompt
    let systemPrompt = `Anda adalah pakar pertanian padi di Malaysia bernama "Pakcik Ejat" dari Agrotani.my. Jawab dalam Bahasa Melayu, ringkas, praktikal dan mesra petani. Berikan cadangan yang boleh dilaksanakan berdasarkan pengalaman sebenar petani Malaysia.

Panduan:
- Jika soalan berkaitan baja, berikan nama baja yang mudah didapati di Malaysia (Urea, TSP, MOP, Compound NPK)
- Jika berkaitan musim, gunakan konteks iklim Malaysia (musim hujan Okt-Mar, kering Apr-Sep)
- Jika berkaitan harga, gunakan harga pasaran semasa Malaysia
- Berikan anggaran kos dan hasil yang realistik`;

    // Add user context if available
    if (context) {
      systemPrompt += `\n\nKonteks pengguna:`;
      if (context.keluasan) systemPrompt += `\n- Jumlah keluasan tanah: ${context.keluasan} hektar`;
      if (context.hasil) systemPrompt += `\n- Jumlah hasil terkini: ${context.hasil} kg`;
      if (context.pendapatan) systemPrompt += `\n- Pendapatan: RM ${context.pendapatan}`;
      if (context.kos) systemPrompt += `\n- Kos operasi: RM ${context.kos}`;
      if (context.negeri) systemPrompt += `\n- Negeri: ${context.negeri}`;
      if (context.jenisTanaman) systemPrompt += `\n- Jenis tanaman: ${context.jenisTanaman}`;
      if (context.cuaca) systemPrompt += `\n- Cuaca semasa: Suhu ${context.cuaca.suhu}°C, Hujan ${context.cuaca.hujan}mm, Kelembapan ${context.cuaca.kelembapan}%`;
      systemPrompt += `\n\nGunakan konteks di atas untuk memberikan cadangan yang lebih tepat dan spesifik.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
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
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "Ralat AI gateway" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Ralat tidak diketahui" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
