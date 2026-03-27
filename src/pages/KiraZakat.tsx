import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wheat, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const KiraZakat = () => {
  const { user } = useAuth();
  const [hasilPadi, setHasilPadi] = useState("");
  const [hargaPadi, setHargaPadi] = useState("1.20");
  const [kosOperasi, setKosOperasi] = useState("");
  const [kadarZakat, setKadarZakat] = useState<5 | 10>(10);
  const [saved, setSaved] = useState(false);

  const pendapatan = (parseFloat(hasilPadi) || 0) * (parseFloat(hargaPadi) || 0);
  const kos = parseFloat(kosOperasi) || 0;
  const asas = kadarZakat === 5 ? pendapatan : pendapatan - kos;
  const zakat = Math.max(0, asas * (kadarZakat / 100));
  const bersih = pendapatan - kos - zakat;
  const showResult = parseFloat(hasilPadi) > 0;

  const simpan = async () => {
    if (!user) return;
    const { error } = await supabase.from("zakat").insert({
      user_id: user.id,
      hasil: pendapatan,
      kos,
      zakat_rm: zakat,
    });
    if (error) toast.error("Gagal menyimpan");
    else {
      toast.success("Data zakat disimpan!");
      setSaved(true);
    }
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Zakat Pertanian" subtitle="Kira zakat hasil pertanian" />

      <div className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Hasil Padi (kg)</label>
          <Input type="number" placeholder="Contoh: 10000" value={hasilPadi} onChange={(e) => { setHasilPadi(e.target.value); setSaved(false); }} className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Harga Padi (RM/kg)</label>
          <Input type="number" step="0.01" placeholder="1.20" value={hargaPadi} onChange={(e) => { setHargaPadi(e.target.value); setSaved(false); }} className="h-12 rounded-xl text-base" />
        </div>
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Kos Operasi (RM)</label>
          <Input type="number" placeholder="Contoh: 3000" value={kosOperasi} onChange={(e) => { setKosOperasi(e.target.value); setSaved(false); }} className="h-12 rounded-xl text-base" />
        </div>

        <div>
          <label className="text-sm font-semibold text-foreground mb-2 block">Kadar Zakat</label>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => { setKadarZakat(10); setSaved(false); }} className={`h-14 rounded-2xl font-bold text-sm border-2 transition-all ${kadarZakat === 10 ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
              10% (Tadah Hujan)
            </button>
            <button onClick={() => { setKadarZakat(5); setSaved(false); }} className={`h-14 rounded-2xl font-bold text-sm border-2 transition-all ${kadarZakat === 5 ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
              5% (Tenaga Sendiri)
            </button>
          </div>
        </div>

        {showResult && (
          <div className="bg-accent rounded-2xl p-5 space-y-3 mt-4">
            <div className="flex items-center gap-2 mb-1">
              <Wheat className="w-5 h-5 text-accent-foreground" />
              <span className="font-bold text-accent-foreground">Keputusan Zakat</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Pendapatan</span>
              <span className="font-bold text-foreground">RM {pendapatan.toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Zakat ({kadarZakat}%)</span>
              <span className="font-extrabold text-primary">RM {zakat.toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t border-border pt-3 flex justify-between">
              <span className="text-muted-foreground text-sm">Bersih Selepas Zakat</span>
              <span className="font-extrabold text-foreground">RM {bersih.toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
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

export default KiraZakat;
