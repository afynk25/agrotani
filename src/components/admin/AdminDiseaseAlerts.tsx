import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle } from "lucide-react";

interface ScanRow {
  id: string;
  masalah: string | null;
  cadangan: string | null;
  created_at: string;
  user_id: string;
}

export const AdminDiseaseAlerts = () => {
  const [scans, setScans] = useState<ScanRow[]>([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadScans();
  }, []);

  const loadScans = async () => {
    const { data } = await supabase
      .from("scan_history")
      .select("*")
      .not("masalah", "is", null)
      .order("created_at", { ascending: false })
      .limit(100);
    setScans(data || []);
  };

  const keywords: Record<string, string[]> = {
    "Bena Perang": ["bena perang", "brown planthopper", "bph"],
    Ganoderma: ["ganoderma"],
    "Hawar Daun": ["hawar", "blight", "blast"],
  };

  const categorize = (masalah: string) => {
    const lower = masalah.toLowerCase();
    for (const [cat, keys] of Object.entries(keywords)) {
      if (keys.some((k) => lower.includes(k))) return cat;
    }
    return "Lain-lain";
  };

  const filtered = filter === "all" ? scans : scans.filter((s) => categorize(s.masalah || "") === filter);

  const severityColor = (cat: string) => {
    if (cat === "Bena Perang" || cat === "Ganoderma") return "destructive";
    return "secondary";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-destructive" /> Amaran Penyakit
        </h2>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua</SelectItem>
            <SelectItem value="Bena Perang">Bena Perang</SelectItem>
            <SelectItem value="Ganoderma">Ganoderma</SelectItem>
            <SelectItem value="Hawar Daun">Hawar Daun</SelectItem>
            <SelectItem value="Lain-lain">Lain-lain</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {filtered.map((s) => {
          const cat = categorize(s.masalah || "");
          return (
            <Card key={s.id} className="border-l-4 border-l-destructive">
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <Badge variant={severityColor(cat) as any}>{cat}</Badge>
                    <p className="mt-2 text-sm text-foreground">{s.masalah}</p>
                    {s.cadangan && <p className="text-xs text-muted-foreground mt-1">💡 {s.cadangan}</p>}
                  </div>
                  <p className="text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(s.created_at).toLocaleDateString("ms-MY")}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-center text-muted-foreground py-8">Tiada amaran penyakit.</p>
        )}
      </div>
    </div>
  );
};
