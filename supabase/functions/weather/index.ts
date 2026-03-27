import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { lat, lon } = await req.json();
    if (!lat || !lon) throw new Error("lat and lon required");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Use Open-Meteo (free, no API key needed)
    const currentUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia/Kuala_Lumpur&forecast_days=7`;

    const weatherResp = await fetch(currentUrl);
    if (!weatherResp.ok) throw new Error("Weather API error");
    const weatherData = await weatherResp.json();

    const current = weatherData.current;
    const daily = weatherData.daily;

    // Build forecast array
    const forecast = daily.time.map((date: string, i: number) => ({
      tarikh: date,
      suhu_max: daily.temperature_2m_max[i],
      suhu_min: daily.temperature_2m_min[i],
      hujan_mm: daily.precipitation_sum[i],
      kod_cuaca: daily.weather_code[i],
    }));

    // AI analysis of weather for farming
    const weatherSummary = `Suhu: ${current.temperature_2m}°C, Kelembapan: ${current.relative_humidity_2m}%, Hujan: ${current.precipitation}mm, Angin: ${current.wind_speed_10m}km/j. Ramalan 3 hari: ${forecast.slice(0, 3).map((f: any) => `${f.tarikh}: ${f.suhu_min}-${f.suhu_max}°C, hujan ${f.hujan_mm}mm`).join('; ')}`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: "Anda pakar pertanian padi Malaysia. Berikan 2-3 cadangan ringkas berdasarkan cuaca semasa untuk petani. Jawab dalam Bahasa Melayu, maksimum 3 ayat. Format: senarai pendek.",
          },
          {
            role: "user",
            content: `Data cuaca sawah saya: ${weatherSummary}. Apa cadangan anda?`,
          },
        ],
      }),
    });

    let cadangan = "";
    if (aiResp.ok) {
      const aiData = await aiResp.json();
      cadangan = aiData.choices?.[0]?.message?.content || "";
    }

    return new Response(
      JSON.stringify({
        semasa: {
          suhu: current.temperature_2m,
          kelembapan: current.relative_humidity_2m,
          hujan: current.precipitation,
          angin: current.wind_speed_10m,
          kod_cuaca: current.weather_code,
        },
        ramalan: forecast,
        cadangan_ai: cadangan,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("weather error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Ralat" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
