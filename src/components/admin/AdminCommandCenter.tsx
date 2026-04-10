import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area } from "recharts";
import { Activity, Globe, Wheat, TreePine, Users, MapPin, TrendingUp, Shield, AlertTriangle } from "lucide-react";

const NEGERI_LIST = [
  "Semua", "Kedah", "Perlis", "Perak", "Selangor", "Kelantan",
  "Terengganu", "Pahang", "Johor", "Melaka", "Negeri Sembilan",
  "Pulau Pinang", "Sabah", "Sarawak",
];

const COLORS = ["hsl(var(--primary))", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899"];

interface RegionStats {
  negeri: string;
  farmers: number;
  land: number;
  hasil: number;
  scans: number;
  agents: number;
}

export const AdminCommandCenter = () => {
  const [selectedNegeri, setSelectedNegeri] = useState("Semua");
  const [regionStats, setRegionStats] = useState<RegionStats[]>([]);
  const [nationalStats, setNationalStats] = useState({
    totalFarmers: 0, totalLand: 0, totalHasil: 0, totalAgents: 0,
    proUsers: 0, diseaseAlerts: 0, totalOrders: 0, totalRevenue: 0,
  });
  const [cropDistribution, setCropDistribution] = useState<any[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [diseaseByRegion, setDiseaseByRegion] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    const [profilesRes, tanahRes, hasilRes, agentsRes, scansRes, purchasesRes, ordersRes] = await Promise.all([
      supabase.from("profiles").select("user_id, nama, negeri, jenis_tanaman, created_at"),
      supabase.from("tanah").select("user_id, keluasan, created_at"),
      supabase.from("hasil").select("user_id, hasil_kg, pendapatan_rm, created_at"),
      supabase.from("agents").select("id, negeri, is_active, jenis_servis"),
      supabase.from("scan_history").select("id, masalah, created_at, user_id").not("masalah", "is", null),
      supabase.from("purchases").select("user_id, is_active"),
      supabase.from("orders").select("harga, commission, created_at, status"),
    ]);

    const profiles = profilesRes.data || [];
    const tanah = tanahRes.data || [];
    const hasil = hasilRes.data || [];
    const agents = agentsRes.data || [];
    const scans = scansRes.data || [];
    const purchases = purchasesRes.data || [];
    const orders = ordersRes.data || [];

    // National stats
    const proUsers = purchases.filter(p => p.is_active).length;
    const totalRevenue = proUsers * 20 + orders.reduce((s, o) => s + Number(o.harga), 0);
    setNationalStats({
      totalFarmers: profiles.length,
      totalLand: Math.round(tanah.reduce((s, t) => s + Number(t.keluasan), 0) * 100) / 100,
      totalHasil: Math.round(hasil.reduce((s, h) => s + Number(h.hasil_kg), 0)),
      totalAgents: agents.filter(a => a.is_active).length,
      proUsers,
      diseaseAlerts: scans.length,
      totalOrders: orders.length,
      totalRevenue: Math.round(totalRevenue),
    });

    // Regional stats
    const profilesByNegeri: Record<string, string[]> = {};
    profiles.forEach(p => {
      const n = p.negeri || "Lain-lain";
      if (!profilesByNegeri[n]) profilesByNegeri[n] = [];
      profilesByNegeri[n].push(p.user_id);
    });

    const userNegeri: Record<string, string> = {};
    profiles.forEach(p => { userNegeri[p.user_id] = p.negeri || "Lain-lain"; });

    const regionMap: Record<string, RegionStats> = {};
    NEGERI_LIST.filter(n => n !== "Semua").forEach(n => {
      regionMap[n] = { negeri: n, farmers: 0, land: 0, hasil: 0, scans: 0, agents: 0 };
    });
    regionMap["Lain-lain"] = { negeri: "Lain-lain", farmers: 0, land: 0, hasil: 0, scans: 0, agents: 0 };

    profiles.forEach(p => {
      const n = regionMap[p.negeri] ? p.negeri : "Lain-lain";
      regionMap[n].farmers++;
    });
    tanah.forEach(t => {
      const n = userNegeri[t.user_id] || "Lain-lain";
      const key = regionMap[n] ? n : "Lain-lain";
      regionMap[key].land += Number(t.keluasan);
    });
    hasil.forEach(h => {
      const n = userNegeri[h.user_id] || "Lain-lain";
      const key = regionMap[n] ? n : "Lain-lain";
      regionMap[key].hasil += Number(h.hasil_kg);
    });
    scans.forEach(s => {
      const n = userNegeri[s.user_id] || "Lain-lain";
      const key = regionMap[n] ? n : "Lain-lain";
      regionMap[key].scans++;
    });
    agents.forEach(a => {
      const key = regionMap[a.negeri] ? a.negeri : "Lain-lain";
      regionMap[key].agents++;
    });

    const regionArr = Object.values(regionMap).filter(r => r.farmers > 0 || r.agents > 0);
    setRegionStats(regionArr.sort((a, b) => b.farmers - a.farmers));

    // Crop distribution
    const cropMap: Record<string, number> = {};
    profiles.forEach(p => {
      const c = p.jenis_tanaman || "Lain-lain";
      cropMap[c] = (cropMap[c] || 0) + 1;
    });
    setCropDistribution(Object.entries(cropMap).map(([name, value]) => ({ name, value })));

    // Monthly trend (last 6 months)
    const now = new Date();
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(d.toLocaleString("ms-MY", { month: "short", year: "2-digit" }));
    }
    const mTrend = months.map(m => ({ name: m, petani: 0, hasil: 0, amaran: 0 }));
    profiles.forEach(p => {
      const m = new Date(p.created_at).toLocaleString("ms-MY", { month: "short", year: "2-digit" });
      const idx = months.indexOf(m);
      if (idx >= 0) mTrend[idx].petani++;
    });
    hasil.forEach(h => {
      const m = new Date(h.created_at).toLocaleString("ms-MY", { month: "short", year: "2-digit" });
      const idx = months.indexOf(m);
      if (idx >= 0) mTrend[idx].hasil += Math.round(Number(h.hasil_kg) / 1000);
    });
    scans.forEach(s => {
      const m = new Date(s.created_at).toLocaleString("ms-MY", { month: "short", year: "2-digit" });
      const idx = months.indexOf(m);
      if (idx >= 0) mTrend[idx].amaran++;
    });
    setMonthlyTrend(mTrend);

    // Disease by region
    const dMap: Record<string, number> = {};
    scans.forEach(s => {
      const n = userNegeri[s.user_id] || "Lain-lain";
      dMap[n] = (dMap[n] || 0) + 1;
    });
    setDiseaseByRegion(Object.entries(dMap).map(([negeri, count]) => ({ negeri, count })).sort((a, b) => b.count - a.count).slice(0, 8));

    setLoading(false);
  };

  const filteredRegion = selectedNegeri === "Semua"
    ? regionStats
    : regionStats.filter(r => r.negeri === selectedNegeri);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Globe className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Pusat Kawalan Nasional</h2>
            <p className="text-xs text-muted-foreground">Real-time agricultural intelligence across Malaysia</p>
          </div>
        </div>
        <Select value={selectedNegeri} onValueChange={setSelectedNegeri}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            {NEGERI_LIST.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Jumlah Petani", value: nationalStats.totalFarmers.toLocaleString(), icon: Users, color: "text-primary" },
          { label: "Tanah Berdaftar (Ha)", value: nationalStats.totalLand.toLocaleString(), icon: MapPin, color: "text-emerald-500" },
          { label: "Hasil Keseluruhan (Tan)", value: (nationalStats.totalHasil / 1000).toFixed(1), icon: Wheat, color: "text-amber-500" },
          { label: "Agent Aktif", value: nationalStats.totalAgents.toString(), icon: Activity, color: "text-blue-500" },
          { label: "Pengguna Pro", value: nationalStats.proUsers.toString(), icon: Shield, color: "text-purple-500" },
          { label: "Amaran Penyakit", value: nationalStats.diseaseAlerts.toString(), icon: AlertTriangle, color: "text-destructive" },
          { label: "Jumlah Tempahan", value: nationalStats.totalOrders.toString(), icon: TrendingUp, color: "text-cyan-500" },
          { label: "Anggaran Hasil (RM)", value: `RM${nationalStats.totalRevenue.toLocaleString()}`, icon: TreePine, color: "text-emerald-600" },
        ].map(s => (
          <Card key={s.label} className="border border-border">
            <CardContent className="p-3 flex flex-col items-center text-center gap-1">
              <s.icon className={`w-6 h-6 ${s.color}`} />
              <p className="text-lg font-extrabold text-foreground">{s.value}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="trend">
        <TabsList className="w-full grid grid-cols-4">
          <TabsTrigger value="trend" className="text-xs">Trend</TabsTrigger>
          <TabsTrigger value="region" className="text-xs">Wilayah</TabsTrigger>
          <TabsTrigger value="crops" className="text-xs">Tanaman</TabsTrigger>
          <TabsTrigger value="disease" className="text-xs">Penyakit</TabsTrigger>
        </TabsList>

        <TabsContent value="trend">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Trend Nasional (6 Bulan)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="petani" name="Petani Baru" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="hasil" name="Hasil (Tan)" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="amaran" name="Amaran" stroke="#ef4444" fill="#ef4444" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="region">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Statistik Mengikut Negeri</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={filteredRegion} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" fontSize={11} />
                  <YAxis dataKey="negeri" type="category" fontSize={10} width={80} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="farmers" name="Petani" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  <Bar dataKey="agents" name="Agent" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>

              {/* Table */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-2 text-muted-foreground">Negeri</th>
                      <th className="text-right p-2 text-muted-foreground">Petani</th>
                      <th className="text-right p-2 text-muted-foreground">Tanah (Ha)</th>
                      <th className="text-right p-2 text-muted-foreground">Hasil (kg)</th>
                      <th className="text-right p-2 text-muted-foreground">Amaran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegion.map(r => (
                      <tr key={r.negeri} className="border-b border-border/50">
                        <td className="p-2 font-medium text-foreground">{r.negeri}</td>
                        <td className="p-2 text-right text-foreground">{r.farmers}</td>
                        <td className="p-2 text-right text-foreground">{r.land.toFixed(1)}</td>
                        <td className="p-2 text-right text-foreground">{r.hasil.toLocaleString()}</td>
                        <td className="p-2 text-right">
                          <Badge variant={r.scans > 5 ? "destructive" : "secondary"} className="text-[10px]">{r.scans}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="crops">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Taburan Jenis Tanaman</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={cropDistribution} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                    {cropDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="disease">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Amaran Penyakit Mengikut Negeri</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={diseaseByRegion}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="negeri" fontSize={10} angle={-30} textAnchor="end" height={60} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="count" name="Amaran" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>

              {diseaseByRegion.length === 0 && (
                <p className="text-center text-muted-foreground text-sm py-4">Tiada data amaran penyakit.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
