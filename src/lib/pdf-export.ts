import jsPDF from "jspdf";
import { calculateLocalRelong, analyzeCropNeeds, estimateMachineryCost, calculateZakat, type StateUnitConfig } from "./gps-units";

interface LotExportData {
  namaLot: string;
  hektar: number;
  ekar: number;
  relong: number;
  relongLabel: string;
  perimeter: number;
  stateConfig: StateUnitConfig | null;
  selectedCrop: string;
  isRainFed: boolean;
  koordinat: [number, number][] | null;
  tarikh?: string;
}

export function exportLotPDF(data: LotExportData) {
  const doc = new jsPDF("p", "mm", "a4");
  const W = 210;
  const H = 297;
  const margin = 20;
  const contentW = W - margin * 2;
  let y = margin;

  // Colors
  const green = [34, 120, 60] as const;
  const gold = [180, 140, 40] as const;
  const darkGray = [40, 40, 40] as const;
  const lightGray = [120, 120, 120] as const;
  const bgGreen = [240, 248, 240] as const;

  // --- WATERMARK ---
  doc.setTextColor(220, 235, 220);
  doc.setFontSize(50);
  doc.setFont("helvetica", "bold");
  const watermarkText = "agrotani.my";
  // Diagonal watermark
  for (let wy = 60; wy < H; wy += 100) {
    for (let wx = -20; wx < W; wx += 140) {
      doc.text(watermarkText, wx, wy, { angle: 35 });
    }
  }

  // --- HEADER ---
  doc.setFillColor(...green);
  doc.roundedRect(margin, y, contentW, 28, 3, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("LAPORAN TANAH", W / 2, y + 12, { align: "center" });
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("agrotani.my — Sistem Pertanian Pintar Malaysia", W / 2, y + 21, { align: "center" });
  y += 36;

  // Date
  const tarikh = data.tarikh || new Date().toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric" });
  doc.setTextColor(...lightGray);
  doc.setFontSize(9);
  doc.text(`Tarikh: ${tarikh}`, margin, y);
  y += 8;

  // --- LOT NAME ---
  doc.setFillColor(...bgGreen);
  doc.roundedRect(margin, y, contentW, 16, 2, 2, "F");
  doc.setDrawColor(...green);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, y, contentW, 16, 2, 2, "S");
  doc.setTextColor(...green);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(data.namaLot || "Lot Tanpa Nama", W / 2, y + 10.5, { align: "center" });
  y += 24;

  // --- SECTION: Keluasan ---
  y = drawSectionTitle(doc, "KELUASAN TANAH", margin, y, contentW, green);

  const areaRows = [
    ["Hektar", data.hektar.toFixed(4) + " ha"],
    ["Ekar (Acres)", data.ekar.toFixed(4) + " ac"],
    [data.relongLabel, data.relong.toFixed(4)],
    ["Perimeter", data.perimeter >= 1000 ? `${(data.perimeter / 1000).toFixed(2)} km` : `${Math.round(data.perimeter)} m`],
  ];
  if (data.stateConfig) {
    areaRows.push(["Negeri Dikesan", data.stateConfig.state]);
  }
  y = drawTable(doc, areaRows, margin, y, contentW, green, darkGray, lightGray);
  y += 6;

  // --- SECTION: Analisa Keperluan ---
  const cropAnalysis = analyzeCropNeeds(data.hektar, data.selectedCrop);
  const machineryCost = estimateMachineryCost(data.hektar);
  const zakatAmount = calculateZakat(cropAnalysis.estimatedYield, data.selectedCrop === "padi" ? 1200 : 800, data.isRainFed);

  const cropLabel = data.selectedCrop === "padi" ? "Padi" : data.selectedCrop === "sawit" ? "Sawit" : data.selectedCrop === "cili" ? "Cili" : data.selectedCrop === "jagung" ? "Jagung" : "Sayur-sayuran";

  y = drawSectionTitle(doc, `ANALISA KEPERLUAN (${cropLabel})`, margin, y, contentW, green);

  const needRows = [
    ["Estimasi Benih", cropAnalysis.seedlings.toLocaleString() + " anak benih"],
    ["Estimasi Baja (50kg)", cropAnalysis.fertilizerBags + " beg"],
    ["Anggaran Hasil", cropAnalysis.estimatedYield + " tan"],
    ["Anggaran Pendapatan", "RM " + cropAnalysis.estimatedRevenue.toLocaleString()],
  ];
  y = drawTable(doc, needRows, margin, y, contentW, green, darkGray, lightGray);
  y += 6;

  // --- SECTION: Kos & Zakat ---
  y = drawSectionTitle(doc, "KOS OPERASI & ZAKAT", margin, y, contentW, green);

  const costRows = [
    ["Kos Bajak", "RM " + machineryCost.bajak.toLocaleString()],
    ["Kos Tuai", "RM " + machineryCost.tuai.toLocaleString()],
    ["Jumlah Jentera", "RM " + machineryCost.total.toLocaleString()],
    ["Zakat Pertanian (" + (data.isRainFed ? "10% Hujan" : "5% Saliran") + ")", "RM " + zakatAmount.toLocaleString()],
  ];
  y = drawTable(doc, costRows, margin, y, contentW, green, darkGray, lightGray);
  y += 6;

  // --- KOORDINAT ---
  if (data.koordinat && data.koordinat.length > 0) {
    if (y > 230) { doc.addPage(); y = margin; addWatermark(doc, W, H); }
    y = drawSectionTitle(doc, `KOORDINAT (${data.koordinat.length} titik)`, margin, y, contentW, green);

    doc.setFontSize(7);
    doc.setTextColor(...lightGray);
    const coordsPerRow = 3;
    const colW = contentW / coordsPerRow;
    for (let i = 0; i < Math.min(data.koordinat.length, 30); i++) {
      const col = i % coordsPerRow;
      const row = Math.floor(i / coordsPerRow);
      const cx = margin + col * colW;
      const cy = y + row * 5;
      doc.text(`${i + 1}. ${data.koordinat[i][0].toFixed(6)}, ${data.koordinat[i][1].toFixed(6)}`, cx, cy);
    }
    y += Math.ceil(Math.min(data.koordinat.length, 30) / coordsPerRow) * 5 + 4;
    if (data.koordinat.length > 30) {
      doc.text(`... dan ${data.koordinat.length - 30} titik lagi`, margin, y);
      y += 6;
    }
  }

  // --- FOOTER ---
  const footerY = H - 15;
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 4, W - margin, footerY - 4);
  doc.setTextColor(...lightGray);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Dijana oleh agrotani.my — Sistem Pertanian Pintar Malaysia", W / 2, footerY, { align: "center" });
  doc.text("Dokumen ini adalah anggaran sahaja. Sila rujuk pihak berkuasa untuk ukuran rasmi.", W / 2, footerY + 5, { align: "center" });

  // Save
  const fileName = `Lot_${(data.namaLot || "tanah").replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
}

function addWatermark(doc: jsPDF, W: number, H: number) {
  doc.setTextColor(220, 235, 220);
  doc.setFontSize(50);
  doc.setFont("helvetica", "bold");
  for (let wy = 60; wy < H; wy += 100) {
    for (let wx = -20; wx < W; wx += 140) {
      doc.text("agrotani.my", wx, wy, { angle: 35 });
    }
  }
}

function drawSectionTitle(doc: jsPDF, title: string, x: number, y: number, w: number, color: readonly [number, number, number]): number {
  doc.setFillColor(...color);
  doc.roundedRect(x, y, w, 8, 1.5, 1.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(title, x + 4, y + 5.5);
  return y + 12;
}

function drawTable(doc: jsPDF, rows: string[][], x: number, y: number, w: number, _green: readonly [number, number, number], dark: readonly [number, number, number], light: readonly [number, number, number]): number {
  const rowH = 8;
  const colSplit = w * 0.55;
  rows.forEach((row, i) => {
    if (i % 2 === 0) {
      doc.setFillColor(248, 250, 248);
      doc.rect(x, y, w, rowH, "F");
    }
    doc.setTextColor(...light);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(row[0], x + 4, y + 5.5);
    doc.setTextColor(...dark);
    doc.setFont("helvetica", "bold");
    doc.text(row[1], x + colSplit, y + 5.5);
    y += rowH;
  });
  return y;
}
