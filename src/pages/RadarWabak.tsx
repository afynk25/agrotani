import PageHeader from "@/components/PageHeader";
import { Shield, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isAdminDemo } from "@/lib/demo-data";

const RadarWabak = () => {
  const { user } = useAuth();
  const showDemo = isAdminDemo(user?.email);

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Radar Wabak" subtitle="Pantau serangan penyakit setempat" />

      {showDemo ? (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold text-foreground text-center">
            Peta Serangan Ulat Batang & Karah Padi (Live)
          </h2>

          {/* Map placeholder with heatmap zones */}
          <div className="relative w-full rounded-2xl overflow-hidden border border-border bg-card" style={{ aspectRatio: "4/3" }}>
            {/* Base map image - Malaysia outline */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-950 dark:to-emerald-900">
              {/* Simplified Perak region representation */}
              <svg viewBox="0 0 400 300" className="w-full h-full opacity-30">
                <path d="M120,80 L180,60 L220,70 L260,90 L280,130 L270,180 L240,220 L200,240 L160,230 L130,200 L110,160 L100,120 Z" fill="hsl(var(--primary))" opacity="0.3" stroke="hsl(var(--primary))" strokeWidth="1.5" />
                <text x="180" y="155" fontSize="12" fill="hsl(var(--foreground))" textAnchor="middle" fontWeight="bold" opacity="0.5">PERAK</text>
                {/* State borders suggestion */}
                <path d="M80,40 L320,40 L340,100 L330,200 L300,260 L100,270 L70,200 L60,100 Z" fill="none" stroke="hsl(var(--border))" strokeWidth="1" strokeDasharray="4,4" />
                <text x="90" y="55" fontSize="8" fill="hsl(var(--muted-foreground))" opacity="0.6">KEDAH</text>
                <text x="300" y="250" fontSize="8" fill="hsl(var(--muted-foreground))" opacity="0.6">SELANGOR</text>
              </svg>
            </div>

            {/* Heatmap Zone 1: Bagan Serai */}
            <div className="absolute" style={{ top: "30%", left: "35%", transform: "translate(-50%, -50%)" }}>
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-red-500/20 animate-pulse" />
                <div className="absolute inset-2 rounded-full bg-red-500/30" />
                <div className="absolute inset-4 rounded-full bg-red-500/50" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                </div>
              </div>
              <p className="text-[10px] font-bold text-red-700 dark:text-red-400 text-center mt-1 bg-background/80 rounded px-1">Bagan Serai</p>
            </div>

            {/* Heatmap Zone 2: Sungai Siput */}
            <div className="absolute" style={{ top: "55%", left: "60%", transform: "translate(-50%, -50%)" }}>
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-red-500/15 animate-pulse" style={{ animationDelay: "0.5s" }} />
                <div className="absolute inset-2 rounded-full bg-red-500/25" />
                <div className="absolute inset-4 rounded-full bg-red-500/40" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
              </div>
              <p className="text-[10px] font-bold text-red-700 dark:text-red-400 text-center mt-1 bg-background/80 rounded px-1">Sg. Siput</p>
            </div>

            {/* Heatmap Zone 3: Kerian */}
            <div className="absolute" style={{ top: "25%", left: "55%", transform: "translate(-50%, -50%)" }}>
              <div className="relative">
                <div className="w-14 h-14 rounded-full bg-orange-500/20 animate-pulse" style={{ animationDelay: "1s" }} />
                <div className="absolute inset-2 rounded-full bg-orange-500/30" />
                <div className="absolute inset-3 rounded-full bg-orange-500/45" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-orange-600" />
                </div>
              </div>
              <p className="text-[10px] font-bold text-orange-700 dark:text-orange-400 text-center mt-1 bg-background/80 rounded px-1">Kerian</p>
            </div>

            {/* Legend */}
            <div className="absolute bottom-2 right-2 bg-background/90 rounded-xl p-2 border border-border text-[9px] space-y-1">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500" /> <span className="text-foreground font-semibold">Kritikal</span></div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-orange-500" /> <span className="text-foreground font-semibold">Sederhana</span></div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-yellow-500" /> <span className="text-foreground font-semibold">Rendah</span></div>
            </div>
          </div>

          {/* Alert cards */}
          <div className="space-y-2">
            {[
              { daerah: "Bagan Serai", perosak: "Ulat Batang Padi", tahap: "Kritikal", kawasan: "120 Ha", color: "bg-red-500" },
              { daerah: "Sungai Siput", perosak: "Karah Padi (Blast)", tahap: "Kritikal", kawasan: "85 Ha", color: "bg-red-500" },
              { daerah: "Kerian", perosak: "Ulat Batang Padi", tahap: "Sederhana", kawasan: "45 Ha", color: "bg-orange-500" },
            ].map((a) => (
              <div key={a.daerah} className="bg-card rounded-xl border border-border p-3 flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${a.color} shrink-0`} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-foreground">{a.daerah} — {a.perosak}</p>
                  <p className="text-[10px] text-muted-foreground">Kawasan terjejas: {a.kawasan}</p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${a.tahap === "Kritikal" ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" : "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300"}`}>
                  {a.tahap}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-farm-yellow-light flex items-center justify-center mb-5">
            <Shield className="w-10 h-10 text-farm-yellow" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground mb-3">Radar Wabak Nasional</h1>
          <p className="text-sm text-muted-foreground">Tiada data wabak untuk dipaparkan buat masa ini.</p>
        </div>
      )}
    </div>
  );
};

export default RadarWabak;
