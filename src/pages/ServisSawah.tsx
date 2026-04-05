import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Search, MapPin, Star, Loader2, CreditCard, Wrench, TreePine, AlertTriangle } from "lucide-react";

interface Agent {
  id: string;
  nama: string;
  negeri: string;
  lokasi_lat: number | null;
  lokasi_lon: number | null;
  jenis_servis: string[];
  jenis_peralatan: string;
  harga_per_relong: number;
  harga_per_hektar: number;
  bio: string | null;
  avg_rating: number;
  total_jobs: number;
  distance?: number;
}

const SERVIS_OPTIONS = ["Membaja", "Sembur Racun", "Tabur Benih", "Menuai", "Drone Spraying", "Nurseri", "Bengkel"];
const CATEGORY_TABS = [
  { key: "semua", label: "Semua", icon: "🔧" },
  { key: "servis", label: "Servis Sawah", icon: "🚜" },
  { key: "nurseri", label: "Nurseri & Benih", icon: "🌱" },
  { key: "bengkel", label: "Bengkel & SOS", icon: "🔩" },
];

const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const ServisSawah = () => {
  const { user } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterServis, setFilterServis] = useState("");
  const [activeTab, setActiveTab] = useState("semua");
  const [userLat, setUserLat] = useState<number | null>(null);
  const [userLon, setUserLon] = useState<number | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split("T")[0]);
  const [bookingServis, setBookingServis] = useState("");
  const [bookingNota, setBookingNota] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [sosMode, setSosMode] = useState(false);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => { setUserLat(pos.coords.latitude); setUserLon(pos.coords.longitude); },
      () => {}
    );
    loadAgents();
  }, []);

  const loadAgents = async () => {
    const { data } = await supabase.from("agents").select("*").eq("is_active", true);
    setAgents((data as Agent[]) || []);
    setLoading(false);
  };

  const getTabFilter = (agent: Agent) => {
    if (activeTab === "semua") return true;
    if (activeTab === "nurseri") return agent.jenis_servis.some(s => s.toLowerCase().includes("nurseri") || s.toLowerCase().includes("benih"));
    if (activeTab === "bengkel") return agent.jenis_servis.some(s => s.toLowerCase().includes("bengkel") || s.toLowerCase().includes("repair"));
    return !agent.jenis_servis.some(s => s.toLowerCase().includes("nurseri") || s.toLowerCase().includes("bengkel"));
  };

  const filteredAgents = agents
    .map((a) => ({
      ...a,
      distance: userLat && userLon && a.lokasi_lat && a.lokasi_lon
        ? calculateDistance(userLat, userLon, a.lokasi_lat, a.lokasi_lon)
        : undefined,
    }))
    .filter((a) => {
      if (!getTabFilter(a)) return false;
      if (searchTerm && !a.nama.toLowerCase().includes(searchTerm.toLowerCase()) && !a.negeri.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filterServis && !a.jenis_servis.includes(filterServis)) return false;
      if (sosMode) return a.jenis_servis.some(s => s.toLowerCase().includes("bengkel") || s.toLowerCase().includes("repair"));
      return true;
    })
    .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999))
    .slice(0, sosMode ? 3 : 50);

  const handleSOS = () => {
    setSosMode(true);
    setActiveTab("bengkel");
    toast.info("🆘 Mencari 3 bengkel terdekat...", { duration: 3000 });
  };

  const handleBooking = async () => {
    if (!user || !selectedAgent || !bookingServis) { toast.error("Sila lengkapkan maklumat tempahan"); return; }
    setBookingLoading(true);
    try {
      const harga = selectedAgent.harga_per_relong;
      const commission = Math.max(0.5, harga * 0.03);
      const earning = harga - commission;

      const { data: orderData, error } = await supabase.from("orders").insert({
        user_id: user.id,
        agent_id: selectedAgent.id,
        servis: bookingServis,
        harga,
        commission,
        earning,
        tarikh_kerja: bookingDate,
        lokasi_lat: userLat,
        lokasi_lon: userLon,
        nota: bookingNota || null,
        status: "pending",
        payment_status: "unpaid",
      } as any).select().single();

      if (error) throw error;

      if (orderData) {
        const res = await supabase.functions.invoke("create-order-payment", {
          body: { order_id: orderData.id },
        });
        if (res.data?.url) {
          window.location.href = res.data.url;
          return;
        }
      }

      toast.success("Tempahan berjaya dihantar!");
      setSelectedAgent(null);
      setBookingServis("");
      setBookingNota("");
    } catch (e: any) {
      toast.error(e.message || "Gagal membuat tempahan");
    } finally {
      setBookingLoading(false);
    }
  };

  if (selectedAgent) {
    const harga = selectedAgent.harga_per_relong;
    const commission = Math.max(0.5, harga * 0.03);

    return (
      <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
        <PageHeader title="Tempah Servis" subtitle={selectedAgent.nama} />
        <div className="bg-card rounded-2xl border border-border p-5 mb-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-2xl gradient-hero flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-lg">{selectedAgent.nama[0]}</span>
            </div>
            <div>
              <p className="font-bold text-foreground">{selectedAgent.nama}</p>
              <div className="flex items-center gap-1">
                <Star className="w-3 h-3 text-farm-yellow fill-farm-yellow" />
                <span className="text-xs text-muted-foreground">{selectedAgent.avg_rating.toFixed(1)} • {selectedAgent.total_jobs} job</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {selectedAgent.jenis_servis.map((s) => (
              <span key={s} className="text-[10px] bg-accent text-accent-foreground px-2 py-1 rounded-full font-medium">{s}</span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {selectedAgent.jenis_peralatan === "drone" ? "🚁 Drone" : selectedAgent.jenis_peralatan === "mesin" ? "🚜 Mesin" : "👨‍🌾 Manual"} • RM{selectedAgent.harga_per_relong}/relong
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Jenis Servis</label>
            <select value={bookingServis} onChange={(e) => setBookingServis(e.target.value)} className="flex h-12 w-full rounded-xl border border-input bg-background px-3 py-2 text-base">
              <option value="">Pilih Servis</option>
              {selectedAgent.jenis_servis.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Tarikh Kerja</label>
            <Input type="date" value={bookingDate} onChange={(e) => setBookingDate(e.target.value)} className="h-12 rounded-xl text-base" />
          </div>
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Nota (pilihan)</label>
            <Input value={bookingNota} onChange={(e) => setBookingNota(e.target.value)} placeholder="Cth: Sawah 2 relong, kawasan berair" className="h-12 rounded-xl text-base" />
          </div>

          <div className="bg-accent rounded-2xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Harga servis</span>
              <span className="font-bold text-foreground">RM{harga.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Komisyen platform</span>
              <span className="text-muted-foreground">-RM{commission.toFixed(2)}</span>
            </div>
            <div className="border-t border-border pt-2 flex justify-between text-sm">
              <span className="font-bold text-foreground">Agent terima</span>
              <span className="font-extrabold text-primary">RM{(harga - commission).toFixed(2)}</span>
            </div>
          </div>

          <Button onClick={handleBooking} disabled={bookingLoading || !bookingServis} className="w-full h-14 rounded-2xl font-bold gap-2">
            <CreditCard className="w-5 h-5" />
            {bookingLoading ? "Memproses..." : `Bayar RM${harga.toFixed(2)}`}
          </Button>
          <Button variant="outline" onClick={() => setSelectedAgent(null)} className="w-full h-12 rounded-2xl">Kembali</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Pasaran Servis" subtitle="Servis Sawah • Nurseri • Bengkel" />

      {/* SOS Button */}
      <button onClick={handleSOS} className="w-full bg-destructive text-destructive-foreground rounded-2xl p-4 flex items-center gap-3 mb-4 hover:opacity-90 active:scale-[0.98] transition-all">
        <AlertTriangle className="w-8 h-8 shrink-0" />
        <div className="flex-1 text-left">
          <p className="font-bold text-sm">🆘 SOS Rosak!</p>
          <p className="text-xs opacity-80">Jentera rosak? Cari 3 bengkel terdekat segera</p>
        </div>
      </button>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-3 scrollbar-hide">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setSosMode(false); setFilterServis(""); }}
            className={`whitespace-nowrap px-3 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === tab.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            <span>{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Cari nama / negeri..." className="h-11 rounded-xl pl-10" />
        </div>
      </div>

      {/* Service filter chips */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
        <button onClick={() => setFilterServis("")} className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold ${!filterServis ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
          Semua
        </button>
        {SERVIS_OPTIONS.map((s) => (
          <button key={s} onClick={() => setFilterServis(s)} className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold ${filterServis === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {s}
          </button>
        ))}
      </div>

      {sosMode && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-2xl p-3 mb-4 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
          <p className="text-xs text-foreground font-medium">Mode SOS — menunjukkan 3 bengkel terdekat sahaja</p>
          <button onClick={() => { setSosMode(false); setActiveTab("semua"); }} className="ml-auto text-xs text-primary font-bold">Batal</button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : filteredAgents.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-3xl bg-muted flex items-center justify-center mx-auto mb-4">
            {activeTab === "nurseri" ? <TreePine className="w-8 h-8 text-muted-foreground" /> :
             activeTab === "bengkel" ? <Wrench className="w-8 h-8 text-muted-foreground" /> :
             <Search className="w-8 h-8 text-muted-foreground" />}
          </div>
          <p className="text-sm text-muted-foreground mb-2">
            {activeTab === "nurseri" ? "Tiada nurseri dijumpai buat masa ini." :
             activeTab === "bengkel" ? "Tiada bengkel dijumpai buat masa ini." :
             "Tiada agent dijumpai."}
          </p>
          <p className="text-xs text-muted-foreground">
            Cuba carian lain atau <a href="/daftar-agent" className="text-primary font-semibold">daftar sebagai penyedia servis</a>.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAgents.map((agent) => (
            <button key={agent.id} onClick={() => setSelectedAgent(agent)} className="w-full text-left bg-card rounded-2xl border border-border p-4 hover:border-primary/50 transition-all">
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  agent.jenis_servis.some(s => s.toLowerCase().includes("bengkel")) ? "bg-destructive/10" :
                  agent.jenis_servis.some(s => s.toLowerCase().includes("nurseri")) ? "bg-green-100 dark:bg-green-900/30" :
                  "gradient-hero"
                }`}>
                  {agent.jenis_servis.some(s => s.toLowerCase().includes("bengkel")) ? (
                    <Wrench className="w-6 h-6 text-destructive" />
                  ) : agent.jenis_servis.some(s => s.toLowerCase().includes("nurseri")) ? (
                    <TreePine className="w-6 h-6 text-primary" />
                  ) : (
                    <span className="text-primary-foreground font-bold text-lg">{agent.nama[0]}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-foreground text-sm truncate">{agent.nama}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      <Star className="w-3.5 h-3.5 text-farm-yellow fill-farm-yellow" />
                      <span className="text-xs font-bold text-foreground">{agent.avg_rating.toFixed(1)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <MapPin className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{agent.negeri}</span>
                    {agent.distance !== undefined && (
                      <span className="text-xs text-primary font-semibold">{agent.distance.toFixed(1)} km</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {agent.jenis_servis.slice(0, 3).map((s) => (
                      <span key={s} className="text-[10px] bg-accent text-accent-foreground px-2 py-0.5 rounded-full">{s}</span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-muted-foreground">
                      {agent.jenis_peralatan === "drone" ? "🚁 Drone" : agent.jenis_peralatan === "mesin" ? "🚜 Mesin" : "👨‍🌾 Manual"}
                    </span>
                    <span className="text-sm font-extrabold text-primary">RM{agent.harga_per_relong}/relong</span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ServisSawah;
