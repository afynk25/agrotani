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
    return new Response("Stripe not configured", { status: 500 });
  }

  const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    const body = await req.text();
    
    // Parse the event (webhook signature verification optional for now)
    const event = JSON.parse(body);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const orderId = session.metadata?.order_id;
      const earningSen = parseInt(session.metadata?.earning || "0");
      const commissionSen = parseInt(session.metadata?.commission || "0");
      const agentId = session.metadata?.agent_id;

      if (orderId) {
        // Update order payment status
        await supabase.from("orders").update({
          payment_status: "paid",
          payment_intent_id: session.payment_intent || session.id,
        }).eq("id", orderId);

        // Update agent wallet if agent exists
        if (agentId) {
          const { data: agent } = await supabase.from("agents").select("user_id").eq("id", agentId).maybeSingle();
          if (agent) {
            const earningRM = earningSen / 100;
            const { data: wallet } = await supabase.from("wallet").select("*").eq("user_id", agent.user_id).maybeSingle();
            if (wallet) {
              await supabase.from("wallet").update({
                balance: Number(wallet.balance) + earningRM,
                total_earned: Number(wallet.total_earned) + earningRM,
              }).eq("id", wallet.id);
            }
          }
        }
      }
    }

    if (event.type === "payment_intent.payment_failed") {
      const pi = event.data.object;
      // Try to find order by payment_intent_id
      const { data: orders } = await supabase.from("orders").select("id").eq("payment_intent_id", pi.id).limit(1);
      if (orders && orders.length > 0) {
        await supabase.from("orders").update({ payment_status: "failed" }).eq("id", orders[0].id);
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
