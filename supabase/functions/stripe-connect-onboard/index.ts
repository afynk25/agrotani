import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) {
    return new Response(JSON.stringify({ error: "Stripe not configured" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    const authHeader = req.headers.get("Authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const { data: { user } } = await supabaseClient.auth.getUser(token);
    if (!user) throw new Error("Not authenticated");

    const { action, return_url } = await req.json();
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Get agent record
    const { data: agent } = await supabaseClient
      .from("agents")
      .select("id, stripe_account_id, nama")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!agent) throw new Error("Agent not found. Please register first.");

    if (action === "create_account") {
      // Create Express account if not exists
      let accountId = agent.stripe_account_id;

      if (!accountId) {
        const account = await stripe.accounts.create({
          type: "express",
          country: "MY",
          email: user.email,
          capabilities: {
            transfers: { requested: true },
          },
          business_type: "individual",
          metadata: { agent_id: agent.id, user_id: user.id },
        });
        accountId = account.id;

        // Save to database using service role
        const supabaseAdmin = createClient(
          Deno.env.get("SUPABASE_URL") ?? "",
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );
        await supabaseAdmin.from("agents").update({ stripe_account_id: accountId }).eq("id", agent.id);
      }

      // Generate onboarding link
      const accountLink = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: return_url || "https://smartfarmpadi.lovable.app/daftar-agent",
        return_url: return_url || "https://smartfarmpadi.lovable.app/dashboard-agent",
        type: "account_onboarding",
      });

      return new Response(JSON.stringify({ url: accountLink.url, account_id: accountId }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "check_status") {
      if (!agent.stripe_account_id) {
        return new Response(JSON.stringify({ connected: false, charges_enabled: false, payouts_enabled: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const account = await stripe.accounts.retrieve(agent.stripe_account_id);
      return new Response(JSON.stringify({
        connected: true,
        charges_enabled: account.charges_enabled,
        payouts_enabled: account.payouts_enabled,
        details_submitted: account.details_submitted,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "dashboard_link") {
      if (!agent.stripe_account_id) throw new Error("No Stripe account");
      const loginLink = await stripe.accounts.createLoginLink(agent.stripe_account_id);
      return new Response(JSON.stringify({ url: loginLink.url }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error("Invalid action");
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
