import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { TrendingUp, TrendingDown, Minus, RefreshCw, Wheat, TreePine, FlaskConical, Bug, Clock, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface PriceItem {
  name: string;
  price: number;
  unit: string;
  change: number;
  category: string;
  source: string;
  updated: string;
}

// Fallback sample data (used when edge function unavailable)
const FALLBACK_PRICES: PriceItem[] = [
  { name: "Padi Gred A (GMP)", price: 1300, unit: "RM/tan", change: 2.1, category: "padi", source: "BERNAS", updated: new Date().toISOString() },
  { name: "Padi Gred B", price: 1180, unit: "RM/tan", change: -0.5, category: "padi", source: "BERNAS", updated: new Date().toISOString() },
  { name: "Padi Gred C", price: 1050, unit: "RM/tan", change: 0.3, category: "padi", source: "BERNAS", updated: new Date().toISOString() },
  { name: "Beras Super Tempatan 5%", price: 3.20, unit: "RM/kg", change: 1.8, category: "padi", source: "FAMA", updated: new Date().toISOString() },
  { name: "Beras ST 15%", price: 2.80, unit: "RM/kg", change: 0.5, category: "padi", source: "FAMA", updated: new Date().toISOString() },
  { name: "CPO (Crude Palm Oil)", price: 4250, unit: "RM/tan", change: -1.2, category: "sawit", source: "MPOB", updated: new Date().toISOString() },
  { name: "FFB Sawit (Harga Kilang)", price: 880, unit: "RM/tan", change: 1.5, category: "sawit", source: "MPOB", updated: new Date().toISOString() },
  { name: "PKO (Palm Kernel Oil)", price: 5100, unit: "RM/tan", change: -0.8, category: "sawit", source: "MPOB", updated: new Date().toISOString() },
  { name: "Isi Sawit (Kernel)", price: 2200, unit: "RM/tan", change: 0.7, category: "sawit", source: "MPOB", updated: new Date().toISOString() },
  { name: "Baja Urea (46-0-0)", price: 95, unit: "RM/beg", change: 0.0, category: "baja", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Baja NPK (15-15-15)", price: 125, unit: "RM/beg", change: 3.5, category: "baja", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Baja Organik", price: 45, unit: "RM/beg", change: -1.0, category: "baja", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Baja TSP", price: 140, unit: "RM/beg", change: 2.0, category: "baja", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Baja MOP (Potash)", price: 110, unit: "RM/beg", change: 1.2, category: "baja", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Racun Rumpai (Glyphosate)", price: 45, unit: "RM/liter", change: -0.8, category: "racun", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Racun Serangga (Cypermethrin)", price: 35, unit: "RM/liter", change: 0.5, category: "racun", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Racun Kulat (Fungicide)", price: 55, unit: "RM/liter", change: 1.0, category: "racun", source: "Pasaran", updated: new Date().toISOString() },
  { name: "Pretilachlor (Padi)", price: 42, unit: "RM/liter", change: -0.3, category: "racun", source: "Pasaran", updated: new Date().toISOString() },
];

const CATEGORIES = [
  { key: "semua", label: "Semua", icon: TrendingUp },
  { key: "padi", label: "Padi & Beras", icon: Wheat },
  { key: "sawit", label: "Sawit & CPO", icon: TreePine },
  { key: "baja", label: "Baja", icon: FlaskConical },
  { key: "racun", label: "Racun", icon: Bug },
];

const HargaPasaran = () => {
  const [prices, setPrices] = useState<PriceItem[]>(FALLBACK_PRICES);
  const [category, setCategory] = useState("semua");
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>(new Date().toLocaleString("ms-MY"));

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("market-prices");
      if (error) throw error;
      if (data?.prices && Array.isArray(data.prices) && data.prices.length > 0) {
        setPrices(data.prices);
        setLastUpdated(new Date().toLocaleString("ms-MY"));
        toast.success("Harga terkini berjaya dikemas kini!");
      } else {
        toast.info("Menggunakan data anggaran terkini");
      }
    } catch {
      toast.info("Menggunakan data anggaran — sambungan data live tidak tersedia");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, []);

  const filtered = category === "semua" ? prices : prices.filter((p) => p.category === category);

  // Summary stats
  const padiAvg = prices.filter(p => p.category === "padi" && p.unit === "RM/tan").reduce((s, p) => s + p.price, 0) / Math.max(prices.filter(p => p.category === "padi" && p.unit === "RM/tan").length, 1);
  const ffbPrice = prices.find(p => p.name.includes("FFB"))?.price || 880;

  return (
    <div className="min-h-screen pb-20 px-4 pt-6 max-w-lg mx-auto">
      <PageHeader title="Harga Pasaran Live" subtitle="Data harga terkini komoditi pertanian Malaysia" />

      {/* Quick summary cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-accent border border-primary/20 rounded-2xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Wheat className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-semibold text-muted-foreground">Padi (Purata)</span>
          </div>
          <p className="text-xl font-extrabold text-primary">RM {Math.round(padiAvg).toLocaleString()}</p>
          <p className="text-[10px] text-muted-foreground">per tan metrik</p>
        </div>
        <div className="bg-accent border border-primary/20 rounded-2xl p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <TreePine className="w-4 h-4 text-primary" />
            <span className="text-[10px] font-semibold text-muted-foreground">FFB Sawit</span>
          </div>
          <p className="text-xl font-extrabold text-primary">RM {ffbPrice.toLocaleString()}</p>
          <p className="text-[10px] text-muted-foreground">per tan metrik</p>
        </div>
      </div>

      {/* Last updated + refresh */}
      <div className="flex items-center justify-between bg-card border border-border rounded-xl px-3 py-2 mb-4">
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-[10px] text-muted-foreground">Dikemas kini: {lastUpdated}</span>
        </div>
        <Button size="sm" variant="outline" className="h-7 rounded-lg text-[10px] gap-1" onClick={fetchPrices} disabled={loading}>
          <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
          {loading ? "..." : "Segar"}
        </Button>
      </div>

      {/* Category filter */}
      <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide pb-1">
        {CATEGORIES.map((c) => (
          <button key={c.key} onClick={() => setCategory(c.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
              category === c.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}>
            <c.icon className="w-3.5 h-3.5" />
            {c.label}
          </button>
        ))}
      </div>

      {/* Price list */}
      <div className="space-y-2">
        {filtered.map((p, i) => (
          <div key={i} className="bg-card border border-border rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-bold text-foreground">{p.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">{p.source}</span>
                  <span className="text-[10px] text-muted-foreground">{p.category}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold text-primary">
                  {p.price < 10 ? p.price.toFixed(2) : p.price.toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-foreground">{p.unit}</p>
              </div>
            </div>
            <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
              <div className="flex items-center gap-1">
                {p.change > 0 ? (
                  <span className="text-xs font-bold text-green-600 flex items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" /> +{p.change}%
                  </span>
                ) : p.change < 0 ? (
                  <span className="text-xs font-bold text-destructive flex items-center gap-0.5">
                    <TrendingDown className="w-3 h-3" /> {p.change}%
                  </span>
                ) : (
                  <span className="text-xs font-bold text-muted-foreground flex items-center gap-0.5">
                    <Minus className="w-3 h-3" /> 0%
                  </span>
                )}
                <span className="text-[10px] text-muted-foreground ml-1">minggu ini</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Sources info */}
      <div className="mt-6 bg-muted rounded-2xl p-4">
        <p className="text-xs font-bold text-foreground mb-2">📋 Sumber Data</p>
        <div className="space-y-1.5 text-[10px] text-muted-foreground">
          <p>• <span className="font-semibold">BERNAS</span> — Harga padi GMP (Guaranteed Minimum Price)</p>
          <p>• <span className="font-semibold">MPOB</span> — Harga CPO, FFB, PKO sawit</p>
          <p>• <span className="font-semibold">FAMA</span> — Harga beras & komoditi segar</p>
          <p>• <span className="font-semibold">Pasaran</span> — Anggaran harga input pertanian</p>
        </div>
        <p className="text-[9px] text-muted-foreground mt-2 italic">* Data adalah anggaran berdasarkan harga pasaran semasa Malaysia. Untuk harga rasmi terkini, rujuk laman web MPOB/BERNAS.</p>
      </div>
    </div>
  );
};

export default HargaPasaran;
