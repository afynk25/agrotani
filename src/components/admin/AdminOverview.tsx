import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, MapPin, Wheat, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "#f59e0b", "#10b981"];

export const AdminOverview = () => {
  const [stats, setStats] = useState({ farmers: 0, totalLand: 0, totalHasil: 0, activeAgents: 0 });
  const [hasilByMonth, setHasilByMonth] = useState<any[]>([]);
  const [aktivitiBreakdown, setAktivitiBreakdown] = useState<any[]>([]);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const [profilesRes, tanahRes, hasilRes, agentsRes, aktivitiRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("tanah").select("keluasan"),
      supabase.from("hasil").select("hasil_kg, pendapatan_rm, created_at"),
      supabase.from("agents").select("id", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("aktiviti").select("jenis"),
    ]);

    const totalLand = tanahRes.data?.reduce((s, t) => s + Number(t.keluasan), 0) || 0;
    const totalHasil = hasilRes.data?.reduce((s, h) => s + Number(h.hasil_kg), 0) || 0;

    setStats({
      farmers: profilesRes.count || 0,
      totalLand: Math.round(totalLand * 100) / 100,
      totalHasil: Math.round(totalHasil),
      activeAgents: agentsRes.count || 0,
    });

    // Group hasil by month
    const monthMap: Record<string, number> = {};
    hasilRes.data?.forEach((h) => {
      const m = new Date(h.created_at).toLocaleString("ms-MY", { month: "short", year: "2-digit" });
      monthMap[m] = (monthMap[m] || 0) + Number(h.hasil_kg);
    });
    setHasilByMonth(Object.entries(monthMap).map(([name, kg]) => ({ name, kg: Math.round(kg) })));

    // Aktiviti breakdown
    const jenisMap: Record<string, number> = {};
    aktivitiRes.data?.forEach((a) => {
      const j = a.jenis || "Lain-lain";
      jenisMap[j] = (jenisMap[j] || 0) + 1;
    });
    setAktivitiBreakdown(Object.entries(jenisMap).map(([name, value]) => ({ name, value })));
  };

  const statCards = [
    { label: "Jumlah Petani", value: stats.farmers, icon: Users, color: "text-primary" },
    { label: "Jumlah Tanah (Ha)", value: stats.totalLand, icon: MapPin, color: "text-accent" },
    { label: "Hasil Keseluruhan (kg)", value: stats.totalHasil.toLocaleString(), icon: Wheat, color: "text-yellow-500" },
    { label: "Agent Aktif", value: stats.activeAgents, icon: TrendingUp, color: "text-emerald-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4 flex flex-col items-center text-center gap-2">
              <s.icon className={`w-8 h-8 ${s.color}`} />
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm">Trend Hasil Bulanan (kg)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={hasilByMonth}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="kg" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Pecahan Aktiviti Pertanian</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={aktivitiBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {aktivitiBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
