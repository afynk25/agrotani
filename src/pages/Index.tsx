import { useEffect, useState } from "react";
import { MapPin, Calculator, Bot, ScanLine, Wallet, Wheat, LogOut, Crown } from "lucide-react";
import QuickAction from "@/components/QuickAction";
import StatCard from "@/components/StatCard";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import farmHero from "@/assets/farm-hero.jpg";

const Index = () => {
  const { user, signOut } = useAuth();
  const { isPremium, startCheckout, openPortal } = useSubscription();
  const [stats, setStats] = useState({ keluasan: 0, hasil: 0, pendapatan: 0, kos: 0 });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [tanahRes, hasilRes, kosRes] = await Promise.all([
        supabase.from("tanah").select("keluasan").eq("user_id", user.id),
        supabase.from("hasil").select("hasil_kg, pendapatan_rm").eq("user_id", user.id),
        supabase.from("kos").select("jumlah_rm").eq("user_id", user.id),
      ]);
      const keluasan = (tanahRes.data || []).reduce((s, t) => s + Number(t.keluasan), 0);
      const hasil = (hasilRes.data || []).reduce((s, h) => s + Number(h.hasil_kg), 0);
      const pendapatan = (hasilRes.data || []).reduce((s, h) => s + Number(h.pendapatan_rm), 0);
      const kos = (kosRes.data || []).reduce((s, k) => s + Number(k.jumlah_rm), 0);
      setStats({ keluasan, hasil, pendapatan, kos });
    };
    load();
  }, [user]);

  return (
    <div className="min-h-screen pb-20">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-b-3xl">
        <img src={farmHero} alt="Sawah padi" className="absolute inset-0 w-full h-full object-cover" width={800} height={512} />
        <div className="relative px-5 pt-12 pb-8" style={{ background: "linear-gradient(135deg, hsla(142,55%,35%,0.88), hsla(142,45%,45%,0.85))" }}>
          <div className="max-w-lg mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-primary-foreground/70 text-sm font-medium">Selamat Datang 👋</p>
                <h1 className="text-2xl font-extrabold text-primary-foreground mt-1">Smart Farm AI</h1>
              </div>
              <div className="flex gap-2">
                {isPremium && (
                  <div className="h-10 px-3 rounded-xl bg-farm-yellow flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-foreground" />
                    <span className="text-xs font-bold text-foreground">PREMIUM</span>
                  </div>
                )}
                <button onClick={signOut} className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-primary-foreground" />
                </button>
              </div>
            </div>
            <p className="text-primary-foreground/80 text-sm mt-1">{user?.email}</p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 -mt-4">
        {/* Premium upgrade banner */}
        {!isPremium && (
          <button
            onClick={startCheckout}
            className="w-full gradient-gold rounded-2xl p-4 flex items-center gap-3 mb-4 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform"
          >
            <Crown className="w-8 h-8 text-foreground shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-sm text-foreground">Naik Taraf ke Premium</p>
              <p className="text-xs text-foreground/70">GPS, AI Advisor, Scan AI — RM19/bulan</p>
            </div>
          </button>
        )}

        {isPremium && (
          <button
            onClick={openPortal}
            className="w-full bg-accent rounded-2xl p-3 flex items-center justify-center gap-2 mb-4 text-sm font-semibold text-accent-foreground hover:bg-accent/80 transition-colors"
          >
            <Crown className="w-4 h-4" /> Urus Langganan
          </button>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <StatCard icon={MapPin} label="Keluasan" value={stats.keluasan.toFixed(2)} unit="hektar" />
          <StatCard icon={Wheat} label="Jumlah Hasil" value={stats.hasil.toLocaleString()} unit="kg" />
          <StatCard icon={Wallet} label="Pendapatan" value={`RM ${stats.pendapatan.toLocaleString("ms-MY", { minimumFractionDigits: 0 })}`} />
          <StatCard icon={Calculator} label="Kos" value={`RM ${stats.kos.toLocaleString("ms-MY", { minimumFractionDigits: 0 })}`} />
        </div>

        {/* Quick Actions */}
        <h2 className="text-lg font-bold text-foreground mb-3">Menu Cepat</h2>
        <div className="flex flex-col gap-3 mb-6">
          <QuickAction icon={MapPin} label="Kira Luas Tanah" description="Ukur keluasan sawah anda" path="/kira-luas" variant="green" />
          <QuickAction icon={Calculator} label="Kira Hasil Padi" description="Anggar hasil & pendapatan" path="/kira-hasil" variant="yellow" />
          <QuickAction icon={Wallet} label="Kira Kos & Baja" description="Kira perbelanjaan pertanian" path="/kira-kos" variant="accent" />
          <QuickAction icon={Wheat} label="Kira Zakat" description="Kira zakat pertanian anda" path="/kira-zakat" variant="accent" />
          <QuickAction icon={Bot} label="AI Advisor" description={isPremium ? "Tanya pakar AI pertanian" : "🔒 Premium"} path="/ai-advisor" variant="green" />
          <QuickAction icon={ScanLine} label="Scan Penyakit" description={isPremium ? "Kesan penyakit melalui gambar" : "🔒 Premium"} path="/scan" variant="yellow" />
        </div>
      </div>
    </div>
  );
};

export default Index;
