import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const COMMISSION_L1 = 4.00;
const COMMISSION_L2 = 1.00;

const log = (step: string, details?: any) => {
  console.log(`[STRIPE-WEBHOOK] ${step}${details ? ` — ${JSON.stringify(details)}` : ""}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  if (!stripeKey) return new Response("Stripe not configured", { status: 500 });

  const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    const body = await req.text();
    const event = JSON.parse(body);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const metaType = session.metadata?.type;

      // ─── PRO SUBSCRIPTION PURCHASE ───
      if (metaType === "pro_subscription") {
        const userId = session.metadata?.user_id;
        if (!userId) {
          log("ERROR: No user_id in metadata");
          return new Response(JSON.stringify({ received: true }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        log("Pro subscription payment completed", { userId });

        // 1. Create the purchase record (30 days)
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        await supabase.from("purchases").insert({
          user_id: userId,
          amount: 20,
          currency: "myr",
          stripe_session_id: session.id,
          expires_at: expiresAt,
          is_active: true,
        });
        log("Purchase record created", { expiresAt });

        // 2. Commission distribution — find referrer chain
        const { data: referral } = await supabase
          .from("referrals")
          .select("referrer_id")
          .eq("referred_user_id", userId)
          .maybeSingle();

        if (referral?.referrer_id) {
          const l1UserId = referral.referrer_id;
          log("L1 referrer found", { l1UserId });

          // Get the paying user's email for description
          const { data: payingUser } = await supabase.auth.admin.getUserById(userId);
          const payerEmail = payingUser?.user?.email || "unknown";

          // Credit L1 wallet (RM4.00)
          await creditWallet(supabase, l1UserId, COMMISSION_L1, `Komisyen Langganan Pro (L1) - ${payerEmail}`);
          log("L1 commission credited", { l1UserId, amount: COMMISSION_L1 });

          // Record L1 commission
          await supabase.from("commissions").insert({
            user_id: l1UserId,
            type: "subscription",
            amount: COMMISSION_L1,
            status: "paid",
            source_id: userId,
          });

          // Update L1 affiliate total_earning
          await supabase.rpc("increment_affiliate_earning", { p_user_id: l1UserId, p_amount: COMMISSION_L1 }).catch(() => {
            log("No increment_affiliate_earning RPC, updating manually");
          });

          // Find L2 referrer (who referred the L1 user)
          const { data: l2Referral } = await supabase
            .from("referrals")
            .select("referrer_id")
            .eq("referred_user_id", l1UserId)
            .maybeSingle();

          if (l2Referral?.referrer_id) {
            const l2UserId = l2Referral.referrer_id;
            log("L2 referrer found", { l2UserId });

            // Credit L2 wallet (RM1.00)
            await creditWallet(supabase, l2UserId, COMMISSION_L2, `Komisyen Langganan Pro (L2) - ${payerEmail}`);
            log("L2 commission credited", { l2UserId, amount: COMMISSION_L2 });

            // Record L2 commission
            await supabase.from("commissions").insert({
              user_id: l2UserId,
              type: "subscription",
              amount: COMMISSION_L2,
              status: "paid",
              source_id: userId,
            });
          } else {
            log("No L2 referrer found — skipping L2 commission");
          }
        } else {
          log("No referrer found — organic signup, skipping commissions");
        }
      }

      // ─── MARKETPLACE ORDER PAYMENT ───
      const orderId = session.metadata?.order_id;
      if (orderId) {
        const earningSen = parseInt(session.metadata?.earning || "0");
        const agentId = session.metadata?.agent_id;

        await supabase.from("orders").update({
          payment_status: "paid",
          payment_intent_id: session.payment_intent || session.id,
        }).eq("id", orderId);

        if (agentId) {
          const { data: agent } = await supabase.from("agents").select("user_id").eq("id", agentId).maybeSingle();
          if (agent) {
            const earningRM = earningSen / 100;
            await creditWallet(supabase, agent.user_id, earningRM, `Pendapatan servis #${orderId}`);
          }
        }
      }
    }

    if (event.type === "payment_intent.payment_failed") {
      const pi = event.data.object;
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

/**
 * Credit a user's wallet. Creates wallet if it doesn't exist.
 */
async function creditWallet(
  supabase: any,
  userId: string,
  amount: number,
  description: string
) {
  // Get or create wallet
  let { data: wallet } = await supabase
    .from("wallet")
    .select("id, balance, total_earned")
    .eq("user_id", userId)
    .maybeSingle();

  if (!wallet) {
    const { data: newWallet } = await supabase
      .from("wallet")
      .insert({ user_id: userId, balance: 0, total_earned: 0, total_withdrawn: 0 })
      .select("id, balance, total_earned")
      .single();
    wallet = newWallet;
  }

  if (!wallet) {
    log("ERROR: Could not create wallet for user", { userId });
    return;
  }

  // Update balance
  const newBalance = Number(wallet.balance) + amount;
  const newTotalEarned = Number(wallet.total_earned) + amount;

  await supabase.from("wallet").update({
    balance: Math.round(newBalance * 100) / 100,
    total_earned: Math.round(newTotalEarned * 100) / 100,
  }).eq("id", wallet.id);

  // Record transaction
  await supabase.from("wallet_transactions").insert({
    user_id: userId,
    type: "commission",
    amount: Math.round(amount * 100) / 100,
    description,
  });
}
