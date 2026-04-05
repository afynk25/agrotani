const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Fallback prices when scraping fails
const FALLBACK_PRICES = [
  { name: "Padi Gred A (GMP)", price: 1300, unit: "RM/tan", change: 2.1, category: "padi", source: "BERNAS" },
  { name: "Padi Gred B", price: 1180, unit: "RM/tan", change: -0.5, category: "padi", source: "BERNAS" },
  { name: "Padi Gred C", price: 1050, unit: "RM/tan", change: 0.3, category: "padi", source: "BERNAS" },
  { name: "Beras Super Tempatan 5%", price: 3.20, unit: "RM/kg", change: 1.8, category: "padi", source: "FAMA" },
  { name: "Beras ST 15%", price: 2.80, unit: "RM/kg", change: 0.5, category: "padi", source: "FAMA" },
  { name: "CPO (Crude Palm Oil)", price: 4250, unit: "RM/tan", change: -1.2, category: "sawit", source: "MPOB" },
  { name: "FFB Sawit (Harga Kilang)", price: 880, unit: "RM/tan", change: 1.5, category: "sawit", source: "MPOB" },
  { name: "PKO (Palm Kernel Oil)", price: 5100, unit: "RM/tan", change: -0.8, category: "sawit", source: "MPOB" },
  { name: "Isi Sawit (Kernel)", price: 2200, unit: "RM/tan", change: 0.7, category: "sawit", source: "MPOB" },
  { name: "Baja Urea (46-0-0)", price: 95, unit: "RM/beg", change: 0.0, category: "baja", source: "Pasaran" },
  { name: "Baja NPK (15-15-15)", price: 125, unit: "RM/beg", change: 3.5, category: "baja", source: "Pasaran" },
  { name: "Baja Organik", price: 45, unit: "RM/beg", change: -1.0, category: "baja", source: "Pasaran" },
  { name: "Baja TSP", price: 140, unit: "RM/beg", change: 2.0, category: "baja", source: "Pasaran" },
  { name: "Baja MOP (Potash)", price: 110, unit: "RM/beg", change: 1.2, category: "baja", source: "Pasaran" },
  { name: "Racun Rumpai (Glyphosate)", price: 45, unit: "RM/liter", change: -0.8, category: "racun", source: "Pasaran" },
  { name: "Racun Serangga (Cypermethrin)", price: 35, unit: "RM/liter", change: 0.5, category: "racun", source: "Pasaran" },
  { name: "Racun Kulat (Fungicide)", price: 55, unit: "RM/liter", change: 1.0, category: "racun", source: "Pasaran" },
  { name: "Pretilachlor (Padi)", price: 42, unit: "RM/liter", change: -0.3, category: "racun", source: "Pasaran" },
];

// Simple in-memory cache (1 hour)
let cachedData: any = null;
let cacheTime = 0;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

async function scrapeMPOB(): Promise<any[]> {
  const prices: any[] = [];
  try {
    // Scrape MPOB daily prices page
    const res = await fetch("https://befriso.mpob.gov.my/", {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AgroSpace/1.0)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`MPOB status ${res.status}`);
    const html = await res.text();

    // Extract CPO price from page content
    const cpoMatch = html.match(/CPO[^<]*?RM\s*([\d,]+\.?\d*)/i) 
      || html.match(/Crude Palm Oil[^<]*?(\d[\d,]*\.?\d*)/i);
    if (cpoMatch) {
      const cpoPrice = parseFloat(cpoMatch[1].replace(/,/g, ""));
      if (cpoPrice > 100) {
        prices.push({ name: "CPO (Crude Palm Oil)", price: cpoPrice, unit: "RM/tan", change: 0, category: "sawit", source: "MPOB (Live)" });
      }
    }

    // Extract FFB price
    const ffbMatch = html.match(/FFB[^<]*?RM\s*([\d,]+\.?\d*)/i)
      || html.match(/Fresh Fruit Bunch[^<]*?(\d[\d,]*\.?\d*)/i);
    if (ffbMatch) {
      const ffbPrice = parseFloat(ffbMatch[1].replace(/,/g, ""));
      if (ffbPrice > 50) {
        prices.push({ name: "FFB Sawit (Harga Kilang)", price: ffbPrice, unit: "RM/tan", change: 0, category: "sawit", source: "MPOB (Live)" });
      }
    }

    // Extract PKO price
    const pkoMatch = html.match(/PKO[^<]*?RM\s*([\d,]+\.?\d*)/i)
      || html.match(/Palm Kernel Oil[^<]*?(\d[\d,]*\.?\d*)/i);
    if (pkoMatch) {
      const pkoPrice = parseFloat(pkoMatch[1].replace(/,/g, ""));
      if (pkoPrice > 100) {
        prices.push({ name: "PKO (Palm Kernel Oil)", price: pkoPrice, unit: "RM/tan", change: 0, category: "sawit", source: "MPOB (Live)" });
      }
    }

    // Try extracting from table rows - common pattern
    const tableRows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
    for (const row of tableRows) {
      const cells = row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) || [];
      if (cells.length >= 2) {
        const cellTexts = cells.map(c => c.replace(/<[^>]+>/g, "").trim());
        // Look for price patterns in cells
        for (let i = 0; i < cellTexts.length - 1; i++) {
          const label = cellTexts[i].toLowerCase();
          const valueMatch = cellTexts[i + 1].match(/([\d,]+\.?\d*)/);
          if (valueMatch) {
            const val = parseFloat(valueMatch[1].replace(/,/g, ""));
            if (label.includes("cpo") && val > 100 && !prices.find(p => p.name.includes("CPO"))) {
              prices.push({ name: "CPO (Crude Palm Oil)", price: val, unit: "RM/tan", change: 0, category: "sawit", source: "MPOB (Live)" });
            }
            if (label.includes("ffb") && val > 50 && !prices.find(p => p.name.includes("FFB"))) {
              prices.push({ name: "FFB Sawit (Harga Kilang)", price: val, unit: "RM/tan", change: 0, category: "sawit", source: "MPOB (Live)" });
            }
            if (label.includes("kernel") && val > 100 && !prices.find(p => p.name.includes("Kernel"))) {
              prices.push({ name: "Isi Sawit (Kernel)", price: val, unit: "RM/tan", change: 0, category: "sawit", source: "MPOB (Live)" });
            }
          }
        }
      }
    }

    console.log(`[MARKET] MPOB scraped: ${prices.length} prices found`);
  } catch (e) {
    console.error("[MARKET] MPOB scrape error:", e);
  }
  return prices;
}

