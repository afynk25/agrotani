// Demo data for admin account (afiqezad@gmail.com) ONLY
// All other users start at ZERO

export const ADMIN_EMAIL = "afiqezad@gmail.com";

export const isAdminDemo = (email?: string | null) => email === ADMIN_EMAIL;

// Wallet
export const DEMO_WALLET = {
  balance: 4250.00,
  total_earned: 5870.00,
  total_withdrawn: 1620.00,
};

export const DEMO_PENDING_COMMISSION = 320.00;

// Affiliate / Referral Stats
export const DEMO_REFERRAL_TIER1 = 350;
export const DEMO_REFERRAL_TIER2 = 850;
export const DEMO_TOTAL_REFERRALS = DEMO_REFERRAL_TIER1 + DEMO_REFERRAL_TIER2;

// Farm Assets
export const DEMO_FARM = {
  keluasan: 25.5, // hektar
  hasil: 35000, // kg
  pendapatan: 45500, // RM
  kos: 12800, // RM
  lokasi: "Bagan Serai, Perak",
  musim: "2025/2026",
};

// Generate 30 days of demo transactions
export const generateDemoTransactions = () => {
  const txs: Array<{
    id: string;
    type: string;
    amount: number;
    description: string;
    created_at: string;
  }> = [];

  const now = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString();

    // 2-4 T1 commissions per day
    const t1Count = 2 + Math.floor(Math.random() * 3);
    for (let j = 0; j < t1Count; j++) {
      txs.push({
        id: `demo-t1-${i}-${j}`,
        type: "commission",
        amount: 4.00,
        description: `Komisyen Tier 1 — Rujukan langsung`,
        created_at: dateStr,
      });
    }

    // 1-3 T2 commissions per day
    const t2Count = 1 + Math.floor(Math.random() * 3);
    for (let j = 0; j < t2Count; j++) {
      txs.push({
        id: `demo-t2-${i}-${j}`,
        type: "commission",
        amount: 1.00,
        description: `Komisyen Tier 2 — Rujukan rakan`,
        created_at: dateStr,
      });
    }
  }

  return txs.slice(0, 50); // Limit to 50 for display
};

// Generate demo commissions for Affiliate page
export const generateDemoCommissions = () => {
  const comms: Array<{
    id: string;
    type: string;
    amount: number;
    status: string;
    source_id: string | null;
    created_at: string;
  }> = [];

  const now = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString();

    const t1Count = 2 + Math.floor(Math.random() * 3);
    for (let j = 0; j < t1Count; j++) {
      comms.push({
        id: `demo-c1-${i}-${j}`,
        type: "subscription",
        amount: 4.00,
        status: i < 3 ? "pending" : "paid",
        source_id: null,
        created_at: dateStr,
      });
    }

    const t2Count = 1 + Math.floor(Math.random() * 3);
    for (let j = 0; j < t2Count; j++) {
      comms.push({
        id: `demo-c2-${i}-${j}`,
        type: "subscription",
        amount: 1.00,
        status: i < 3 ? "pending" : "paid",
        source_id: null,
        created_at: dateStr,
      });
    }
  }

  return comms.slice(0, 50);
};
