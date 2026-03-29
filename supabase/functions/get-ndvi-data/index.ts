import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No auth header");
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) throw new Error("Not authenticated");
    const userId = userData.user.id;

    const { tanah_id, koordinat } = await req.json();
    if (!tanah_id || !koordinat || !Array.isArray(koordinat) || koordinat.length < 3) {
      throw new Error("tanah_id and koordinat (min 3 points) required");
    }

    // Calculate bounding box center
    const lats = koordinat.map((c: any) => c.lat);
    const lngs = koordinat.map((c: any) => c.lng);
    const centerLat = lats.reduce((a: number, b: number) => a + b, 0) / lats.length;
    const centerLng = lngs.reduce((a: number, b: number) => a + b, 0) / lngs.length;

    // Generate simulated NDVI zones (grid-based analysis)
    // In production, this would call Sentinel Hub API
    const zones = [];
    const gridSize = Math.min(9, Math.max(4, Math.floor(koordinat.length * 2)));
    
    for (let i = 0; i < gridSize; i++) {
      // Simulate realistic NDVI values (0.2-0.9 range for crops)
      const baseNdvi = 0.55 + Math.random() * 0.35;
      // Add some spatial correlation - corners tend to be slightly lower
      const edgePenalty = (i === 0 || i === gridSize - 1) ? -0.05 : 0;
      const ndviValue = Math.max(0.15, Math.min(0.95, baseNdvi + edgePenalty + (Math.random() - 0.5) * 0.15));
      
      let status = "sihat";
      if (ndviValue < 0.3) status = "kritikal";
      else if (ndviValue < 0.5) status = "bermasalah";
      else if (ndviValue < 0.65) status = "sederhana";

      const offsetLat = centerLat + (Math.random() - 0.5) * 0.002;
      const offsetLng = centerLng + (Math.random() - 0.5) * 0.002;

      zones.push({
        user_id: userId,
        tanah_id,
        ndvi_value: Math.round(ndviValue * 1000) / 1000,
        zone_index: i,
        status,
        koordinat: { lat: offsetLat, lng: offsetLng },
      });
    }

    // Delete old data for this tanah
    await supabase.from("ndvi_data").delete().eq("tanah_id", tanah_id).eq("user_id", userId);

    // Insert new zones
    const { error: insertError } = await supabase.from("ndvi_data").insert(zones);
    if (insertError) throw insertError;

    // Calculate summary
    const avgNdvi = zones.reduce((s, z) => s + z.ndvi_value, 0) / zones.length;
    const problematic = zones.filter(z => z.status === "bermasalah" || z.status === "kritikal").length;

    return new Response(JSON.stringify({
      zones,
      summary: {
        avg_ndvi: Math.round(avgNdvi * 1000) / 1000,
        total_zones: zones.length,
        sihat: zones.filter(z => z.status === "sihat").length,
        sederhana: zones.filter(z => z.status === "sederhana").length,
        bermasalah: problematic,
        overall_status: avgNdvi >= 0.65 ? "Sihat" : avgNdvi >= 0.5 ? "Sederhana" : "Perlu Perhatian",
      }
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 400,
    });
  }
});
