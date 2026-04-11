import { useEffect, useState, useRef } from "react";
import { MapPin, Calculator, Bot, ScanLine, Wallet, Wheat, Crown, Sprout, Users, Briefcase, Share2, ClipboardList, TrendingUp, TrendingDown, Minus, Shield, AlertTriangle, TreePine, Wrench, Landmark, Truck, Scale } from "lucide-react";
import QuickAction from "@/components/QuickAction";
import StatCard from "@/components/StatCard";
import WeatherWidget from "@/components/WeatherWidget";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { supabase } from "@/integrations/supabase/client";
import { getSamplePrices } from "@/lib/gps-units";
import { isAdminDemo, DEMO_FARM } from "@/lib/demo-data";
import { useNavigate } from "react-router-dom";

const PriceTicker = () => {
  const prices = getSamplePrices();
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden mb-5">
      <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-accent">
        <TrendingUp className="w-4 h-4 text-primary" />
        <span className="text-xs font-bold text-foreground">📊 Warta Harga Live</span>
      </div>
      <div className="overflow-x-auto scrollbar-hide" ref={scrollRef}>
        <div className="flex gap-0 min-w-max animate-marquee">
          {[...prices, ...prices].map((p, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-2.5 border-r border-border last:border-r-0">
              <span className="text-xs font-semibold text-foreground whitespace-nowrap">{p.name}</span>
              <span className="text-xs font-extrabold text-primary whitespace-nowrap">{typeof p.price === 'number' && p.price < 10 ? p.price.toFixed(2) : p.price.toLocaleString()} {p.unit}</span>
              {p.change > 0 ? (
                <span className="text-[10px] font-bold text-green-600 flex items-center gap-0.5"><TrendingUp className="w-3 h-3" />+{p.change}%</span>
              ) : p.change < 0 ? (
                <span className="text-[10px] font-bold text-destructive flex items-center gap-0.5"><TrendingDown className="w-3 h-3" />{p.change}%</span>
              ) : (
                <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-0.5"><Minus className="w-3 h-3" />0%</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Index = () => {
  const { user } = useAuth();
  const { isPremium, startCheckout } = useSubscription();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ keluasan: 0, hasil: 0, pendapatan: 0, kos: 0 });
  const [nama, setNama] = useState("");
  const [isAgent, setIsAgent] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [tanahRes, hasilRes, kosRes, profileRes, agentRes, roleRes] = await Promise.all([
        supabase.from("tanah").select("keluasan").eq("user_id", user.id),
        supabase.from("hasil").select("hasil_kg, pendapatan_rm").eq("user_id", user.id),
        supabase.from("kos").select("jumlah_rm").eq("user_id", user.id),
        supabase.from("profiles").select("nama").eq("user_id", user.id).maybeSingle(),
        supabase.from("agents").select("id").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle(),
      ]);
      if (isAdminDemo(user.email)) {
        setStats({
          keluasan: DEMO_FARM.keluasan,
          hasil: DEMO_FARM.hasil,
          pendapatan: DEMO_FARM.pendapatan,
          kos: DEMO_FARM.kos,
        });
      } else {
        setStats({
          keluasan: (tanahRes.data || []).reduce((s, t) => s + Number(t.keluasan), 0),
          hasil: (hasilRes.data || []).reduce((s, h) => s + Number(h.hasil_kg), 0),
          pendapatan: (hasilRes.data || []).reduce((s, h) => s + Number(h.pendapatan_rm), 0),
          kos: (kosRes.data || []).reduce((s, k) => s + Number(k.jumlah_rm), 0),
        });
      }
      setNama(profileRes.data?.nama || "");
      setIsAgent(!!agentRes.data);
      setIsAdmin(!!roleRes.data);
    };
    load();
  }, [user]);

  return (
    <div className="min-h-screen pb-20">
      {/* Hero */}
      <div className="px-5 pt-10 pb-6 gradient-hero rounded-b-3xl">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-primary-foreground/70 text-sm font-medium">Selamat Datang 👋</p>
              <h1 className="text-2xl font-extrabold text-primary-foreground mt-1">
                {nama || "Smart Farm AI"}
              </h1>
            </div>
            {isPremium && (
              <div className="h-10 px-3 rounded-xl bg-farm-yellow flex items-center gap-1.5">
                <Crown className="w-4 h-4 text-foreground" />
                <span className="text-xs font-bold text-foreground">PRO</span>
              </div>
            )}
          </div>
          <p className="text-primary-foreground/80 text-sm mt-1">{user?.email}</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 -mt-4">
        {!isPremium && (
          <button onClick={startCheckout} className="w-full gradient-gold rounded-2xl p-4 flex items-center gap-3 mb-4 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform">
            <Crown className="w-8 h-8 text-foreground shrink-0" />
            <div className="flex-1">
              <p className="font-bold text-sm text-foreground">Naik Taraf ke Pro</p>
              <p className="text-xs text-foreground/70">Hanya RM0.66 sehari untuk perlindungan & pakar tani digital — RM20 / 30 hari</p>
            </div>
          </button>
        )}

        {/* SOS Button */}
        <button onClick={() => navigate("/servis")} className="w-full bg-destructive text-destructive-foreground rounded-2xl p-3 flex items-center gap-3 mb-4 hover:opacity-90 active:scale-[0.98] transition-all">
          <AlertTriangle className="w-6 h-6 shrink-0" />
          <div className="flex-1 text-left">
            <p className="font-bold text-sm">🆘 SOS Bengkel</p>
            <p className="text-[10px] opacity-80">Jentera rosak? Cari bengkel terdekat segera</p>
          </div>
        </button>

        {/* Weather */}
        <div className="mb-5"><WeatherWidget /></div>

        {/* Price Ticker */}
        <PriceTicker />

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <StatCard icon={MapPin} label="Keluasan" value={stats.keluasan.toFixed(2)} unit="hektar" />
          <StatCard icon={Wheat} label="Jumlah Hasil" value={stats.hasil.toLocaleString()} unit="kg" />
          <StatCard icon={Wallet} label="Pendapatan" value={`RM ${stats.pendapatan.toLocaleString("ms-MY", { minimumFractionDigits: 0 })}`} />
          <StatCard icon={Calculator} label="Kos" value={`RM ${stats.kos.toLocaleString("ms-MY", { minimumFractionDigits: 0 })}`} />
        </div>

        {/* Quick Actions - Kalkulator & Alat */}
        <h2 className="text-lg font-bold text-foreground mb-3">Kalkulator & Alat</h2>
        <div className="flex flex-col gap-3 mb-6">
          <QuickAction icon={MapPin} label="Ukur Tanah" description="Ukur keluasan sawah/kebun" path="/tanah" variant="green" />
          <QuickAction icon={ScanLine} label="Doktor Tanaman AI" description="Diagnos penyakit via gambar" path="/scan" variant="yellow" />
          <QuickAction icon={Calculator} label="Kira Hasil & Modal" description="Anggar hasil & pendapatan" path="/kira-hasil" variant="accent" />
          <QuickAction icon={Wallet} label="Kira Kos & Baja" description="Catat perbelanjaan" path="/kira-kos" variant="accent" />
          <QuickAction icon={Wheat} label="Kira Zakat" description="Kira zakat pertanian" path="/kira-zakat" variant="accent" />
          <QuickAction icon={Sprout} label="Kitaran Tanaman" description="Jejak fasa tanaman" path="/kitaran" variant="green" />
        </div>

        {/* Quick Actions - Pakar & Kawalan Bendang */}
        <h2 className="text-lg font-bold text-foreground mb-3">Pakar & Kawalan Bendang</h2>
        <div className="flex flex-col gap-3 mb-6">
          <QuickAction icon={Shield} label="Radar Wabak" description="Pantau serangan penyakit setempat (Heatmap)" path="/heatmap" variant="yellow" />
          <QuickAction icon={Bot} label="Sembang Pakcik Ejat" description={isPremium ? "Tanya petua otai (Unlimited)" : "Tanya petua otai (5 soalan/hari)"} path="/ai-advisor" variant="green" />
          <QuickAction icon={ClipboardList} label="E-Logbook MyGAP" description="Rekod aktiviti bendang via suara (Auto-Report)" path="/logbook" variant="accent" />
        </div>

        {/* Ekonomi Agrotani */}
        <h2 className="text-lg font-bold text-foreground mb-3">Ekonomi Agrotani</h2>
        <div className="flex flex-col gap-3 mb-6">
          <QuickAction icon={Share2} label="Program Ambassador" description="Jana RM4.00 bagi setiap rakan yang melanggan Pro!" path="/affiliate" variant="accent" />
          <QuickAction icon={Crown} label="Sijil Traceability" description="Generate QR Code untuk hasil jualan" path="/traceability" variant="yellow" />
        </div>

        {/* Servis & Marketplace */}
        <h2 className="text-lg font-bold text-foreground mb-3">Servis & Marketplace</h2>
        <div className="flex flex-col gap-3 mb-6">
          <QuickAction icon={TrendingUp} label="Harga Pasaran Live" description="Padi, Sawit, Baja & Racun" path="/harga" variant="yellow" />
          <QuickAction icon={Landmark} label="Wallet AgroSpace" description="Baki, transaksi & pengeluaran" path="/wallet" variant="green" />
          <QuickAction icon={Users} label="Servis Sawah" description="Baja, racun, tuai & drone" path="/servis" variant="green" />
          <QuickAction icon={TreePine} label="Nurseri & Benih" description="Anak pokok, benih & bunga" path="/servis" variant="green" />
          <QuickAction icon={Wrench} label="Bengkel & Spareparts" description="Repair jentera & drone" path="/servis" variant="accent" />
          <QuickAction icon={Truck} label="Logistik Kampung" description="Sewa lori, jentera & SOS lori" path="/logistik" variant="green" />
          <QuickAction icon={Scale} label="Harvest Tracker" description="E-Tiket timbang & pengesahan kilang" path="/harvest" variant="yellow" />
          <QuickAction icon={ClipboardList} label="Tempahan Saya" description="Semak status tempahan" path="/tempahan" variant="accent" />
          {isAgent ? (
            <QuickAction icon={Briefcase} label="Dashboard Agent" description="Urus job & pendapatan" path="/dashboard-agent" variant="yellow" />
          ) : (
            <QuickAction icon={Briefcase} label="Jadi Agent Servis" description="Tawarkan servis anda" path="/vendor-agreement" variant="yellow" />
          )}
          {isAdmin && (
            <QuickAction icon={Shield} label="Dashboard Admin" description="Panel pentadbir & analitik" path="/admin" variant="yellow" />
          )}
        </div>
      </div>
    </div>
  );
};

export default Index;