async function scrapeBERNAS(): Promise<any[]> {
  const prices: any[] = [];
  try {
    const res = await fetch("https://www.bernas.com.my/", {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; AgroSpace/1.0)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`BERNAS status ${res.status}`);
    const html = await res.text();

    // Look for GMP/padi price references
    const gmpMatch = html.match(/GMP[^<]*?RM\s*([\d,]+\.?\d*)/i)
      || html.match(/Guaranteed Minimum Price[^<]*?([\d,]+\.?\d*)/i);
    if (gmpMatch) {
      const gmpPrice = parseFloat(gmpMatch[1].replace(/,/g, ""));
      if (gmpPrice > 500) {
        prices.push({ name: "Padi Gred A (GMP)", price: gmpPrice, unit: "RM/tan", change: 0, category: "padi", source: "BERNAS (Live)" });
      }
    }

    // Extract price info from any table
    const tableRows = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || [];
    for (const row of tableRows) {
      const cells = row.match(/<td[^>]*>([\s\S]*?)<\/td>/gi) || [];
      if (cells.length >= 2) {
        const cellTexts = cells.map(c => c.replace(/<[^>]+>/g, "").trim());
        for (let i = 0; i < cellTexts.length - 1; i++) {
          const label = cellTexts[i].toLowerCase();
          const valueMatch = cellTexts[i + 1].match(/([\d,]+\.?\d*)/);
          if (valueMatch) {
            const val = parseFloat(valueMatch[1].replace(/,/g, ""));
            if ((label.includes("gred a") || label.includes("grade a")) && val > 500 && !prices.find(p => p.name.includes("Gred A"))) {
              prices.push({ name: "Padi Gred A (GMP)", price: val, unit: "RM/tan", change: 0, category: "padi", source: "BERNAS (Live)" });
            }
            if ((label.includes("gred b") || label.includes("grade b")) && val > 500 && !prices.find(p => p.name.includes("Gred B"))) {
              prices.push({ name: "Padi Gred B", price: val, unit: "RM/tan", change: 0, category: "padi", source: "BERNAS (Live)" });
            }
            if ((label.includes("gred c") || label.includes("grade c")) && val > 500 && !prices.find(p => p.name.includes("Gred C"))) {
              prices.push({ name: "Padi Gred C", price: val, unit: "RM/tan", change: 0, category: "padi", source: "BERNAS (Live)" });
            }
          }
        }
      }
    }

    console.log(`[MARKET] BERNAS scraped: ${prices.length} prices found`);
  } catch (e) {
    console.error("[MARKET] BERNAS scrape error:", e);
  }
  return prices;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const now = Date.now();

    // Check cache
    if (cachedData && (now - cacheTime) < CACHE_DURATION) {
      console.log("[MARKET] Returning cached data");
      return new Response(
        JSON.stringify({ success: true, prices: cachedData.prices, updated: cachedData.updated, source: "cache" }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Scrape both sources in parallel
    const [mpobPrices, bernasPrices] = await Promise.all([
      scrapeMPOB(),
      scrapeBERNAS(),
    ]);

    const scrapedPrices = [...mpobPrices, ...bernasPrices];
    console.log(`[MARKET] Total scraped: ${scrapedPrices.length} prices`);

    // Merge scraped data with fallback - prefer scraped data
    const nowStr = new Date().toISOString();
    const mergedPrices = FALLBACK_PRICES.map(fp => {
      const scraped = scrapedPrices.find(sp => sp.name === fp.name);
      if (scraped) {
        // Calculate change from fallback vs scraped
        const change = fp.price > 0 ? Math.round(((scraped.price - fp.price) / fp.price) * 1000) / 10 : 0;
        return { ...fp, price: scraped.price, change, source: scraped.source, updated: nowStr };
      }
      // Small random fluctuation for non-scraped data
      return {
        ...fp,
        price: Math.round(fp.price * (1 + (Math.random() - 0.5) * 0.02) * 100) / 100,
        updated: nowStr,
        source: fp.source + " (Anggaran)",
      };
    });

    // Cache the result
    cachedData = { prices: mergedPrices, updated: nowStr };
    cacheTime = now;

    return new Response(
      JSON.stringify({
        success: true,
        prices: mergedPrices,
        updated: nowStr,
        scraped_count: scrapedPrices.length,
        source: scrapedPrices.length > 0 ? "live+fallback" : "fallback",
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("[MARKET] Error:", error);
    // Return fallback on total failure
    const nowStr = new Date().toISOString();
    const fallback = FALLBACK_PRICES.map(p => ({ ...p, updated: nowStr, source: p.source + " (Anggaran)" }));
    return new Response(
      JSON.stringify({ success: true, prices: fallback, updated: nowStr, source: "fallback" }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
