import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wheat, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const KiraHasil = () => {
  const { user } = useAuth();
  const [keluasan, setKeluasan] = useState("");
  const [hasilPerHektar, setHasilPerHektar] = useState("4000");
  const [hargaPadi, setHargaPadi] = useState("1.20");
  const [result, setResult] = useState<{ hasilKg: number; pendapatan: number } | null>(null);
  const [saved, setSaved] = useState(false);

  const kira = () => {
    const k = parseFloat(keluasan) || 0;
    const h = parseFloat(hasilPerHektar) || 0;
    const p = parseFloat(hargaPadi) || 0;
    const hasilKg = k * h;
    const pendapatan = hasilKg * p;
    setResult({ hasilKg, pendapatan });
    setSaved(false);
  };

  const simpan = async () => {
    if (!user || !result) return;
    const { error } = await supabase.from("hasil").insert({
      user_id: user.id,
      keluasan: parseFloat(keluasan) || 0,
      hasil_kg: result.hasilKg,
      pendapatan_rm: result.pendapatan,
    });
    if (error) {
      toast.error("Gagal menyimpan");
    } else {
      toast.success("Data hasil berjaya disimpan!");
      setSaved(true);
    }
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Hasil Padi" subtitle="Anggarkan hasil & pendapatan" />

      <div className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Keluasan Tanah (hektar)</label>
          <Input type="number" placeholder="Contoh: 2.5" value={keluasan} onChange={(e) => setKeluasan(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Hasil Per Hektar (kg)</label>
          <Input type="number" placeholder="Contoh: 4000" value={hasilPerHektar} onChange={(e) => setHasilPerHektar(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Harga Padi (RM/kg)</label>
          <Input type="number" step="0.01" placeholder="Contoh: 1.20" value={hargaPadi} onChange={(e) => setHargaPadi(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>

        <Button onClick={kira} className="w-full h-14 rounded-2xl text-base font-bold mt-2">
          Kira Sekarang
        </Button>

        {result && (
          <div className="bg-accent rounded-2xl p-5 mt-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Wheat className="w-5 h-5 text-accent-foreground" />
              <span className="font-bold text-accent-foreground">Keputusan</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Jumlah Hasil</span>
              <span className="font-extrabold text-foreground">{result.hasilKg.toLocaleString()} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Pendapatan</span>
              <span className="font-extrabold text-primary">RM {result.pendapatan.toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
            </div>
            {user && !saved && (
              <Button variant="outline" onClick={simpan} className="w-full h-12 rounded-2xl gap-2 mt-2">
                <Save className="w-4 h-4" /> Simpan Data
              </Button>
            )}
            {saved && <p className="text-xs text-primary text-center font-semibold">✓ Disimpan</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default KiraHasil;
