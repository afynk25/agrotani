import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, ShieldAlert } from "lucide-react";

interface AktivitiWithLand {
  id: string;
  jenis: string;
  tarikh: string;
  user_id: string;
  nota: string | null;
  flagged: boolean;
}

export const AdminSubsidy = () => {
  const [logs, setLogs] = useState<AktivitiWithLand[]>([]);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    // Get all "baja" activities
    const { data: aktiviti } = await supabase
      .from("aktiviti")
      .select("*")
      .or("jenis.ilike.%baja%,jenis.ilike.%tabur%,jenis.ilike.%fertiliz%")
      .order("tarikh", { ascending: false })
      .limit(200);

    // Get all registered land for cross-check
    const { data: tanah } = await supabase.from("tanah").select("user_id, koordinat");
    const registeredUsers = new Set(tanah?.filter((t) => t.koordinat).map((t) => t.user_id) || []);

    const mapped = (aktiviti || []).map((a) => ({
      id: a.id,
      jenis: a.jenis,
      tarikh: a.tarikh,
      user_id: a.user_id,
      nota: a.nota,
      flagged: !registeredUsers.has(a.user_id), // Flag if no registered land with coordinates
    }));

    setLogs(mapped);
  };

  const flagged = logs.filter((l) => l.flagged);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-primary" /> Pemantauan Subsidi Baja
      </h2>

      {flagged.length > 0 && (
        <Card className="border-destructive bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert className="w-5 h-5 text-destructive" />
              <span className="font-bold text-destructive">{flagged.length} log mencurigakan</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Aktiviti baja direkod oleh petani tanpa tanah berdaftar (tiada koordinat GPS).
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {logs.map((l) => (
          <Card key={l.id} className={l.flagged ? "border-l-4 border-l-destructive" : ""}>
            <CardContent className="p-3 flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-foreground">{l.jenis}</p>
                <p className="text-xs text-muted-foreground">{l.nota || "—"}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">{l.tarikh}</p>
                {l.flagged ? (
                  <Badge variant="destructive" className="text-[10px]">⚠️ Tiada Tanah</Badge>
                ) : (
                  <Badge variant="secondary" className="text-[10px]">✅ Sah</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {logs.length === 0 && (
          <p className="text-center text-muted-foreground py-8">Tiada log subsidi baja.</p>
        )}
      </div>
    </div>
  );
};
