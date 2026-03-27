import PageHeader from "@/components/PageHeader";
import { ScanLine, Lock, Camera } from "lucide-react";

const ScanTanaman = () => {
  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Scan Penyakit" subtitle="Kesan penyakit tanaman via gambar" />

      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-20 h-20 rounded-3xl gradient-gold flex items-center justify-center mb-5">
          <Camera className="w-10 h-10 text-foreground" />
        </div>
        <h2 className="text-lg font-extrabold text-foreground mb-2">Scan Tanaman AI</h2>
        <p className="text-sm text-muted-foreground mb-6 max-w-xs">
          Ambil gambar daun padi anda. AI akan kenalpasti penyakit dan beri cadangan rawatan.
        </p>

        <div className="bg-muted rounded-2xl p-5 flex items-center gap-3 w-full max-w-xs">
          <Lock className="w-5 h-5 text-muted-foreground shrink-0" />
          <div className="text-left">
            <p className="text-sm font-bold text-foreground">Ciri Premium</p>
            <p className="text-xs text-muted-foreground">
              Aktifkan backend untuk guna Scan AI
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScanTanaman;
