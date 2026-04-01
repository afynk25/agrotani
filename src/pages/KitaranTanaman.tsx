import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import PremiumGate from "@/components/PremiumGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Sprout, Plus, Trash2, CheckCircle2, Circle, Clock, BookOpen } from "lucide-react";
import VoiceInput from "@/components/VoiceInput";
import { Textarea } from "@/components/ui/textarea";

const FASA_LIST = [
  { nama: "Penyediaan Tanah", hari: 14 },
  { nama: "Menyemai", hari: 21 },
  { nama: "Membaja 1", hari: 14 },
  { nama: "Membaja 2", hari: 21 },
  { nama: "Kawalan Serangga", hari: 14 },
  { nama: "Pembungaan", hari: 28 },
  { nama: "Menuai", hari: 7 },
];

const TOTAL_HARI = FASA_LIST.reduce((s, f) => s + f.hari, 0);

interface Cycle {
  id: string;
  tanah_id: string | null;
  tarikh_mula: string;
  fasa_semasa: string;
  progress_percent: number;
  status: string;
}

const getFasaFromDay = (daysSinceStart: number) => {
  let cumulative = 0;
  for (let i = 0; i < FASA_LIST.length; i++) {
    cumulative += FASA_LIST[i].hari;
    if (daysSinceStart < cumulative) return i;
  }
  return FASA_LIST.length - 1;
};

