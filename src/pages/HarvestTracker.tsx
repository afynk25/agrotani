import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Truck, Scale, Factory, CheckCircle, AlertTriangle, MapPin, Clock, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface HarvestTicket {
  id: string;
  tarikhMuat: string;
  noLori: string;
  pemandu: string;
  jenisTanaman: string;
  beratAnggaran: number;
  beratKilang: number | null;
  namaKilang: string;
  status: "dalam_perjalanan" | "sampai_kilang" | "disahkan" | "selesai";
  loriProgress: number; // 0-100 simulation
  bayaran: number | null;
}

const SAMPLE_TICKETS: HarvestTicket[] = [
  {
    id: "ET-20260409-001",
    tarikhMuat: "2026-04-09 08:30",
    noLori: "WPG 3345",
    pemandu: "Abang Man",
    jenisTanaman: "Padi",
    beratAnggaran: 3200,
    beratKilang: 3050,
    namaKilang: "Kilang BERNAS Kerian",
    status: "disahkan",
    loriProgress: 100,
    bayaran: 4422.50,
  },
  {
    id: "ET-20260409-002",
    tarikhMuat: "2026-04-09 14:00",
    noLori: "KDH 8891",
    pemandu: "Pak Su",
    jenisTanaman: "Padi",
    beratAnggaran: 2800,
    beratKilang: null,
    namaKilang: "Kilang BERNAS Alor Setar",
    status: "dalam_perjalanan",
    loriProgress: 65,
    bayaran: null,
  },
];

const statusLabel: Record<string, { label: string; color: string }> = {
  dalam_perjalanan: { label: "🚛 Dalam Perjalanan", color: "bg-blue-100 text-blue-800" },
  sampai_kilang: { label: "🏭 Sampai Kilang", color: "bg-yellow-100 text-yellow-800" },
  disahkan: { label: "✅ Berat Disahkan", color: "bg-green-100 text-green-800" },
  selesai: { label: "💰 Selesai", color: "bg-primary/10 text-primary" },
};

