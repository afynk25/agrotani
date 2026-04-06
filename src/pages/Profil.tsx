import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { User, Save, Crown, LogOut, MapPin, Wheat, Calendar, Clock, AlertTriangle } from "lucide-react";

const negeriList = [
  "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan",
  "Pahang", "Perak", "Perlis", "Pulau Pinang", "Sabah",
  "Sarawak", "Selangor", "Terengganu", "WP Kuala Lumpur",
];

const Profil = () => {
  const { user, signOut } = useAuth();
  const { isPremium, startCheckout, openPortal, daysLeft, subscriptionEnd } = useSubscription();
  const [nama, setNama] = useState("");
  const [negeri, setNegeri] = useState("");
  const [jenisTanaman, setJenisTanaman] = useState("padi");
  const [pengalaman, setPengalaman] = useState("0");
  const [jenisSawah, setJenisSawah] = useState("air");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ tanah: 0, hasil: 0 });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        setNama(data.nama || "");
        setNegeri(data.negeri || "");
        setJenisTanaman(data.jenis_tanaman || "padi");
        setPengalaman(String((data as any).pengalaman || 0));
        setJenisSawah((data as any).jenis_sawah || "air");
      }

      const [tanahRes, hasilRes] = await Promise.all([
        supabase.from("tanah").select("keluasan").eq("user_id", user.id),
        supabase.from("hasil").select("hasil_kg").eq("user_id", user.id),
      ]);
      setStats({
        tanah: (tanahRes.data || []).reduce((s, t) => s + Number(t.keluasan), 0),
        hasil: (hasilRes.data || []).reduce((s, h) => s + Number(h.hasil_kg), 0),
      });
    };
    load();
  }, [user]);

  const simpan = async () => {
    if (!user) return;
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        nama: nama.trim(),
        negeri,
        jenis_tanaman: jenisTanaman,
        pengalaman: parseInt(pengalaman) || 0,
        jenis_sawah: jenisSawah,
      } as any)
      .eq("user_id", user.id);
    setLoading(false);
    if (error) toast.error("Gagal kemaskini profil");
    else toast.success("Profil dikemaskini!");
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Profil Saya" subtitle="Kemaskini maklumat anda" showBack={false} />

      {/* Avatar & status */}
      <div className="bg-card rounded-2xl border border-border p-5 mb-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl gradient-hero flex items-center justify-center">
            <User className="w-8 h-8 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-foreground">{nama || user?.email}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
            <div className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${isPremium ? "bg-farm-yellow text-foreground" : "bg-muted text-muted-foreground"}`}>
              {isPremium ? <><Crown className="w-3 h-3" /> PREMIUM</> : "PERCUMA"}
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="text-center p-3 bg-muted/50 rounded-xl">
            <MapPin className="w-4 h-4 mx-auto text-primary mb-1" />
            <p className="text-sm font-bold text-foreground">{stats.tanah.toFixed(1)}</p>
            <p className="text-[10px] text-muted-foreground">Hektar</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-xl">
            <Wheat className="w-4 h-4 mx-auto text-primary mb-1" />
            <p className="text-sm font-bold text-foreground">{stats.hasil.toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground">kg Hasil</p>
          </div>
          <div className="text-center p-3 bg-muted/50 rounded-xl">
            <Calendar className="w-4 h-4 mx-auto text-primary mb-1" />
            <p className="text-sm font-bold text-foreground">{pengalaman}</p>
            <p className="text-[10px] text-muted-foreground">Tahun</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Nama</label>
          <Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama penuh" className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Negeri</label>
          <select value={negeri} onChange={(e) => setNegeri(e.target.value)} className="flex h-12 w-full rounded-xl border border-input bg-background px-3 py-2 text-base">
            <option value="">Pilih Negeri</option>
            {negeriList.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Jenis Tanaman</label>
          <Input value={jenisTanaman} onChange={(e) => setJenisTanaman(e.target.value)} placeholder="Contoh: padi" className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Pengalaman (tahun)</label>
          <Input type="number" value={pengalaman} onChange={(e) => setPengalaman(e.target.value)} placeholder="0" className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-2 block">Jenis Sawah</label>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setJenisSawah("air")} className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${jenisSawah === "air" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
              Sawah Air
            </button>
            <button onClick={() => setJenisSawah("kering")} className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${jenisSawah === "kering" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
              Sawah Kering
            </button>
          </div>
        </div>

        <Button onClick={simpan} disabled={loading} className="w-full h-14 rounded-2xl font-bold gap-2 mt-2">
          <Save className="w-5 h-5" /> {loading ? "Menyimpan..." : "Simpan Profil"}
        </Button>
      </div>

      {/* Upsell & Subscription */}
      <div className="mt-6 space-y-3">
        {!isPremium && (
          <button onClick={startCheckout} className="w-full bg-gradient-to-r from-primary to-primary/80 rounded-2xl p-4 flex items-center gap-3 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform">
            <Crown className="w-8 h-8 text-primary-foreground shrink-0" />
            <div>
              <p className="font-bold text-sm text-primary-foreground">Upgrade ke Pro & Mula Jana! 🚀</p>
              <p className="text-xs text-primary-foreground/80">AI unlimited, scan tanaman, laporan PDF, affiliate — RM10 / 30 hari</p>
            </div>
          </button>
        )}
        {isPremium && daysLeft !== null && (
          <div className={`rounded-2xl p-4 border ${daysLeft <= 7 ? "bg-destructive/10 border-destructive/30" : "bg-primary/10 border-primary/30"}`}>
            <div className="flex items-center gap-3">
              {daysLeft <= 7 ? (
                <AlertTriangle className="w-6 h-6 text-destructive shrink-0" />
              ) : (
                <Clock className="w-6 h-6 text-primary shrink-0" />
              )}
              <div className="flex-1">
                <p className="font-bold text-sm text-foreground">
                  {daysLeft <= 7 ? "⚠️ Hampir Tamat!" : "Akaun Pro Aktif"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Baki: <span className={`font-bold ${daysLeft <= 7 ? "text-destructive" : "text-primary"}`}>{daysLeft} hari</span>
                  {subscriptionEnd && ` • Tamat: ${new Date(subscriptionEnd).toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" })}`}
                </p>
              </div>
            </div>
            {daysLeft <= 7 && (
              <Button onClick={startCheckout} className="w-full mt-3 h-10 rounded-xl font-bold text-sm gap-2">
                <Crown className="w-4 h-4" /> Renew Sekarang — RM10
              </Button>
            )}
          </div>
        )}

        {!isPremium ? (
          <button onClick={startCheckout} className="w-full gradient-gold rounded-2xl p-4 flex items-center gap-3 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform">
            <Crown className="w-8 h-8 text-foreground shrink-0" />
            <div>
              <p className="font-bold text-sm text-foreground">Naik Taraf Pro</p>
              <p className="text-xs text-foreground/70">AI penuh, NDVI, GPS Map, Analytics — RM10 / 30 hari</p>
            </div>
          </button>
        ) : (
          <Button variant="outline" onClick={openPortal} className="w-full h-12 rounded-2xl gap-2">
            <Crown className="w-4 h-4" /> Urus Akaun
          </Button>
        )}

        <Button variant="ghost" onClick={signOut} className="w-full h-12 rounded-2xl gap-2 text-destructive hover:text-destructive">
          <LogOut className="w-4 h-4" /> Log Keluar
        </Button>
      </div>
    </div>
  );
};

export default Profil;
