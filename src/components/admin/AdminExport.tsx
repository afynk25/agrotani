import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { FileDown, FileSpreadsheet } from "lucide-react";

const NEGERI_LIST = [
  "Semua", "Kedah", "Perlis", "Perak", "Selangor", "Kelantan",
  "Terengganu", "Pahang", "Johor", "Melaka", "Negeri Sembilan",
  "Pulau Pinang", "Sabah", "Sarawak",
];

export const AdminExport = () => {
  const [negeri, setNegeri] = useState("Semua");
  const [exporting, setExporting] = useState(false);

  const exportCSV = async () => {
    setExporting(true);
    try {
      // Fetch activities
      const { data: aktiviti } = await supabase
        .from("aktiviti")
        .select("*")
        .order("tarikh", { ascending: false })
        .limit(1000);

      // Fetch profiles for names
      const { data: profiles } = await supabase.from("profiles").select("user_id, nama, negeri");
      const pMap: Record<string, { nama: string; negeri: string }> = {};
      profiles?.forEach((p) => { pMap[p.user_id] = { nama: p.nama, negeri: p.negeri }; });

      let rows = (aktiviti || []).map((a) => ({
        tarikh: a.tarikh,
        petani: pMap[a.user_id]?.nama || "—",
        negeri: pMap[a.user_id]?.negeri || "—",
        jenis: a.jenis,
        kos: a.kos,
        nota: a.nota || "",
      }));

      if (negeri !== "Semua") {
        rows = rows.filter((r) => r.negeri.toLowerCase() === negeri.toLowerCase());
      }

      // Generate CSV
      const headers = ["Tarikh", "Petani", "Negeri", "Jenis Aktiviti", "Kos (RM)", "Nota"];
      const csv = [
        headers.join(","),
        ...rows.map((r) =>
          [r.tarikh, `"${r.petani}"`, `"${r.negeri}"`, `"${r.jenis}"`, r.kos, `"${r.nota}"`].join(",")
        ),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `laporan_aktiviti_${negeri}_${new Date().toISOString().split("T")[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);

      toast({ title: "✅ CSV dimuat turun", description: `${rows.length} rekod dieksport.` });
    } catch (e: any) {
      toast({ title: "Ralat", description: e.message, variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <FileDown className="w-5 h-5 text-primary" /> Eksport Laporan Audit
      </h2>

      <Card>
        <CardHeader><CardTitle className="text-sm">Muat Turun Data Aktiviti Petani</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Tapis Mengikut Negeri</label>
            <Select value={negeri} onValueChange={setNegeri}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {NEGERI_LIST.map((n) => (
                  <SelectItem key={n} value={n}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button onClick={exportCSV} disabled={exporting} className="w-full">
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            {exporting ? "Mengeksport..." : "Eksport CSV (MyGAP/MSPO)"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
