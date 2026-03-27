import { MapPin, Calculator, Bot, ScanLine, Wallet, Wheat } from "lucide-react";
import QuickAction from "@/components/QuickAction";
import StatCard from "@/components/StatCard";
import farmHero from "@/assets/farm-hero.jpg";

const Index = () => {
  return (
    <div className="min-h-screen pb-20">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-b-3xl">
        <img src={farmHero} alt="Sawah padi" className="absolute inset-0 w-full h-full object-cover" width={800} height={512} />
        <div className="relative gradient-hero/90 backdrop-blur-sm px-5 pt-12 pb-8" style={{ background: 'linear-gradient(135deg, hsla(142,55%,35%,0.88), hsla(142,45%,45%,0.85))' }}>
          <div className="max-w-lg mx-auto">
            <p className="text-primary-foreground/70 text-sm font-medium">Selamat Datang 👋</p>
            <h1 className="text-2xl font-extrabold text-primary-foreground mt-1">
              Smart Farm AI
            </h1>
            <p className="text-primary-foreground/80 text-sm mt-1">
              Pembantu pintar petani padi Malaysia
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 -mt-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <StatCard icon={MapPin} label="Keluasan" value="0" unit="hektar" />
          <StatCard icon={Wheat} label="Anggaran Hasil" value="0" unit="kg" />
          <StatCard icon={Wallet} label="Pendapatan" value="RM 0" />
          <StatCard icon={Calculator} label="Kos" value="RM 0" />
        </div>

        {/* Quick Actions */}
        <h2 className="text-lg font-bold text-foreground mb-3">Menu Cepat</h2>
        <div className="flex flex-col gap-3 mb-6">
          <QuickAction
            icon={MapPin}
            label="Kira Luas Tanah"
            description="Ukur keluasan sawah anda"
            path="/kira-luas"
            variant="green"
          />
          <QuickAction
            icon={Calculator}
            label="Kira Hasil Padi"
            description="Anggar hasil & pendapatan"
            path="/kira-hasil"
            variant="yellow"
          />
          <QuickAction
            icon={Wallet}
            label="Kira Kos & Baja"
            description="Kira perbelanjaan pertanian"
            path="/kira-kos"
            variant="accent"
          />
          <QuickAction
            icon={Wheat}
            label="Kira Zakat"
            description="Kira zakat pertanian anda"
            path="/kira-zakat"
            variant="accent"
          />
          <QuickAction
            icon={Bot}
            label="AI Advisor"
            description="Tanya pakar AI pertanian"
            path="/ai-advisor"
            variant="green"
          />
          <QuickAction
            icon={ScanLine}
            label="Scan Penyakit"
            description="Kesan penyakit melalui gambar"
            path="/scan"
            variant="yellow"
          />
        </div>
      </div>
    </div>
  );
};

export default Index;
