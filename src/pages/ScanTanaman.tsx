import { useState, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import { Camera, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

const ScanTanaman = () => {
  const { user } = useAuth();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Sila pilih fail gambar");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Gambar terlalu besar (maks 5MB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const analyze = async () => {
    if (!imagePreview || !user) return;
    setLoading(true);
    setResult(null);

    try {
      const base64 = imagePreview.split(",")[1];
      const { data, error } = await supabase.functions.invoke("ai-scan", {
        body: { imageBase64: base64 },
      });

      if (error) throw error;
      setResult(data.result);

      // Save to history
      await supabase.from("scan_history").insert({
        user_id: user.id,
        masalah: data.result,
        cadangan: "",
      });
    } catch (e: any) {
      toast.error(e.message || "Ralat analisa gambar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Scan Penyakit" subtitle="Kesan penyakit tanaman via gambar" />

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
      />

      {!imagePreview ? (
        <div className="flex flex-col items-center py-12">
          <div className="w-20 h-20 rounded-3xl gradient-gold flex items-center justify-center mb-5">
            <Camera className="w-10 h-10 text-foreground" />
          </div>
          <h2 className="text-lg font-extrabold text-foreground mb-2">Scan Tanaman AI</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs text-center">
            Ambil gambar daun padi. AI akan kenalpasti penyakit dan beri cadangan rawatan.
          </p>
          <div className="flex gap-3 w-full">
            <Button onClick={() => fileRef.current?.click()} className="flex-1 h-14 rounded-2xl gap-2 font-bold">
              <Camera className="w-5 h-5" /> Ambil Gambar
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (fileRef.current) {
                  fileRef.current.removeAttribute("capture");
                  fileRef.current.click();
                  fileRef.current.setAttribute("capture", "environment");
                }
              }}
              className="flex-1 h-14 rounded-2xl gap-2 font-bold"
            >
              <Upload className="w-5 h-5" /> Muat Naik
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-border">
            <img src={imagePreview} alt="Gambar tanaman" className="w-full h-64 object-cover" />
            <button
              onClick={() => {
                setImagePreview(null);
                setResult(null);
              }}
              className="absolute top-3 right-3 bg-background/80 backdrop-blur rounded-xl px-3 py-1.5 text-xs font-semibold"
            >
              Tukar
            </button>
          </div>

          {!result && (
            <Button onClick={analyze} disabled={loading} className="w-full h-14 rounded-2xl font-bold gap-2">
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
              {loading ? "Menganalisa..." : "Analisa Sekarang"}
            </Button>
          )}

          {result && (
            <div className="bg-accent rounded-2xl p-5">
              <h3 className="font-bold text-accent-foreground mb-3">Keputusan Analisa</h3>
              <div className="prose prose-sm max-w-none text-foreground">
                <ReactMarkdown>{result}</ReactMarkdown>
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  setImagePreview(null);
                  setResult(null);
                }}
                className="w-full mt-4 h-12 rounded-2xl"
              >
                Scan Lagi
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ScanTanaman;
