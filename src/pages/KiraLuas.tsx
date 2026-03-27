import PageHeader from "@/components/PageHeader";
import { MapPin, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";

const KiraLuas = () => {
  const [panjang, setPanjang] = useState("");
  const [lebar, setLebar] = useState("");

  const luasMeter = (parseFloat(panjang) || 0) * (parseFloat(lebar) || 0);
  const hektar = luasMeter / 10000;
  const ekar = hektar * 2.471;
  const relong = hektar * 1.3378;
  const showResult = luasMeter > 0;

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Luas Tanah" subtitle="Ukur keluasan sawah anda" />

      {/* GPS placeholder */}
      <div className="bg-muted rounded-2xl p-5 mb-6 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Lock className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">Peta GPS</p>
          <p className="text-xs text-muted-foreground">Ciri premium — lukis atas peta</p>
        </div>
      </div>

      {/* Manual calculator */}
      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
        <MapPin className="w-4 h-4 text-primary" /> Kira Manual
      </h3>

      <div className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Panjang (meter)</label>
          <Input type="number" placeholder="Contoh: 100" value={panjang} onChange={(e) => setPanjang(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Lebar (meter)</label>
          <Input type="number" placeholder="Contoh: 50" value={lebar} onChange={(e) => setLebar(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>

        {showResult && (
          <div className="bg-accent rounded-2xl p-5 space-y-3 mt-2">
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="w-5 h-5 text-accent-foreground" />
              <span className="font-bold text-accent-foreground">Keputusan</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Meter Persegi</span>
              <span className="font-extrabold text-foreground">{luasMeter.toLocaleString()} m²</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Hektar</span>
              <span className="font-extrabold text-primary">{hektar.toFixed(4)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Ekar</span>
              <span className="font-bold text-foreground">{ekar.toFixed(4)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Relong</span>
              <span className="font-bold text-foreground">{relong.toFixed(4)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KiraLuas;
