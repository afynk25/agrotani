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
    if (!user?.email) throw new Error("User not authenticated");

    const { order_id } = await req.json();
    if (!order_id) throw new Error("order_id required");

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });

    // Get order details
    const { data: order } = await supabaseClient.from("orders").select("*").eq("id", order_id).maybeSingle();
    if (!order) throw new Error("Order not found");

    // Get agent's Stripe account
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const { data: agent } = await supabaseAdmin.from("agents").select("stripe_account_id, nama").eq("id", order.agent_id).maybeSingle();

    const amountInSen = Math.round(Number(order.harga) * 100);
    // Commission: RM0.50 or 3%, whichever is higher
    const commissionSen = Math.max(50, Math.round(amountInSen * 0.03));
    const earningSen = amountInSen - commissionSen;

    // Check if agent has connected Stripe account
    const hasConnectedAccount = agent?.stripe_account_id;

    const sessionConfig: any = {
      customer_email: user.email,
      line_items: [{
        price_data: {
          currency: "myr",
          product_data: { name: `Servis Sawah - ${order.servis}` },
          unit_amount: amountInSen,
        },
        quantity: 1,
      }],
      mode: "payment",
      metadata: {
        order_id,
        commission: String(commissionSen),
        earning: String(earningSen),
        agent_id: order.agent_id,
      },
      success_url: `${req.headers.get("origin")}/tempahan?paid=true`,
      cancel_url: `${req.headers.get("origin")}/tempahan`,
    };

    // If agent has Stripe Connect, use destination charge for auto split
    if (hasConnectedAccount) {
      sessionConfig.payment_intent_data = {
        application_fee_amount: commissionSen,
        transfer_data: {
          destination: agent.stripe_account_id,
        },
      };
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    // Update order with payment info
    await supabaseAdmin.from("orders").update({
      payment_intent_id: session.id,
      payment_status: "processing",
      commission: commissionSen / 100,
      earning: earningSen / 100,
    }).eq("id", order_id);

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
