import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Users, DollarSign, Share2, Copy, Loader2, TrendingUp, Wallet } from "lucide-react";
import { isAdminDemo, DEMO_REFERRAL_TIER1, DEMO_REFERRAL_TIER2, DEMO_PENDING_COMMISSION, generateDemoCommissions } from "@/lib/demo-data";

const Affiliate = () => {
  const { user } = useAuth();
  const [affiliate, setAffiliate] = useState<any>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: affData } = await supabase.from("affiliate").select("*").eq("user_id", user.id).maybeSingle();
      if (affData) {
        setAffiliate(affData);
        const [refRes, comRes] = await Promise.all([
          supabase.from("referrals").select("*").eq("referrer_id", user.id).order("created_at", { ascending: false }),
          supabase.from("commissions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        ]);
        setReferrals(refRes.data || []);
        setCommissions(comRes.data || []);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const generateCode = async () => {
    if (!user) return;
    const code = (user.email?.split("@")[0]?.toUpperCase().slice(0, 6) || "USER") + Math.random().toString(36).slice(2, 6).toUpperCase();
    const { data, error } = await supabase.from("affiliate").insert({
      user_id: user.id,
      referral_code: code,
    } as any).select().single();
    if (error) { toast.error("Gagal menjana kod"); return; }
    setAffiliate(data);
    toast.success("Kod affiliate berjaya dijana!");
  };

  const copyLink = () => {
    if (!affiliate) return;
    const link = `${window.location.origin}/auth?ref=${affiliate.referral_code}`;
    navigator.clipboard.writeText(link);
    toast.success("Link disalin!");
  };

  const shareWhatsApp = () => {
    if (!affiliate) return;
    const link = `${window.location.origin}/auth?ref=${affiliate.referral_code}`;
    const text = `Cu, jom jadi rakan Pro Pakcik. Dengan RM20 sebulan, bendang cu selamat, ilmu penuh di dada, siap boleh buat duit sampingan RM4-RM5 kalau ajak kawan! Daftar sini: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const isDemoAdmin = isAdminDemo(user?.email);
  const totalEarning = isDemoAdmin ? 4250 : commissions.reduce((s, c) => s + Number(c.amount), 0);
  const pendingEarning = isDemoAdmin ? DEMO_PENDING_COMMISSION : commissions.filter((c) => c.status === "pending").reduce((s, c) => s + Number(c.amount), 0);
  const displayReferrals = isDemoAdmin ? DEMO_REFERRAL_TIER1 : referrals.length;
  const displayCommissions = isDemoAdmin ? generateDemoCommissions() : commissions;

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  if (!affiliate) {
    return (
      <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
        <PageHeader title="Program Affiliate" subtitle="Jana pendapatan dengan rujukan" />
        <div className="flex flex-col items-center py-12 text-center">
          <div className="w-20 h-20 rounded-3xl gradient-gold flex items-center justify-center mb-5">
            <Users className="w-10 h-10 text-foreground" />
          </div>
          <h2 className="text-lg font-extrabold text-foreground mb-2">Jana Pendapatan Pasif</h2>
          <p className="text-sm text-muted-foreground max-w-xs mb-6">
            Jana RM4.00 bagi setiap rakan yang melanggan Pro! Malah, dapat RM1.00 lagi dari rujukan rakan anda (Tier 2).
          </p>
          <Button onClick={generateCode} className="h-14 rounded-2xl px-8 font-bold gradient-gold text-foreground border-0">
            <Share2 className="w-5 h-5 mr-2" /> Aktifkan Affiliate
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Program Affiliate" subtitle="Panel affiliate anda" />

      {/* Referral Code Card */}
      <div className="bg-card rounded-2xl border border-border p-5 mb-5">
        <p className="text-xs text-muted-foreground font-medium mb-1">Kod Referral Anda</p>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl font-extrabold text-primary tracking-wider">{affiliate.referral_code}</span>
          <button onClick={copyLink} className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center hover:bg-accent/80">
            <Copy className="w-4 h-4 text-accent-foreground" />
          </button>
        </div>
        <div className="flex gap-2">
          <Button onClick={copyLink} variant="outline" size="sm" className="flex-1 h-10 rounded-xl text-xs gap-1 font-bold">
            <Copy className="w-3.5 h-3.5" /> Salin Link
          </Button>
          <Button onClick={shareWhatsApp} size="sm" className="flex-1 h-10 rounded-xl text-xs gap-1 font-bold bg-[hsl(142,70%,40%)] hover:bg-[hsl(142,70%,35%)]">
            <Share2 className="w-3.5 h-3.5" /> WhatsApp
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-card rounded-2xl p-4 border border-border text-center">
          <Users className="w-5 h-5 mx-auto text-primary mb-1" />
          <p className="text-xl font-extrabold text-foreground">{displayReferrals}</p>
          <p className="text-[10px] text-muted-foreground">T1 Rujukan</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border text-center">
          <DollarSign className="w-5 h-5 mx-auto text-primary mb-1" />
          <p className="text-xl font-extrabold text-foreground">RM{totalEarning.toFixed(0)}</p>
          <p className="text-[10px] text-muted-foreground">Jumlah</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border text-center">
          <Wallet className="w-5 h-5 mx-auto text-farm-yellow mb-1" />
          <p className="text-xl font-extrabold text-foreground">RM{pendingEarning.toFixed(0)}</p>
          <p className="text-[10px] text-muted-foreground">Pending</p>
        </div>
      </div>

      {/* Commission details */}
      <div className="bg-accent rounded-2xl p-4 mb-5">
        <p className="text-xs font-bold text-accent-foreground mb-2">💰 Kadar Komisyen (2 Tier)</p>
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Tier 1 — Rujukan Langsung (RM20)</span>
            <span className="font-bold text-foreground">RM4.00 setiap</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Tier 2 — Rujukan Rakan Anda</span>
            <span className="font-bold text-foreground">RM1.00 setiap</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Transaksi Servis</span>
            <span className="font-bold text-foreground">1% daripada harga</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Minimum Withdraw</span>
            <span className="font-bold text-foreground">RM100</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Caj Pengeluaran</span>
            <span className="font-bold text-foreground">RM1.00 setiap</span>
          </div>
        </div>
      </div>

      {/* Commission history */}
      <h3 className="text-sm font-bold text-foreground mb-3">Sejarah Komisyen</h3>
      {isDemoAdmin && (
        <div className="bg-accent rounded-2xl p-3 mb-4 text-center">
          <p className="text-xs text-muted-foreground">Tier 2 Rujukan: <strong className="text-foreground">{DEMO_REFERRAL_TIER2}</strong></p>
        </div>
      )}

      {displayCommissions.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">Belum ada komisyen. Kongsikan link anda!</p>
      ) : (
        <div className="space-y-2">
          {displayCommissions.map((c) => (
            <div key={c.id} className="bg-card rounded-xl border border-border p-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  {c.type === "subscription" ? "Signup Premium" : "Transaksi Servis"}
                </p>
                <p className="text-[10px] text-muted-foreground">{new Date(c.created_at).toLocaleDateString("ms-MY")}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-primary">+RM{Number(c.amount).toFixed(2)}</p>
                <p className={`text-[10px] font-semibold ${c.status === "paid" ? "text-primary" : "text-muted-foreground"}`}>
                  {c.status === "paid" ? "Dibayar" : "Pending"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Withdraw button */}
      {totalEarning >= 100 && (
        <Button className="w-full h-14 rounded-2xl font-bold mt-5 gradient-gold text-foreground border-0" onClick={() => toast.info("Fungsi withdraw akan datang. Hubungi admin untuk withdraw.")}>
          <Wallet className="w-5 h-5 mr-2" /> Withdraw (Min RM100)
        </Button>
      )}
    </div>
  );
};

export default Affiliate;
