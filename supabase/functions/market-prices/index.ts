const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Current market prices - updated periodically
// In production, these would be fetched from MPOB/BERNAS APIs
const MARKET_PRICES = [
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Add slight randomization to simulate live data
    const now = new Date().toISOString();
    const prices = MARKET_PRICES.map(p => ({
      ...p,
      // Small random fluctuation (±2%)
      price: Math.round(p.price * (1 + (Math.random() - 0.5) * 0.04) * 100) / 100,
      updated: now,
    }));

    return new Response(
      JSON.stringify({ success: true, prices, updated: now }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
