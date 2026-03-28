import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { UserPlus, Save, MapPin, Loader2, CreditCard, CheckCircle, ExternalLink } from "lucide-react";

const SERVIS_OPTIONS = ["Membaja", "Sembur Racun", "Tabur Benih", "Menuai", "Drone Spraying"];
const PERALATAN_OPTIONS = [
  { value: "manual", label: "👨‍🌾 Manual" },
  { value: "mesin", label: "🚜 Mesin" },
  { value: "drone", label: "🚁 Drone" },
];

const DaftarAgent = () => {
  const { user } = useAuth();
  const [existing, setExisting] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [nama, setNama] = useState("");
  const [negeri, setNegeri] = useState("");
  const [peralatan, setPeralatan] = useState("manual");
  const [servis, setServis] = useState<string[]>([]);
  const [hargaRelong, setHargaRelong] = useState("");
  const [hargaHektar, setHargaHektar] = useState("");
  const [bio, setBio] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [stripeStatus, setStripeStatus] = useState<any>(null);
  const [stripeLoading, setStripeLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("agents").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setExisting(data);
        setNama(data.nama);
        setNegeri(data.negeri);
        setPeralatan(data.jenis_peralatan);
        setServis(data.jenis_servis || []);
        setHargaRelong(String(data.harga_per_relong));
        setHargaHektar(String(data.harga_per_hektar));
        setBio(data.bio || "");
        setLat(data.lokasi_lat);
        setLon(data.lokasi_lon);
        checkStripeStatus();
      }
      setLoading(false);
    });
  }, [user]);

  const checkStripeStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await supabase.functions.invoke("stripe-connect-onboard", {
        body: { action: "check_status" },
      });
      if (res.data) setStripeStatus(res.data);
    } catch {}
  };

  const startStripeOnboarding = async () => {
    setStripeLoading(true);
    try {
      const res = await supabase.functions.invoke("stripe-connect-onboard", {
        body: { action: "create_account", return_url: window.location.origin + "/dashboard-agent" },
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        toast.error(res.data?.error || "Gagal membuat akaun Stripe");
      }
    } catch (e: any) {
      toast.error("Gagal menyambung ke Stripe");
    } finally {
      setStripeLoading(false);
    }
  };

  const detectLocation = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => { setLat(pos.coords.latitude); setLon(pos.coords.longitude); toast.success("Lokasi dikesan!"); },
      () => toast.error("Gagal kesan lokasi")
    );
  };

  const toggleServis = (s: string) => {
    setServis((prev) => prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]);
  };

  const simpan = async () => {
    if (!user || !nama.trim() || !negeri || servis.length === 0) {
      toast.error("Sila lengkapkan semua maklumat wajib");
      return;
    }
    setSaving(true);
    const payload = {
      user_id: user.id,
      nama: nama.trim(),
      negeri,
      lokasi_lat: lat,
      lokasi_lon: lon,
      jenis_servis: servis,
      jenis_peralatan: peralatan,
      harga_per_relong: parseFloat(hargaRelong) || 0,
      harga_per_hektar: parseFloat(hargaHektar) || 0,
      bio: bio.trim() || null,
      is_active: true,
    };

    let error;
    if (existing) {
      ({ error } = await supabase.from("agents").update(payload as any).eq("id", existing.id));
    } else {
      ({ error } = await supabase.from("agents").insert(payload as any));
      await supabase.from("wallet").insert({ user_id: user.id } as any);
    }

    setSaving(false);
    if (error) { toast.error("Gagal menyimpan"); return; }
    toast.success(existing ? "Profil agent dikemaskini!" : "Anda kini berdaftar sebagai agent!");
    if (!existing) {
      const { data } = await supabase.from("agents").select("*").eq("user_id", user.id).maybeSingle();
      if (data) setExisting(data);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title={existing ? "Profil Agent" : "Daftar Jadi Agent"} subtitle={existing ? "Kemaskini maklumat agent anda" : "Tawarkan servis pertanian anda"} />

      <div className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Nama *</label>
          <Input value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama penuh / syarikat" className="h-12 rounded-xl text-base" />
        </div>

        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Negeri *</label>
          <select value={negeri} onChange={(e) => setNegeri(e.target.value)} className="flex h-12 w-full rounded-xl border border-input bg-background px-3 py-2 text-base">
            <option value="">Pilih Negeri</option>
            {["Johor","Kedah","Kelantan","Melaka","Negeri Sembilan","Pahang","Perak","Perlis","Pulau Pinang","Sabah","Sarawak","Selangor","Terengganu"].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>

        <div>
          <label className="text-sm font-semibold text-foreground mb-2 block">Lokasi GPS</label>
          <Button variant="outline" onClick={detectLocation} className="w-full h-11 rounded-xl gap-2">
            <MapPin className="w-4 h-4" /> {lat ? `${lat.toFixed(4)}, ${lon?.toFixed(4)}` : "Kesan Lokasi Saya"}
          </Button>
        </div>

        <div>
          <label className="text-sm font-semibold text-foreground mb-2 block">Jenis Servis *</label>
          <div className="flex flex-wrap gap-2">
            {SERVIS_OPTIONS.map((s) => (
              <button key={s} onClick={() => toggleServis(s)} className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${servis.includes(s) ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-sm font-semibold text-foreground mb-2 block">Jenis Peralatan</label>
          <div className="grid grid-cols-3 gap-2">
            {PERALATAN_OPTIONS.map((p) => (
              <button key={p.value} onClick={() => setPeralatan(p.value)} className={`h-12 rounded-xl font-bold text-xs border-2 transition-all ${peralatan === p.value ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-foreground mb-1 block">Harga/Relong (RM)</label>
            <Input type="number" value={hargaRelong} onChange={(e) => setHargaRelong(e.target.value)} placeholder="80" className="h-11 rounded-xl" />
          </div>
          <div>
            <label className="text-xs font-semibold text-foreground mb-1 block">Harga/Hektar (RM)</label>
            <Input type="number" value={hargaHektar} onChange={(e) => setHargaHektar(e.target.value)} placeholder="200" className="h-11 rounded-xl" />
          </div>
        </div>

        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Bio (pilihan)</label>
          <Input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Pengalaman, kawasan liputan, dll." className="h-12 rounded-xl text-base" />
        </div>

        <Button onClick={simpan} disabled={saving} className="w-full h-14 rounded-2xl font-bold gap-2 mt-2">
          <Save className="w-5 h-5" /> {saving ? "Menyimpan..." : existing ? "Kemaskini Profil" : "Daftar Sekarang"}
        </Button>

        {/* Stripe Connect Section */}
        {existing && (
          <div className="bg-card rounded-2xl border-2 border-border p-5 mt-4">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-5 h-5 text-primary" />
              <h3 className="font-bold text-foreground">Tetapan Pembayaran</h3>
            </div>

            {stripeStatus?.charges_enabled && stripeStatus?.payouts_enabled ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 bg-accent rounded-xl p-3">
                  <CheckCircle className="w-5 h-5 text-primary" />
                  <div>
                    <p className="text-sm font-bold text-accent-foreground">Stripe Aktif ✅</p>
                    <p className="text-xs text-muted-foreground">Akaun anda sedia menerima bayaran</p>
                  </div>
                </div>
                <Button variant="outline" onClick={async () => {
                  const res = await supabase.functions.invoke("stripe-connect-onboard", {
                    body: { action: "dashboard_link" },
                  });
                  if (res.data?.url) window.open(res.data.url, "_blank");
                }} className="w-full h-11 rounded-xl gap-2 text-sm">
                  <ExternalLink className="w-4 h-4" /> Buka Dashboard Stripe
                </Button>
              </div>
            ) : stripeStatus?.connected && !stripeStatus?.charges_enabled ? (
              <div className="space-y-3">
                <div className="bg-secondary/20 rounded-xl p-3">
                  <p className="text-sm font-bold text-foreground">⏳ Onboarding belum selesai</p>
                  <p className="text-xs text-muted-foreground">Sila lengkapkan maklumat bank & identiti anda</p>
                </div>
                <Button onClick={startStripeOnboarding} disabled={stripeLoading} className="w-full h-12 rounded-2xl font-bold gap-2">
                  {stripeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  Sambung Onboarding
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Sambungkan akaun Stripe untuk menerima bayaran terus dari pelanggan. Platform akan potong komisyen automatik.
                </p>
                <div className="bg-accent rounded-xl p-3 text-xs text-accent-foreground space-y-1">
                  <p>💰 Komisyen platform: <strong>RM0.50 atau 3%</strong> (mana lebih tinggi)</p>
                  <p>🏦 Bayaran terus ke akaun bank anda</p>
                  <p>📊 Dashboard untuk jejak pendapatan</p>
                </div>
                <Button onClick={startStripeOnboarding} disabled={stripeLoading} className="w-full h-12 rounded-2xl font-bold gap-2">
                  {stripeLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                  Sambung Akaun Stripe
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DaftarAgent;
