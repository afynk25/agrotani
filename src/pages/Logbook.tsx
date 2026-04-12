import PageHeader from "@/components/PageHeader";
import { ClipboardList, Mic, Plus, Sprout, Bug, Droplets } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { isAdminDemo } from "@/lib/demo-data";

const DEMO_ACTIVITIES = [
  { id: 1, tarikh: "10 April 2026", aktiviti: "Membaja NPK (15-15-15)", jenis: "baja", nota: "2 beg per hektar, cuaca cerah" },
  { id: 2, tarikh: "8 April 2026", aktiviti: "Semburan Racun Serangga", jenis: "racun", nota: "Kadar 2L/ha — kawalan ulat batang" },
  { id: 3, tarikh: "5 April 2026", aktiviti: "Pengairan Sawah", jenis: "air", nota: "Paras air 5cm — fasa membiak" },
  { id: 4, tarikh: "1 April 2026", aktiviti: "Membaja Urea", jenis: "baja", nota: "Top dressing 46-0-0, 1.5 beg/ha" },
  { id: 5, tarikh: "28 Mac 2026", aktiviti: "Semburan Racun Kulat", jenis: "racun", nota: "Kawalan karah padi (blast)" },
  { id: 6, tarikh: "25 Mac 2026", aktiviti: "Tanam Padi MR269", jenis: "tanam", nota: "Lot 45B Bagan Serai — 12 hektar" },
];

const iconMap: Record<string, React.ReactNode> = {
  baja: <Sprout className="w-4 h-4 text-primary" />,
  racun: <Bug className="w-4 h-4 text-destructive" />,
  air: <Droplets className="w-4 h-4 text-blue-500" />,
  tanam: <Sprout className="w-4 h-4 text-primary" />,
};

const Logbook = () => {
  const { user } = useAuth();
  const showDemo = isAdminDemo(user?.email);

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="E-Logbook MyGAP" subtitle="Rekod aktiviti bendang" />

      {showDemo ? (
        <div className="space-y-4">
          {/* Add button */}
          <button className="w-full bg-primary text-primary-foreground rounded-2xl p-3 flex items-center justify-center gap-2 font-bold text-sm hover:opacity-90 active:scale-[0.98] transition-all">
            <Plus className="w-5 h-5" />
            Tambah Aktiviti Baru
          </button>

          {/* Activity list */}
          <div className="space-y-2">
            {DEMO_ACTIVITIES.map((a) => (
              <div key={a.id} className="bg-card rounded-xl border border-border p-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0 mt-0.5">
                  {iconMap[a.jenis] || <ClipboardList className="w-4 h-4 text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-foreground">{a.aktiviti}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{a.nota}</p>
                  <p className="text-[10px] text-primary font-semibold mt-1">{a.tarikh}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-accent flex items-center justify-center mb-5">
            <ClipboardList className="w-10 h-10 text-primary" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground mb-3">E-Logbook MyGAP</h1>
          <p className="text-sm text-muted-foreground">Tiada rekod aktiviti. Mula rekod aktiviti bendang anda.</p>
        </div>
      )}

      {/* Floating Mic Button */}
      <button className="fixed bottom-24 right-5 w-14 h-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform z-50">
        <Mic className="w-6 h-6" />
      </button>
    </div>
  );
};

export default Logbook;
