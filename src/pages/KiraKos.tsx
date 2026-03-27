import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wallet, Plus, Trash2, Save } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface KosItem {
  id: number;
  jenis: string;
  kuantiti: string;
  harga: string;
}

const KiraKos = () => {
  const { user } = useAuth();
  const [keluasan, setKeluasan] = useState("");
  const [items, setItems] = useState<KosItem[]>([{ id: 1, jenis: "", kuantiti: "", harga: "" }]);

  const addItem = () => setItems([...items, { id: Date.now(), jenis: "", kuantiti: "", harga: "" }]);
  const removeItem = (id: number) => items.length > 1 && setItems(items.filter((i) => i.id !== id));
  const updateItem = (id: number, field: keyof KosItem, value: string) =>
    setItems(items.map((i) => (i.id === id ? { ...i, [field]: value } : i)));

  const totalKos = items.reduce((sum, i) => sum + (parseFloat(i.kuantiti) || 0) * (parseFloat(i.harga) || 0), 0);
  const kosPerHektar = keluasan ? totalKos / (parseFloat(keluasan) || 1) : 0;

  const simpan = async () => {
    if (!user) return;
    const validItems = items.filter((i) => i.jenis.trim());
    if (!validItems.length) {
      toast.error("Tiada item untuk disimpan");
      return;
    }
    const inserts = validItems.map((i) => ({
      user_id: user.id,
      jenis: i.jenis.trim(),
      jumlah_rm: (parseFloat(i.kuantiti) || 0) * (parseFloat(i.harga) || 0),
    }));
    const { error } = await supabase.from("kos").insert(inserts);
    if (error) toast.error("Gagal menyimpan");
    else toast.success("Data kos berjaya disimpan!");
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Kos & Baja" subtitle="Catat perbelanjaan pertanian" />

      <div className="space-y-4">
        <div>
          <label className="text-sm font-semibold text-foreground mb-1.5 block">Keluasan Tanah (hektar)</label>
          <Input type="number" placeholder="Contoh: 2.5" value={keluasan} onChange={(e) => setKeluasan(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>

        <h3 className="text-sm font-bold text-foreground pt-2">Senarai Kos</h3>

        {items.map((item, idx) => (
          <div key={item.id} className="bg-card border border-border rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-muted-foreground">Item {idx + 1}</span>
              {items.length > 1 && (
                <button onClick={() => removeItem(item.id)} className="text-destructive"><Trash2 className="w-4 h-4" /></button>
              )}
            </div>
            <Input placeholder="Jenis (cth: Baja Urea)" value={item.jenis} onChange={(e) => updateItem(item.id, "jenis", e.target.value)} className="h-11 rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <Input type="number" placeholder="Kuantiti" value={item.kuantiti} onChange={(e) => updateItem(item.id, "kuantiti", e.target.value)} className="h-11 rounded-xl" />
              <Input type="number" step="0.01" placeholder="Harga (RM)" value={item.harga} onChange={(e) => updateItem(item.id, "harga", e.target.value)} className="h-11 rounded-xl" />
            </div>
          </div>
        ))}

        <Button variant="outline" onClick={addItem} className="w-full h-12 rounded-2xl gap-2"><Plus className="w-4 h-4" /> Tambah Item</Button>

        {totalKos > 0 && (
          <div className="bg-accent rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Wallet className="w-5 h-5 text-accent-foreground" />
              <span className="font-bold text-accent-foreground">Ringkasan Kos</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Jumlah Kos</span>
              <span className="font-extrabold text-foreground">RM {totalKos.toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Kos Per Hektar</span>
              <span className="font-extrabold text-primary">RM {kosPerHektar.toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
            </div>
            {user && (
              <Button variant="outline" onClick={simpan} className="w-full h-12 rounded-2xl gap-2 mt-2">
                <Save className="w-4 h-4" /> Simpan Data
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default KiraKos;
