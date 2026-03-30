import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header");

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(userError.message);
    const user = userData.user;
    if (!user) throw new Error("User not authenticated");

    // Check for active purchase that hasn't expired
    const now = new Date().toISOString();
    const { data: purchases, error: purchaseError } = await supabaseClient
      .from("purchases")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .gte("expires_at", now)
      .order("expires_at", { ascending: false })
      .limit(1);

    if (purchaseError) throw purchaseError;

    const hasActive = purchases && purchases.length > 0;
    let expiresAt = null;
    let daysLeft = null;

    if (hasActive) {
      expiresAt = purchases[0].expires_at;
      const diff = new Date(expiresAt).getTime() - Date.now();
      daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
    }

    // Auto-deactivate expired purchases
    await supabaseClient
      .from("purchases")
      .update({ is_active: false })
      .eq("user_id", user.id)
      .eq("is_active", true)
      .lt("expires_at", now);

    return new Response(JSON.stringify({
      subscribed: hasActive,
      subscription_end: expiresAt,
      days_left: daysLeft,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
