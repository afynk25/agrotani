import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useNavigate } from "react-router-dom";
import { FileDown, ShieldCheck, AlertTriangle } from "lucide-react";
import jsPDF from "jspdf";

const TC_POINTS = [
  {
    title: "Komisyen Platform 20%",
    content: "Bagi setiap transaksi perkhidmatan yang berjaya (Repair, Drone, Pembelian Benih, dll.), sistem akan secara automatik memotong 20% sebagai \"Caj Platform AgroSpace\". Contoh: Jumlah Dibayar (RM100) → Wallet Vendor (RM80) → Wallet Komisyen AgroSpace (RM20).",
    highlight: true,
  },
  {
    title: "Caj Pengeluaran RM1",
    content: "Setiap permintaan \"Pindahan ke Akaun Bank\" oleh vendor akan dikenakan caj tetap RM1.00 bagi setiap transaksi pengeluaran. Caj ini tidak boleh dikecualikan dan dikenakan secara automatik.",
    highlight: true,
  },
  {
    title: "Tanggungjawab Vendor",
    content: "Vendor bertanggungjawab untuk menyediakan perkhidmatan yang berkualiti dan menepati waktu yang dijanjikan. Sebarang aduan dari petani akan disiasat dan tindakan sewajarnya akan diambil termasuk penggantungan akaun.",
    highlight: false,
  },
  {
    title: "Pembatalan & Refund",
    content: "Vendor boleh membatalkan tempahan sebelum tarikh kerja dengan notis 24 jam. Pembatalan selepas tempoh ini boleh mengakibatkan penalti. Refund akan diproses dalam masa 3-5 hari bekerja ke wallet pelanggan.",
    highlight: false,
  },
  {
    title: "Pematuhan & Etika",
    content: "Vendor wajib mematuhi semua undang-undang pertanian Malaysia termasuk MyGAP dan MSPO (jika berkenaan). AgroSpace berhak menggantung atau menamatkan akaun vendor yang melanggar terma ini tanpa notis.",
    highlight: false,
  },
];

const VendorAgreement = () => {
  const [agreed, setAgreed] = useState(false);
  const navigate = useNavigate();

  const downloadPDF = () => {
    const doc = new jsPDF();
    const margin = 20;
    let y = 30;

    // Watermark
    doc.setFontSize(50);
    doc.setTextColor(230, 230, 230);
    doc.text("agrotani.my", 105, 150, { align: "center", angle: 45 });

    // Header
    doc.setTextColor(34, 85, 34);
    doc.setFontSize(18);
    doc.text("Terma & Syarat Vendor AgroSpace", margin, y);
    y += 10;
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Dijana pada: ${new Date().toLocaleDateString("ms-MY")}`, margin, y);
    y += 5;
    doc.text("agrotani.my — Platform Pertanian Pintar Malaysia", margin, y);
    y += 15;

    doc.setDrawColor(34, 85, 34);
    doc.line(margin, y, 190, y);
    y += 10;

    TC_POINTS.forEach((point, i) => {
      if (y > 260) { doc.addPage(); y = 30; }
      doc.setFontSize(12);
      doc.setTextColor(0, 0, 0);
      doc.text(`${i + 1}. ${point.title}`, margin, y);
      y += 7;
      doc.setFontSize(10);
      doc.setTextColor(60, 60, 60);
      const lines = doc.splitTextToSize(point.content, 170 - margin);
      doc.text(lines, margin, y);
      y += lines.length * 5 + 8;
    });

    y += 10;
    if (y > 240) { doc.addPage(); y = 30; }
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text("Dengan mendaftar sebagai vendor, anda bersetuju dengan semua terma di atas.", margin, y);
    y += 10;
    doc.text("Tandatangan Digital: ____________________________", margin, y);
    y += 7;
    doc.text(`Tarikh: ${new Date().toLocaleDateString("ms-MY")}`, margin, y);

    doc.save("Terma_Syarat_Vendor_AgroSpace.pdf");
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Perjanjian Vendor" subtitle="Terma & Syarat AgroSpace" />

      <div className="bg-card rounded-2xl border border-border p-5 mb-5">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">Terma & Syarat Vendor</h2>
        </div>

        <div className="space-y-4">
          {TC_POINTS.map((point, i) => (
            <div key={i} className={`rounded-xl p-4 ${point.highlight ? "bg-farm-yellow/10 border-2 border-farm-yellow/30" : "bg-accent"}`}>
              <div className="flex items-start gap-2">
                {point.highlight && <AlertTriangle className="w-4 h-4 text-farm-yellow shrink-0 mt-0.5" />}
                <div>
                  <p className={`text-sm font-bold mb-1 ${point.highlight ? "text-secondary-foreground" : "text-foreground"}`}>
                    {i + 1}. {point.title}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{point.content}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Download T&C PDF */}
      <Button variant="outline" onClick={downloadPDF} className="w-full h-12 rounded-2xl mb-5 gap-2 font-bold">
        <FileDown className="w-4 h-4" /> Muat Turun T&C (PDF)
      </Button>

      {/* Agreement Checkbox */}
      <div className="bg-card rounded-2xl border border-border p-5 mb-5">
        <div className="flex items-start gap-3">
          <Checkbox
            id="agree"
            checked={agreed}
            onCheckedChange={(checked) => setAgreed(checked === true)}
            className="mt-1"
          />
          <label htmlFor="agree" className="text-sm text-foreground leading-relaxed cursor-pointer">
            <strong>Saya bersetuju</strong> dengan Terma & Syarat Vendor AgroSpace termasuk <strong className="text-farm-yellow">Komisyen 20%</strong> dan <strong className="text-destructive">Caj Transaksi RM1</strong> bagi setiap pengeluaran.
          </label>
        </div>
      </div>

      {/* Register Button */}
      <Button
        onClick={() => navigate("/daftar-agent")}
        disabled={!agreed}
        className="w-full h-14 rounded-2xl font-bold gap-2"
      >
        <ShieldCheck className="w-5 h-5" /> Daftar Sebagai Vendor
      </Button>

      {!agreed && (
        <p className="text-xs text-muted-foreground text-center mt-3">
          Sila tandakan persetujuan di atas untuk meneruskan pendaftaran.
        </p>
      )}
    </div>
  );
};

export default VendorAgreement;
