import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Crown, CheckCircle, MapPin, Wheat, Calendar, FileText, Download, Loader2, Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

interface TanahRecord {
  id: string;
  nama_lot: string;
  keluasan: number;
}

interface Certificate {
  id: string;
  lotName: string;
  tanaman: string;
  negeri: string;
  tarikhTuai: string;
  keluasan: number;
  code: string;
}

const generateCertCode = (lotName: string) => {
  const clean = lotName.replace(/[^a-zA-Z0-9]/g, "").substring(0, 10).toUpperCase();
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `AGS-${clean}-${date.getFullYear()}-${month}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
};

const Traceability = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tanahList, setTanahList] = useState<TanahRecord[]>([]);
  const [profile, setProfile] = useState<{ nama: string; negeri: string; jenis_tanaman: string } | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTanah, setSelectedTanah] = useState("");
  const [tanaman, setTanaman] = useState("");
  const [tarikhTuai, setTarikhTuai] = useState(new Date().toISOString().split("T")[0]);
  const [viewCert, setViewCert] = useState<Certificate | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [tanahRes, profileRes] = await Promise.all([
        supabase.from("tanah").select("id, nama_lot, keluasan").eq("user_id", user.id),
        supabase.from("profiles").select("nama, negeri, jenis_tanaman").eq("user_id", user.id).maybeSingle(),
      ]);
      setTanahList(tanahRes.data || []);
      setProfile(profileRes.data);
      setTanaman(profileRes.data?.jenis_tanaman || "padi");

      // Load saved certificates from localStorage
      const saved = localStorage.getItem(`certs_${user.id}`);
      if (saved) {
        try { setCertificates(JSON.parse(saved)); } catch {}
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const saveCerts = (certs: Certificate[]) => {
    setCertificates(certs);
    if (user) localStorage.setItem(`certs_${user.id}`, JSON.stringify(certs));
  };

  const handleGenerate = () => {
    const lot = tanahList.find(t => t.id === selectedTanah);
    if (!lot) { toast.error("Sila pilih lot tanah"); return; }
    if (!tanaman.trim()) { toast.error("Sila masukkan jenis tanaman"); return; }

    const cert: Certificate = {
      id: crypto.randomUUID(),
      lotName: lot.nama_lot,
      tanaman,
      negeri: profile?.negeri || "",
      tarikhTuai,
      keluasan: lot.keluasan,
      code: generateCertCode(lot.nama_lot),
    };

    const updated = [cert, ...certificates];
    saveCerts(updated);
    setViewCert(cert);
    setDialogOpen(false);
    toast.success("Sijil Traceability berjaya dijana!");
  };

  const handleDownloadQR = (cert: Certificate) => {
    const svg = document.getElementById(`qr-${cert.id}`);
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      ctx?.drawImage(img, 0, 0, 512, 512);
      const a = document.createElement("a");
      a.download = `sijil-${cert.code}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  if (loading) {
    return (
      <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
        <PageHeader title="Sijil Traceability" subtitle="QR Code untuk hasil jualan" />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Sijil Traceability" subtitle="QR Code untuk hasil jualan" />

      {/* Generate Button */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogTrigger asChild>
          <Button className="w-full h-12 rounded-2xl font-bold mb-5 gap-2">
            <Plus className="w-5 h-5" />
            Jana Sijil Baru
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-sm mx-auto">
          <DialogHeader>
            <DialogTitle>Jana Sijil Traceability</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-semibold">Pilih Lot Tanah</Label>
              <Select value={selectedTanah} onValueChange={setSelectedTanah}>
                <SelectTrigger className="rounded-xl mt-1">
                  <SelectValue placeholder="Pilih lot..." />
                </SelectTrigger>
                <SelectContent>
                  {tanahList.length === 0 && (
                    <SelectItem value="none" disabled>Tiada lot — rekod tanah dahulu</SelectItem>
                  )}
                  {tanahList.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.nama_lot} ({t.keluasan.toFixed(2)} ha)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold">Jenis Tanaman / Grade</Label>
              <Input
                value={tanaman}
                onChange={e => setTanaman(e.target.value)}
                placeholder="cth: Padi MR269 (Grade A)"
                className="rounded-xl mt-1"
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Tarikh Tuai</Label>
              <Input
                type="date"
                value={tarikhTuai}
                onChange={e => setTarikhTuai(e.target.value)}
                className="rounded-xl mt-1"
              />
            </div>
            <Button onClick={handleGenerate} className="w-full rounded-xl font-bold">
              Jana Sijil & QR
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Certificate */}
      {viewCert && (
        <CertificateCard
          cert={viewCert}
          petani={profile?.nama || user?.email || ""}
          onClose={() => setViewCert(null)}
          onDownload={() => handleDownloadQR(viewCert)}
        />
      )}

      {/* Certificate List */}
      {certificates.length > 0 && !viewCert && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-foreground">Sijil Terdahulu</h3>
          {certificates.map(cert => (
            <Card
              key={cert.id}
              className="p-4 cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => setViewCert(cert)}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <CheckCircle className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">{cert.lotName}</p>
                  <p className="text-[10px] text-muted-foreground">{cert.tanaman} • {new Date(cert.tarikhTuai).toLocaleDateString("ms-MY")}</p>
                  <p className="text-[10px] font-mono text-muted-foreground">{cert.code}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {certificates.length === 0 && !viewCert && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-3xl bg-accent flex items-center justify-center mb-4">
            <Crown className="w-8 h-8 text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Tiada sijil lagi. Jana sijil pertama anda!</p>
        </div>
      )}
    </div>
  );
};

const CertificateCard = ({ cert, petani, onClose, onDownload }: {
  cert: Certificate;
  petani: string;
  onClose: () => void;
  onDownload: () => void;
}) => {
  const qrValue = JSON.stringify({
    code: cert.code,
    lot: cert.lotName,
    tanaman: cert.tanaman,
    negeri: cert.negeri,
    tarikh: cert.tarikhTuai,
    petani,
  });

  return (
    <div className="space-y-4 mb-6">
      <Card className="border-2 border-primary/30 p-6 text-center">
        {/* Verified badge */}
        <div className="inline-flex items-center gap-1.5 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold mb-4">
          <CheckCircle className="w-3.5 h-3.5" />
          Sijil Traceability Verified
        </div>

        {/* QR Code */}
        <div className="mx-auto w-48 h-48 bg-white rounded-xl p-3 mb-4 flex items-center justify-center">
          <QRCodeSVG
            id={`qr-${cert.id}`}
            value={qrValue}
            size={168}
            level="H"
            includeMargin={false}
          />
        </div>

        <p className="text-[10px] text-muted-foreground mb-4 font-mono">{cert.code}</p>

        {/* Details */}
        <div className="text-left space-y-3 bg-accent rounded-xl p-4">
          <div className="flex items-center gap-3">
            <FileText className="w-4 h-4 text-primary shrink-0" />
            <div>
              <p className="text-[10px] text-muted-foreground">Lot No</p>
              <p className="text-sm font-bold text-foreground">{cert.lotName}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Wheat className="w-4 h-4 text-primary shrink-0" />
            <div>
              <p className="text-[10px] text-muted-foreground">Tanaman</p>
              <p className="text-sm font-bold text-foreground">{cert.tanaman}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="w-4 h-4 text-primary shrink-0" />
            <div>
              <p className="text-[10px] text-muted-foreground">Lokasi</p>
              <p className="text-sm font-bold text-foreground">{cert.negeri || "Tidak ditetapkan"}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar className="w-4 h-4 text-primary shrink-0" />
            <div>
              <p className="text-[10px] text-muted-foreground">Tarikh Tuai</p>
              <p className="text-sm font-bold text-foreground">{new Date(cert.tarikhTuai).toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" })}</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex gap-2">
        <Button variant="outline" onClick={onClose} className="flex-1 rounded-xl">
          Kembali
        </Button>
        <Button onClick={onDownload} className="flex-1 rounded-xl gap-2">
          <Download className="w-4 h-4" />
          Muat Turun QR
        </Button>
      </div>

      {/* Verification stamp */}
      <Card className="bg-primary/5 border-primary/20 p-4 flex items-center gap-3">
        <CheckCircle className="w-8 h-8 text-primary shrink-0" />
        <div>
          <p className="text-xs font-bold text-foreground">Sijil Traceability Agrotani</p>
          <p className="text-[10px] text-muted-foreground">Imbas QR ini untuk mengesahkan keaslian hasil pertanian.</p>
        </div>
      </Card>
    </div>
  );
};

export default Traceability;
