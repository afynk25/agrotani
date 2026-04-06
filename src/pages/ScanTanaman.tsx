import { useState, useRef, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Camera, Upload, Loader2, Leaf, ChevronDown, Lock, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { detectStateFromCoords } from "@/lib/gps-units";

const CROP_CATEGORIES = [
  { value: "auto", label: "🔍 Auto-Detect", desc: "AI kenal pasti sendiri" },
  { value: "Padi", label: "🌾 Padi", desc: "Sawah & bendang" },
  { value: "Sawit", label: "🌴 Sawit", desc: "Kelapa sawit" },
  { value: "Cili", label: "🌶️ Cili", desc: "Cili & lada" },
  { value: "Sayur", label: "🥬 Sayur-sayuran", desc: "Kangkung, bayam, dll" },
  { value: "Buah", label: "🍈 Buah-buahan", desc: "Durian, rambutan, dll" },
  { value: "Bunga", label: "🌸 Bunga & Hiasan", desc: "Orkid, ros, dll" },
  { value: "Getah", label: "🌳 Getah", desc: "Pokok getah" },
  { value: "Herba", label: "🌿 Herba", desc: "Kunyit, halia, serai" },
];

const ScanTanaman = () => {
  const { user } = useAuth();
  const { isPremium, startCheckout } = useSubscription();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userState, setUserState] = useState<string | null>(null);
  const [cropCategory, setCropCategory] = useState("auto");
  const [showCategories, setShowCategories] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const cfg = detectStateFromCoords(pos.coords.latitude, pos.coords.longitude);
        if (cfg) setUserState(cfg.state);
      },
      () => {},
      { enableHighAccuracy: false, timeout: 5000 }
    );
  }, []);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Sila pilih fail gambar"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Gambar terlalu besar (maks 5MB)"); return; }
    const reader = new FileReader();
    reader.onload = () => { setImagePreview(reader.result as string); setResult(null); };
    reader.readAsDataURL(file);
  };

  const analyze = async () => {
    if (!imagePreview || !user) return;
    setLoading(true);
    setResult(null);
    try {
      const base64 = imagePreview.split(",")[1];
      const { data, error } = await supabase.functions.invoke("ai-scan", {
        body: { imageBase64: base64, userState: userState || undefined, cropCategory },
      });
      if (error) throw error;
      setResult(data.result);
      await supabase.from("scan_history").insert({
        user_id: user.id,
        masalah: data.result,
        cadangan: cropCategory,
      });
      toast.success("Analisa selesai!");
    } catch (e: any) {
      toast.error(e.message || "Ralat analisa gambar");
    } finally {
      setLoading(false);
    }
  };

  // Split result into diagnosis (free) and treatment (pro)
  const splitResult = (text: string) => {
    const lines = text.split("\n");
    const treatmentKeywords = ["cadangan rawatan", "rawatan", "tindakan segera", "produk disyorkan", "recommended", "kos anggaran", "langkah"];
    let diagnosisLines: string[] = [];
    let treatmentLines: string[] = [];
    let inTreatment = false;

    for (const line of lines) {
      const lower = line.toLowerCase();
      if (!inTreatment && treatmentKeywords.some(k => lower.includes(k))) {
        inTreatment = true;
      }
      if (inTreatment) {
        treatmentLines.push(line);
      } else {
        diagnosisLines.push(line);
      }
    }
    return {
      diagnosis: diagnosisLines.join("\n") || text,
      treatment: treatmentLines.join("\n"),
    };
  };

  const selectedCrop = CROP_CATEGORIES.find(c => c.value === cropCategory)!;

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Doktor Tanaman AI" subtitle="Diagnosis penyakit semua jenis tanaman" />

      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />

      {/* Crop Category Selector */}
      <div className="mb-4">
        <button
          onClick={() => setShowCategories(!showCategories)}
          className="w-full flex items-center justify-between bg-card border border-border rounded-2xl px-4 py-3 text-left"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">{selectedCrop.label.split(" ")[0]}</span>
            <div>
              <p className="text-sm font-bold text-foreground">{selectedCrop.label.slice(2).trim()}</p>
              <p className="text-[10px] text-muted-foreground">{selectedCrop.desc}</p>
            </div>
          </div>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showCategories ? "rotate-180" : ""}`} />
        </button>

        {showCategories && (
          <div className="mt-2 bg-card border border-border rounded-2xl overflow-hidden">
            {CROP_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => { setCropCategory(cat.value); setShowCategories(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-border last:border-b-0 transition-colors ${
                  cropCategory === cat.value ? "bg-primary/10" : "hover:bg-accent"
                }`}
              >
                <span className="text-lg">{cat.label.split(" ")[0]}</span>
                <div>
                  <p className="text-sm font-semibold text-foreground">{cat.label.slice(2).trim()}</p>
                  <p className="text-[10px] text-muted-foreground">{cat.desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {!imagePreview ? (
        <div className="flex flex-col items-center py-8">
          <div className="w-20 h-20 rounded-3xl gradient-gold flex items-center justify-center mb-5">
            <Leaf className="w-10 h-10 text-foreground" />
          </div>
          <h2 className="text-lg font-extrabold text-foreground mb-2">Doktor Tanaman AI</h2>
          <p className="text-sm text-muted-foreground mb-4 max-w-xs text-center">
            Ambil gambar mana-mana tanaman — padi, sawit, cili, durian, orkid. AI akan diagnos penyakit & beri rawatan lengkap.
          </p>
          {!isPremium && (
            <div className="bg-accent rounded-xl px-3 py-1.5 mb-4 text-xs text-accent-foreground font-medium">
              🆓 Percuma: Diagnosis sahaja • Pro: Rawatan penuh
            </div>
          )}
          {userState && (
            <div className="bg-accent rounded-xl px-3 py-1.5 mb-4 text-xs text-accent-foreground font-medium">
              📍 Lokasi: {userState}
            </div>
          )}
          <div className="flex gap-3 w-full">
            <Button onClick={() => fileRef.current?.click()} className="flex-1 h-14 rounded-2xl gap-2 font-bold">
              <Camera className="w-5 h-5" /> Ambil Gambar
            </Button>
            <Button variant="outline" onClick={() => {
              if (fileRef.current) {
                fileRef.current.removeAttribute("capture");
                fileRef.current.click();
                fileRef.current.setAttribute("capture", "environment");
              }
            }} className="flex-1 h-14 rounded-2xl gap-2 font-bold">
              <Upload className="w-5 h-5" /> Muat Naik
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-border">
            <img src={imagePreview} alt="Gambar tanaman" className="w-full h-64 object-cover" />
            <button onClick={() => { setImagePreview(null); setResult(null); }}
              className="absolute top-3 right-3 bg-background/80 backdrop-blur rounded-xl px-3 py-1.5 text-xs font-semibold">
              Tukar
            </button>
            <div className="absolute bottom-3 left-3 bg-background/80 backdrop-blur rounded-xl px-3 py-1.5 text-xs font-semibold">
              {selectedCrop.label}
            </div>
          </div>
          {!result && (
            <Button onClick={analyze} disabled={loading} className="w-full h-14 rounded-2xl font-bold gap-2">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Leaf className="w-5 h-5" />}
              {loading ? "Menganalisa..." : "Diagnos Sekarang"}
            </Button>
          )}
          {result && (() => {
            const { diagnosis, treatment } = splitResult(result);
            return (
              <div className="bg-accent rounded-2xl p-5">
                <h3 className="font-bold text-accent-foreground mb-3">🩺 Keputusan Doktor Tanaman AI</h3>
                {/* Diagnosis - always visible */}
                <div className="prose prose-sm max-w-none text-foreground">
                  <ReactMarkdown>{diagnosis}</ReactMarkdown>
                </div>

                {/* Treatment - blurred for free users */}
                {treatment && (
                  <div className="relative mt-4">
                    {!isPremium && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/60 backdrop-blur-md rounded-xl">
                        <Lock className="w-8 h-8 text-muted-foreground mb-2" />
                        <p className="text-sm font-bold text-foreground mb-1">Rawatan & Produk Dikunci</p>
                        <p className="text-xs text-muted-foreground mb-3 text-center px-4">
                          Naik taraf Pro untuk lihat pelan rawatan penuh & produk yang disyorkan
                        </p>
                        <Button onClick={startCheckout} size="sm" className="h-10 rounded-xl font-bold gap-2 gradient-gold text-foreground border-0">
                          <Crown className="w-4 h-4" /> Unlock Pro — RM10
                        </Button>
                      </div>
                    )}
                    <div className={!isPremium ? "select-none" : ""}>
                      <div className="prose prose-sm max-w-none text-foreground">
                        <ReactMarkdown>{treatment}</ReactMarkdown>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 mt-4">
                  <Button variant="outline" onClick={() => { setImagePreview(null); setResult(null); }} className="flex-1 h-12 rounded-2xl">
                    Scan Lagi
                  </Button>
                  <Button variant="outline" onClick={() => {
                    window.location.href = "/servis";
                  }} className="flex-1 h-12 rounded-2xl text-primary">
                    🛒 Cari Kedai
                  </Button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default ScanTanaman;