const CycleTimeline = ({ cycle }: { cycle: Cycle }) => {
  const start = new Date(cycle.tarikh_mula);
  const today = new Date();
  const daysSinceStart = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  const currentFasa = getFasaFromDay(daysSinceStart);
  const progress = Math.min(100, Math.round((daysSinceStart / TOTAL_HARI) * 100));

  let cumulativeDays = 0;

  return (
    <div className="bg-card rounded-2xl border border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Mula: {start.toLocaleDateString("ms-MY")}</p>
          <p className="text-sm font-bold text-foreground mt-0.5">
            Hari ke-{Math.max(0, daysSinceStart)} / {TOTAL_HARI}
          </p>
        </div>
        <div className={`px-3 py-1 rounded-full text-[10px] font-bold ${cycle.status === "aktif" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
          {cycle.status === "aktif" ? "AKTIF" : "SELESAI"}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
      </div>

      {/* Timeline */}
      <div className="space-y-2 pt-1">
        {FASA_LIST.map((fasa, idx) => {
          const fasaStart = cumulativeDays;
          cumulativeDays += fasa.hari;
          const isDone = daysSinceStart >= cumulativeDays;
          const isCurrent = idx === currentFasa;
          const targetDate = new Date(start);
          targetDate.setDate(targetDate.getDate() + fasaStart);

          return (
            <div key={idx} className={`flex items-center gap-3 p-2.5 rounded-xl transition-all ${isCurrent ? "bg-accent border border-primary/30" : ""}`}>
              {isDone ? (
                <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
              ) : isCurrent ? (
                <Clock className="w-5 h-5 text-primary shrink-0 animate-pulse" />
              ) : (
                <Circle className="w-5 h-5 text-muted-foreground/40 shrink-0" />
              )}
              <div className="flex-1">
                <p className={`text-sm font-semibold ${isDone ? "text-muted-foreground line-through" : isCurrent ? "text-primary" : "text-foreground"}`}>
                  {fasa.nama}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {targetDate.toLocaleDateString("ms-MY")} • {fasa.hari} hari
                </p>
              </div>
              {isCurrent && (
                <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">SEKARANG</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const KitaranContent = () => {
  const { user } = useAuth();
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [tanah, setTanah] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedTanah, setSelectedTanah] = useState("");
  const [logNote, setLogNote] = useState("");

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [cyclesRes, tanahRes] = await Promise.all([
        supabase.from("tanaman_cycle").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("tanah").select("*").eq("user_id", user.id),
      ]);
      if (cyclesRes.data) setCycles(cyclesRes.data as any);
      if (tanahRes.data) setTanah(tanahRes.data);
    };
    load();
  }, [user]);

  const addCycle = async () => {
    if (!user) return;
    const { data, error } = await supabase.from("tanaman_cycle").insert({
      user_id: user.id,
      tanah_id: selectedTanah || null,
      tarikh_mula: newDate,
      fasa_semasa: "penyediaan",
      progress_percent: 0,
      status: "aktif",
    } as any).select().single();
    if (error) { toast.error("Gagal menambah kitaran"); return; }
    setCycles([data as any, ...cycles]);
    setShowForm(false);
    toast.success("Kitaran baru ditambah!");
  };

  const deleteCycle = async (id: string) => {
    await supabase.from("tanaman_cycle").delete().eq("id", id);
    setCycles(cycles.filter((c) => c.id !== id));
    toast.success("Kitaran dipadam");
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kitaran Tanaman" subtitle="Jejak fasa tanaman anda" />

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full h-12 rounded-2xl gap-2 font-bold mb-5">
          <Plus className="w-5 h-5" /> Mula Kitaran Baru
        </Button>
      ) : (
        <div className="bg-card border border-border rounded-2xl p-4 space-y-3 mb-5">
          <p className="text-sm font-bold text-foreground">Kitaran Baru</p>
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1 block">Tarikh Mula Tanam</label>
            <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="h-11 rounded-xl" />
          </div>
          {tanah.length > 0 && (
            <div>
              <label className="text-xs font-semibold text-muted-foreground mb-1 block">Lot Tanah (pilihan)</label>
              <select value={selectedTanah} onChange={(e) => setSelectedTanah(e.target.value)} className="flex h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm">
                <option value="">Tiada lot dipilih</option>
                {tanah.map((t) => <option key={t.id} value={t.id}>{t.nama_lot} ({Number(t.keluasan).toFixed(2)} ha)</option>)}
              </select>
            </div>
          )}
          <div className="flex gap-2">
            <Button onClick={addCycle} className="flex-1 h-11 rounded-xl font-bold">Simpan</Button>
            <Button variant="outline" onClick={() => setShowForm(false)} className="h-11 rounded-xl">Batal</Button>
          </div>
        </div>
      )}

      {cycles.length === 0 && !showForm && (
        <div className="flex flex-col items-center py-12 text-center">
          <div className="w-16 h-16 rounded-2xl gradient-gold flex items-center justify-center mb-4">
            <Sprout className="w-8 h-8 text-foreground" />
          </div>
          <p className="text-sm text-muted-foreground max-w-xs">
            Belum ada kitaran. Tekan butang di atas untuk mula menjejak fasa tanaman anda.
          </p>
        </div>
      )}

      {/* E-Logbook Voice Entry */}
      {cycles.length > 0 && (
        <div className="bg-card border border-border rounded-2xl p-4 space-y-3 mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-foreground">E-Logbook (MyGAP/MSPO)</span>
          </div>
          <Textarea
            placeholder="Catat aktiviti di sini atau guna suara..."
            value={logNote}
            onChange={(e) => setLogNote(e.target.value)}
            className="min-h-[60px] rounded-xl text-sm"
          />
          <div className="flex gap-2">
            <VoiceInput
              onTranscript={(text) => setLogNote((prev) => prev ? prev + " " + text : text)}
              label="🎤 Catat Suara"
              className="flex-1"
            />
            <Button
              onClick={async () => {
                if (!user || !logNote.trim() || !cycles[0]) return;
                const { error } = await supabase.from("aktiviti").insert({
                  user_id: user.id,
                  cycle_id: cycles[0].id,
                  jenis: "logbook",
                  nota: logNote.trim(),
                  kos: 0,
                });
                if (error) { toast.error("Gagal simpan"); return; }
                toast.success("Catatan logbook disimpan!");
                setLogNote("");
              }}
              disabled={!logNote.trim()}
              className="h-12 rounded-2xl font-bold"
            >
              Simpan
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {cycles.map((cycle) => (
          <div key={cycle.id} className="relative">
            <CycleTimeline cycle={cycle} />
            <button onClick={() => deleteCycle(cycle.id)} className="absolute top-4 right-4 text-muted-foreground hover:text-destructive">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

const KitaranTanaman = () => (
  <PremiumGate feature="Kitaran Tanaman">
    <KitaranContent />
  </PremiumGate>
);

export default KitaranTanaman;
