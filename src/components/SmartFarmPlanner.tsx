import { useState } from "react";
import { Sprout, ShoppingCart, TrendingUp, TrendingDown, DollarSign, Tractor, ExternalLink, FileDown, Wheat, TreePine, BadgePercent, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateSmartFarmPlan, calculateZakat, type StateUnitConfig, CROP_OPTIONS } from "@/lib/gps-units";
import { exportLotPDF } from "@/lib/pdf-export";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

// === ROI COMPARISON COMPONENT ===
const RoiComparison = ({ ekar, isRainFed, selectedCrop }: { ekar: number; isRainFed: boolean; selectedCrop: string }) => {
  const [showComparison, setShowComparison] = useState(false);
  const allPlans = CROP_OPTIONS.map((c) => {
    const p = calculateSmartFarmPlan(ekar, c.value);
    return { ...p, value: c.value, label: c.label };
  });
  const sorted = [...allPlans].sort((a, b) => b.roi - a.roi);
  const bestCrop = sorted[0];

  if (!showComparison) {
    return (
      <Button variant="outline" className="w-full h-12 rounded-2xl gap-2 font-bold border-primary/30" onClick={() => setShowComparison(true)}>
        <BarChart3 className="w-4 h-4" /> Bandingkan ROI Semua Tanaman
      </Button>
    );
  }

  return (
    <div className="bg-card border-2 border-primary/20 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          <span className="font-bold text-foreground">📊 Perbandingan ROI ({ekar.toFixed(1)} Ekar)</span>
        </div>
        <button onClick={() => setShowComparison(false)} className="text-xs text-muted-foreground font-bold bg-muted px-2 py-1 rounded-full">Tutup</button>
      </div>

      {/* Best pick banner */}
      <div className="bg-primary/10 border border-primary/30 rounded-xl p-3 mb-3">
        <p className="text-xs text-muted-foreground">🏆 Tanaman Paling Untung</p>
        <p className="text-base font-extrabold text-primary">{bestCrop.label} — ROI {bestCrop.roi}%</p>
        <p className="text-[10px] text-muted-foreground">Untung bersih RM {bestCrop.netProfit.toLocaleString()} pada lot ini</p>
      </div>

      {/* Comparison table */}
      <div className="space-y-2">
        {sorted.map((p, i) => {
          const isActive = p.value === selectedCrop;
          return (
            <div key={p.value} className={`rounded-xl p-3 border transition-all ${isActive ? "border-primary bg-primary/5" : "border-border bg-accent"}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {i === 0 && <span className="text-xs">🥇</span>}
                  {i === 1 && <span className="text-xs">🥈</span>}
                  {i === 2 && <span className="text-xs">🥉</span>}
                  <span className="text-sm font-bold text-foreground">{p.label}</span>
                  {isActive && <span className="text-[9px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-bold">Dipilih</span>}
                </div>
                <span className={`text-sm font-extrabold ${p.roi >= 0 ? "text-primary" : "text-destructive"}`}>{p.roi}%</span>
              </div>

              {/* ROI bar */}
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-2">
                <div
                  className={`h-full rounded-full transition-all ${p.roi >= 50 ? "bg-primary" : p.roi >= 0 ? "bg-yellow-500" : "bg-destructive"}`}
                  style={{ width: `${Math.min(Math.max(p.roi, 0), 200) / 2}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-[10px]">
                <div>
                  <p className="text-muted-foreground">Modal</p>
                  <p className="font-bold text-foreground">RM {p.totalCapital.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pendapatan</p>
                  <p className="font-bold text-foreground">RM {p.totalRevenue.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Untung</p>
                  <p className={`font-bold ${p.netProfit >= 0 ? "text-primary" : "text-destructive"}`}>RM {p.netProfit.toLocaleString()}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface SmartFarmPlannerProps {
  hektar: number;
  ekar: number;
  relong: number;
  relongLabel: string;
  perimeter: number;
  stateConfig: StateUnitConfig | null;
  selectedCrop: string;
  onCropChange: (crop: string) => void;
  isRainFed: boolean;
  onRainFedChange: (val: boolean) => void;
  namaLot: string;
  koordinat: [number, number][] | null;
}

const SmartFarmPlanner = ({
  hektar, ekar, relong, relongLabel, perimeter,
  stateConfig, selectedCrop, onCropChange,
  isRainFed, onRainFedChange, namaLot, koordinat,
}: SmartFarmPlannerProps) => {
  const navigate = useNavigate();
  const plan = calculateSmartFarmPlan(ekar, selectedCrop);
  const zakatAmount = calculateZakat(plan.estimatedYieldTons, selectedCrop === "padi" ? 1450 : 850, isRainFed);

  const goToMarketplace = (servis?: string) => {
    navigate("/servis-sawah" + (servis ? `?servis=${encodeURIComponent(servis)}` : ""));
  };

  return (
    <div className="space-y-4 mt-4">
      {/* === HEADER: Farm Blueprint === */}
      <div className="bg-gradient-to-br from-primary/10 to-accent border-2 border-primary/30 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sprout className="w-6 h-6 text-primary" />
          <div>
            <h3 className="font-extrabold text-foreground text-base">📋 Pelan Ladang Pintar</h3>
            <p className="text-[10px] text-muted-foreground">Auto-kira berdasarkan {relongLabel} • Standard MADA/KADA</p>
          </div>
        </div>

        {/* Crop selector */}
        <div className="mb-3">
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Jenis Tanaman</label>
          <div className="flex flex-wrap gap-2">
            {CROP_OPTIONS.map((c) => (
              <button key={c.value} onClick={() => onCropChange(c.value)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${selectedCrop === c.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Area summary */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-card rounded-xl p-2.5 text-center">
            <p className="text-[10px] text-muted-foreground">Ekar</p>
            <p className="text-sm font-extrabold text-foreground">{ekar.toFixed(2)}</p>
          </div>
          <div className="bg-card rounded-xl p-2.5 text-center">
            <p className="text-[10px] text-muted-foreground">Hektar</p>
            <p className="text-sm font-extrabold text-primary">{hektar.toFixed(2)}</p>
          </div>
          <div className="bg-card rounded-xl p-2.5 text-center">
            <p className="text-[10px] text-muted-foreground">{relongLabel}</p>
            <p className="text-sm font-extrabold text-foreground">{relong.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* === SHOPPING LIST (Bahan Input) === */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <ShoppingCart className="w-5 h-5 text-primary" />
          <span className="font-bold text-foreground">🛒 Senarai Belian (Input Pertanian)</span>
        </div>

        {/* Seed/Seedlings */}
        <div className="bg-accent rounded-xl p-3 mb-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-foreground flex items-center gap-1">
                {selectedCrop === "sawit" ? <TreePine className="w-3.5 h-3.5" /> : <Wheat className="w-3.5 h-3.5" />}
                {selectedCrop === "padi" ? "Benih (Seed)" : "Anak Pokok"}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{plan.seedDescription}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-extrabold text-primary">
                {plan.seedKg > 0 ? `${plan.seedKg} kg` : plan.seedlings.toLocaleString()}
              </p>
              {plan.seedlings > 0 && <p className="text-[10px] text-muted-foreground">pokok</p>}
            </div>
          </div>
        </div>

        {/* Fertilizer details */}
        <div className="space-y-2 mb-3">
          {plan.fertilizerDetails.map((f, i) => (
            <div key={i} className="flex items-center justify-between bg-accent rounded-xl p-3">
              <div>
                <p className="text-xs font-bold text-foreground">🧪 {f.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-foreground">{f.bagsOrKg} {f.unit}</span>
                <Button size="sm" variant="outline" className="h-7 px-2 rounded-lg text-[10px] gap-1"
                  onClick={() => goToMarketplace("baja")}>
                  <ExternalLink className="w-3 h-3" /> Cari
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Pesticide */}
        {plan.pesticideLiters > 0 && (
          <div className="flex items-center justify-between bg-accent rounded-xl p-3">
            <p className="text-xs font-bold text-foreground">🧴 Racun Perosak/Rumpai</p>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-foreground">{plan.pesticideLiters} liter</span>
              <Button size="sm" variant="outline" className="h-7 px-2 rounded-lg text-[10px] gap-1"
                onClick={() => goToMarketplace("racun")}>
                <ExternalLink className="w-3 h-3" /> Cari
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* === SERVICE COSTING === */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Tractor className="w-5 h-5 text-primary" />
          <span className="font-bold text-foreground">🔧 Kos Servis & Jentera</span>
        </div>

        <div className="space-y-2">
          {plan.serviceCosts.map((s, i) => (
            <div key={i} className="flex items-center justify-between bg-accent rounded-xl p-3">
              <p className="text-xs font-bold text-foreground">{s.emoji} {s.name}</p>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-foreground">RM {s.cost.toLocaleString()}</span>
                {s.bookable && (
                  <Button size="sm" className="h-7 px-2.5 rounded-lg text-[10px] gap-1"
                    onClick={() => goToMarketplace(s.name)}>
                    Pesan
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 pt-3 border-t border-border flex justify-between items-center">
          <span className="text-sm font-semibold text-muted-foreground">Jumlah Kos Servis</span>
          <span className="text-lg font-extrabold text-foreground">RM {plan.totalServiceCost.toLocaleString()}</span>
        </div>
      </div>

      {/* === ROI & PROFIT ANALYSIS === */}
      <div className="bg-card border-2 border-primary/20 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="w-5 h-5 text-primary" />
          <span className="font-bold text-foreground">📊 Analisa Untung / Rugi (ROI)</span>
        </div>

        {/* Yield prediction */}
        <div className="bg-primary/5 rounded-xl p-3 mb-3">
          <p className="text-xs font-bold text-muted-foreground mb-1">📦 Anggaran Hasil Tuaian</p>
          <p className="text-2xl font-extrabold text-primary">{plan.estimatedYieldTons} <span className="text-sm font-medium text-muted-foreground">tan</span></p>
          <p className="text-[10px] text-muted-foreground mt-1">
            {selectedCrop === "padi" ? "Purata 2.5 tan/ekar (Standard Malaysia)" : 
             selectedCrop === "sawit" ? "Purata 0.8 tan/ekar/bulan (FFB matang)" : 
             "Anggaran berdasarkan piawai umum"}
          </p>
        </div>

        {/* Revenue breakdown */}
        <div className="space-y-2 mb-3">
          {plan.revenueBreakdown.map((r, i) => (
            <div key={i} className="flex justify-between text-sm">
              <span className="text-muted-foreground">{r.label}</span>
              <span className="font-bold text-foreground">RM {r.amount.toLocaleString()}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm pt-1 border-t border-border">
            <span className="font-semibold text-foreground">Jumlah Pendapatan</span>
            <span className="font-extrabold text-primary text-base">RM {plan.totalRevenue.toLocaleString()}</span>
          </div>
        </div>

        {/* Zakat */}
        <div className="mb-3">
          <div className="flex gap-2 mb-2">
            <button onClick={() => onRainFedChange(true)} className={`px-3 py-1 rounded-full text-[10px] font-bold ${isRainFed ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              🌧️ Tadah Hujan (10%)
            </button>
            <button onClick={() => onRainFedChange(false)} className={`px-3 py-1 rounded-full text-[10px] font-bold ${!isRainFed ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              💧 Saliran (5%)
            </button>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Zakat Pertanian</span>
            <span className="font-bold text-foreground">RM {zakatAmount.toLocaleString()}</span>
          </div>
        </div>

        {/* SUMMARY: Capital vs Revenue vs Profit */}
        <div className="bg-accent rounded-xl p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1"><TrendingDown className="w-3.5 h-3.5" /> Modal Awal (Total Kos)</span>
            <span className="font-extrabold text-destructive">RM {plan.totalCapital.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> Anggaran Pendapatan</span>
            <span className="font-extrabold text-foreground">RM {plan.totalRevenue.toLocaleString()}</span>
          </div>
          <div className="border-t border-border pt-2 flex justify-between">
            <span className="font-bold text-foreground flex items-center gap-1">
              {plan.netProfit >= 0 ? <TrendingUp className="w-4 h-4 text-primary" /> : <TrendingDown className="w-4 h-4 text-destructive" />}
              Untung Bersih
            </span>
            <span className={`text-xl font-extrabold ${plan.netProfit >= 0 ? "text-primary" : "text-destructive"}`}>
              RM {plan.netProfit.toLocaleString()}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground flex items-center gap-1"><BadgePercent className="w-3 h-3" /> ROI</span>
            <span className={`font-bold ${plan.roi >= 0 ? "text-primary" : "text-destructive"}`}>{plan.roi}%</span>
          </div>
        </div>
      </div>

      {/* === ROI COMPARISON === */}
      <RoiComparison ekar={ekar} isRainFed={isRainFed} selectedCrop={selectedCrop} />

      {/* === SAVE / PRINT === */}
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1 h-12 rounded-2xl gap-2 font-bold" onClick={() => {
          exportLotPDF({
            namaLot: namaLot || "Lot Tanah",
            hektar, ekar, relong, relongLabel, perimeter, stateConfig,
            selectedCrop, isRainFed, koordinat,
          });
          toast.success("PDF berjaya dimuat turun!");
        }}>
          <FileDown className="w-4 h-4" /> Cetak Laporan
        </Button>
        <Button className="flex-1 h-12 rounded-2xl gap-2 font-bold" onClick={() => goToMarketplace()}>
          <ShoppingCart className="w-4 h-4" /> Pesan Servis
        </Button>
      </div>
    </div>
  );
};

export default SmartFarmPlanner;