const HarvestTracker = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tickets, setTickets] = useState<HarvestTicket[]>(SAMPLE_TICKETS);
  const [showForm, setShowForm] = useState(false);

  // New ticket form
  const [noLori, setNoLori] = useState("");
  const [pemandu, setPemandu] = useState("");
  const [berat, setBerat] = useState("");
  const [tanaman, setTanaman] = useState("padi");
  const [kilang, setKilang] = useState("");

  // Mill verification
  const [verifyId, setVerifyId] = useState<string | null>(null);
  const [beratKilang, setBeratKilang] = useState("");

  const handleCreateTicket = () => {
    if (!noLori || !pemandu || !berat || !kilang) {
      toast.error("Sila isi semua maklumat");
      return;
    }
    const newTicket: HarvestTicket = {
      id: `ET-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${String(tickets.length + 1).padStart(3, "0")}`,
      tarikhMuat: new Date().toLocaleString("ms-MY"),
      noLori,
      pemandu,
      jenisTanaman: tanaman === "padi" ? "Padi" : tanaman === "sawit" ? "Sawit" : "Lain-lain",
      beratAnggaran: parseFloat(berat),
      beratKilang: null,
      namaKilang: kilang,
      status: "dalam_perjalanan",
      loriProgress: 0,
      bayaran: null,
    };
    setTickets([newTicket, ...tickets]);
    setShowForm(false);
    setNoLori(""); setPemandu(""); setBerat(""); setKilang("");
    toast.success("E-Tiket berjaya dicipta! 🎫");

    // Simulate truck movement
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15 + 5;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setTickets(prev => prev.map(t =>
          t.id === newTicket.id ? { ...t, loriProgress: 100, status: "sampai_kilang" } : t
        ));
        toast.info(`Lori ${noLori} telah sampai di kilang! 🏭`);
      }
      setTickets(prev => prev.map(t =>
        t.id === newTicket.id ? { ...t, loriProgress: Math.min(progress, 100) } : t
      ));
    }, 3000);
  };

  const handleVerify = (ticketId: string) => {
    if (!beratKilang) {
      toast.error("Masukkan berat kilang");
      return;
    }
    const millWeight = parseFloat(beratKilang);
    setTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      const diff = Math.abs(t.beratAnggaran - millWeight) / t.beratAnggaran * 100;
      const pricePerKg = t.jenisTanaman === "Padi" ? 1.45 : 0.85;
      const bayaran = Math.round(millWeight * pricePerKg * 100) / 100;

      if (diff > 15) {
        toast.warning(`⚠️ Amaran: Beza berat ${diff.toFixed(1)}% (melebihi 15%). Sila semak semula!`);
      } else {
        toast.success(`✅ Berat disahkan. Beza ${diff.toFixed(1)}% — dalam had normal.`);
      }

      return {
        ...t,
        beratKilang: millWeight,
        status: "disahkan" as const,
        bayaran,
      };
    }));
    setVerifyId(null);
    setBeratKilang("");
  };

  const handlePay = (ticketId: string) => {
    setTickets(prev => prev.map(t =>
      t.id === ticketId ? { ...t, status: "selesai" as const } : t
    ));
    toast.success("💰 Bayaran telah dikreditkan ke Wallet AgroSpace (tolak RM1 caj)");
  };

  return (
    <div className="min-h-screen pb-24 bg-background">
      <div className="gradient-hero px-5 pt-10 pb-6 rounded-b-3xl">
        <div className="max-w-lg mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-primary-foreground/80 mb-3">
            <ArrowLeft className="w-5 h-5" /> Kembali
          </button>
          <h1 className="text-2xl font-extrabold text-primary-foreground flex items-center gap-2">
            <Scale className="w-7 h-7" /> Harvest Tracker
          </h1>
          <p className="text-primary-foreground/70 text-sm mt-1">E-Tiket Timbang Digital & Pengesahan Kilang</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-5 -mt-4">
        <Button onClick={() => setShowForm(!showForm)} className="w-full mb-4" size="lg">
          <FileText className="w-5 h-5 mr-2" />
          {showForm ? "Tutup Borang" : "Buat E-Tiket Baru"}
        </Button>

        {showForm && (
          <Card className="mb-4 border-primary/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">📋 Slip Timbangan Digital</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-xs">No. Lori</Label>
                <Input placeholder="WPG 3345" value={noLori} onChange={e => setNoLori(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Nama Pemandu</Label>
                <Input placeholder="Abang Man" value={pemandu} onChange={e => setPemandu(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Jenis Tanaman</Label>
                <Select value={tanaman} onValueChange={setTanaman}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="padi">Padi 🌾</SelectItem>
                    <SelectItem value="sawit">Sawit 🌴</SelectItem>
                    <SelectItem value="lain">Lain-lain</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Anggaran Berat (kg)</Label>
                <Input type="number" placeholder="3200" value={berat} onChange={e => setBerat(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs">Kilang / Pusat Penerimaan</Label>
                <Input placeholder="Kilang BERNAS Kerian" value={kilang} onChange={e => setKilang(e.target.value)} />
              </div>
              <Button onClick={handleCreateTicket} className="w-full">
                🎫 Jana E-Tiket & Mula Penjejakan
              </Button>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="semua" className="mb-4">
          <TabsList className="w-full">
            <TabsTrigger value="semua" className="flex-1 text-xs">Semua</TabsTrigger>
            <TabsTrigger value="aktif" className="flex-1 text-xs">Aktif</TabsTrigger>
            <TabsTrigger value="selesai" className="flex-1 text-xs">Selesai</TabsTrigger>
          </TabsList>

          <TabsContent value="semua" className="space-y-3 mt-3">
            {tickets.map(t => <TicketCard key={t.id} ticket={t} onVerify={() => setVerifyId(t.id)} onPay={() => handlePay(t.id)} verifyId={verifyId} beratKilang={beratKilang} setBeratKilang={setBeratKilang} handleVerify={handleVerify} />)}
          </TabsContent>
          <TabsContent value="aktif" className="space-y-3 mt-3">
            {tickets.filter(t => t.status !== "selesai").map(t => <TicketCard key={t.id} ticket={t} onVerify={() => setVerifyId(t.id)} onPay={() => handlePay(t.id)} verifyId={verifyId} beratKilang={beratKilang} setBeratKilang={setBeratKilang} handleVerify={handleVerify} />)}
          </TabsContent>
          <TabsContent value="selesai" className="space-y-3 mt-3">
            {tickets.filter(t => t.status === "selesai").map(t => <TicketCard key={t.id} ticket={t} onVerify={() => setVerifyId(t.id)} onPay={() => handlePay(t.id)} verifyId={verifyId} beratKilang={beratKilang} setBeratKilang={setBeratKilang} handleVerify={handleVerify} />)}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

interface TicketCardProps {
  ticket: HarvestTicket;
  onVerify: () => void;
  onPay: () => void;
  verifyId: string | null;
  beratKilang: string;
  setBeratKilang: (v: string) => void;
  handleVerify: (id: string) => void;
}

const TicketCard = ({ ticket: t, onVerify, onPay, verifyId, beratKilang, setBeratKilang, handleVerify }: TicketCardProps) => {
  const weightDiff = t.beratKilang ? Math.abs(t.beratAnggaran - t.beratKilang) / t.beratAnggaran * 100 : null;
  const s = statusLabel[t.status];

  return (
    <Card className="border-border">
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono font-bold text-primary">{t.id}</span>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5 text-muted-foreground" />
            <span>{t.noLori} — {t.pemandu}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            <span>{t.tarikhMuat}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Anggaran: {t.beratAnggaran.toLocaleString()} kg</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Factory className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="truncate">{t.namaKilang}</span>
          </div>
        </div>

        {/* Truck progress bar (simulation) */}
        {t.status === "dalam_perjalanan" && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>🌾 Sawah</span>
              <span>🏭 Kilang</span>
            </div>
            <div className="h-3 bg-muted rounded-full overflow-hidden relative">
              <div
                className="h-full bg-primary rounded-full transition-all duration-1000 flex items-center justify-end pr-1"
                style={{ width: `${t.loriProgress}%` }}
              >
                <span className="text-[8px]">🚛</span>
              </div>
            </div>
            <p className="text-[10px] text-center text-muted-foreground">{Math.round(t.loriProgress)}% perjalanan</p>
          </div>
        )}

        {/* Mill verified weight */}
        {t.beratKilang && (
          <div className="bg-accent/50 rounded-xl p-3 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Berat Kilang:</span>
              <span className="font-bold text-primary">{t.beratKilang.toLocaleString()} kg</span>
            </div>
            {weightDiff !== null && (
              <div className="flex items-center gap-1 text-[10px]">
                {weightDiff > 15 ? (
                  <><AlertTriangle className="w-3 h-3 text-destructive" /><span className="text-destructive font-bold">Beza {weightDiff.toFixed(1)}% — Melebihi had!</span></>
                ) : (
                  <><CheckCircle className="w-3 h-3 text-green-600" /><span className="text-green-600 font-bold">Beza {weightDiff.toFixed(1)}% — Normal ✓</span></>
                )}
              </div>
            )}
            {t.bayaran && (
              <div className="flex items-center justify-between text-xs mt-1 pt-1 border-t border-border">
                <span>Bayaran (tolak RM1 caj):</span>
                <span className="font-extrabold text-primary">RM {(t.bayaran - 1).toLocaleString("ms-MY", { minimumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>
        )}

        {/* Verify form */}
        {verifyId === t.id && t.status === "sampai_kilang" && (
          <div className="bg-accent/30 rounded-xl p-3 space-y-2">
            <Label className="text-xs font-bold">Masukkan Berat Kilang (kg)</Label>
            <Input type="number" placeholder="3050" value={beratKilang} onChange={e => setBeratKilang(e.target.value)} />
            <Button onClick={() => handleVerify(t.id)} size="sm" className="w-full">
              ✅ Sahkan Berat
            </Button>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2">
          {t.status === "sampai_kilang" && verifyId !== t.id && (
            <Button onClick={onVerify} size="sm" variant="outline" className="flex-1 text-xs">
              <Factory className="w-3.5 h-3.5 mr-1" /> Sahkan Berat Kilang
            </Button>
          )}
          {t.status === "disahkan" && (
            <Button onClick={onPay} size="sm" className="flex-1 text-xs">
              💰 Bayar ke Wallet
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default HarvestTracker;
