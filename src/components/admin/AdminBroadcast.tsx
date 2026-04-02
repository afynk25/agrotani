import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Megaphone, Send } from "lucide-react";

const NEGERI_LIST = [
  "Semua", "Kedah", "Perlis", "Perak", "Selangor", "Kelantan",
  "Terengganu", "Pahang", "Johor", "Melaka", "Negeri Sembilan",
  "Pulau Pinang", "Sabah", "Sarawak",
];

export const AdminBroadcast = () => {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [negeri, setNegeri] = useState("Semua");
  const [radiusKm, setRadiusKm] = useState("50");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!message.trim() || !user) return;
    setSending(true);
    try {
      const { error } = await supabase.from("broadcast_messages").insert({
        admin_id: user.id,
        message: message.trim(),
        target_negeri: negeri === "Semua" ? null : negeri,
        radius_km: parseFloat(radiusKm) || 0,
      });
      if (error) throw error;
      toast({ title: "✅ Siaran dihantar", description: `Mesej dihantar ke ${negeri}` });
      setMessage("");
    } catch (e: any) {
      toast({ title: "Ralat", description: e.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold flex items-center gap-2">
        <Megaphone className="w-5 h-5 text-primary" /> Siaran Amaran
      </h2>

      <Card>
        <CardHeader><CardTitle className="text-sm">Hantar Mesej kepada Petani</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder='cth: "Amaran Banjir di Kerian, Sila Alihkan Jentera"'
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Negeri Sasaran</label>
              <Select value={negeri} onValueChange={setNegeri}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {NEGERI_LIST.map((n) => (
                    <SelectItem key={n} value={n}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Radius (km)</label>
              <Input type="number" value={radiusKm} onChange={(e) => setRadiusKm(e.target.value)} />
            </div>
          </div>

          <Button onClick={handleSend} disabled={sending || !message.trim()} className="w-full">
            <Send className="w-4 h-4 mr-2" /> {sending ? "Menghantar..." : "Hantar Siaran"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
