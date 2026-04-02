import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface TanahRow {
  id: string;
  nama_lot: string;
  keluasan: number;
  koordinat: any;
  user_id: string;
}

export const AdminLandAnalytics = () => {
  const [lands, setLands] = useState<TanahRow[]>([]);
  const [profiles, setProfiles] = useState<Record<string, string>>({});

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [tanahRes, profilesRes] = await Promise.all([
      supabase.from("tanah").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("user_id, nama, negeri"),
    ]);
    setLands(tanahRes.data || []);
    const pMap: Record<string, string> = {};
    profilesRes.data?.forEach((p) => { pMap[p.user_id] = `${p.nama} (${p.negeri})`; });
    setProfiles(pMap);
  };

  const totalHa = lands.reduce((s, l) => s + Number(l.keluasan), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">📊 Analitik Tanah Berdaftar</h2>
        <Badge variant="secondary">{lands.length} lot | {totalHa.toFixed(2)} Ha</Badge>
      </div>

      <div className="space-y-3">
        {lands.map((l) => (
          <Card key={l.id}>
            <CardContent className="p-4 flex justify-between items-center">
              <div>
                <p className="font-semibold text-foreground">{l.nama_lot || "Tanpa Nama"}</p>
                <p className="text-xs text-muted-foreground">{profiles[l.user_id] || "—"}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-primary">{Number(l.keluasan).toFixed(2)} Ha</p>
                <p className="text-xs text-muted-foreground">
                  {l.koordinat ? "📍 Ada koordinat" : "❌ Tiada koordinat"}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
        {lands.length === 0 && (
          <p className="text-center text-muted-foreground py-8">Tiada data tanah.</p>
        )}
      </div>
    </div>
  );
};
