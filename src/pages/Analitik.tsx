import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/contexts/SubscriptionContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, TrendingDown, Minus, Loader2, Brain, Satellite, Lock, Crown, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

const COLORS = ["hsl(var(--primary))", "hsl(var(--farm-yellow))", "hsl(var(--destructive))", "hsl(var(--accent))"];

const Analitik = () => {
  const { user } = useAuth();
  const { isPremium, startCheckout } = useSubscription();
  const [hasilData, setHasilData] = useState<any[]>([]);
  const [kosData, setKosData] = useState<any[]>([]);
  const [ndviData, setNdviData] = useState<any[]>([]);
  const [aiInsight, setAiInsight] = useState("");
  const [loadingAi, setLoadingAi] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [hasilRes, kosRes, ndviRes] = await Promise.all([
        supabase.from("hasil").select("*").eq("user_id", user.id).order("created_at", { ascending: true }),
        supabase.from("kos").select("*").eq("user_id", user.id).order("created_at", { ascending: true }),
        supabase.from("ndvi_data").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20),
      ]);
      setHasilData(hasilRes.data || []);
      setKosData(kosRes.data || []);
      setNdviData(ndviRes.data || []);
      setLoading(false);
    };
    load();
  }, [user]);

  const getAiInsight = async () => {
    setLoadingAi(true);
    try {
      const totalHasil = hasilData.reduce((s, h) => s + Number(h.pendapatan_rm), 0);
      const totalKos = kosData.reduce((s, k) => s + Number(k.jumlah_rm), 0);
      const avgNdvi = ndviData.length > 0 ? ndviData.reduce((s, n) => s + Number(n.ndvi_value), 0) / ndviData.length : 0;

      const prompt = `Anda pakar pertanian padi Malaysia. Analisa data berikut dan beri cadangan ringkas (3-4 poin) dalam Bahasa Melayu untuk tingkatkan hasil:
- Jumlah pendapatan: RM${totalHasil}
- Jumlah kos: RM${totalKos}
- Keuntungan: RM${totalHasil - totalKos}
- Margin: ${totalHasil > 0 ? ((totalHasil - totalKos) / totalHasil * 100).toFixed(1) : 0}%
- NDVI purata: ${avgNdvi.toFixed(3)}
- Bilangan rekod hasil: ${hasilData.length}
- Bilangan rekod kos: ${kosData.length}
Beri insight dan cadangan praktikal.`;

      const { data, error } = await supabase.functions.invoke("ai-chat", {
        body: { message: prompt, history: [] },
      });
      if (error) throw error;
      setAiInsight(data?.reply || "Tiada insight tersedia.");
    } catch {
      setAiInsight("Gagal mendapatkan insight AI. Sila cuba lagi.");
    } finally {
      setLoadingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const totalHasil = hasilData.reduce((s, h) => s + Number(h.pendapatan_rm), 0);
  const totalKos = kosData.reduce((s, k) => s + Number(k.jumlah_rm), 0);
  const untung = totalHasil - totalKos;
  const margin = totalHasil > 0 ? (untung / totalHasil) * 100 : 0;

  const hasilChart = hasilData.map((h, i) => ({
    name: `#${i + 1}`,
    hasil: Number(h.hasil_kg),
    pendapatan: Number(h.pendapatan_rm),
  }));

  const kosByJenis = kosData.reduce((acc: Record<string, number>, k) => {
    const j = k.jenis || "Lain-lain";
    acc[j] = (acc[j] || 0) + Number(k.jumlah_rm);
    return acc;
  }, {});
  const pieData = Object.entries(kosByJenis).map(([name, value]) => ({ name, value }));

  const ndviChart = ndviData.map((n) => ({
    name: `Z${n.zone_index + 1}`,
    ndvi: Number(n.ndvi_value),
  }));

  const TrendIcon = untung > 0 ? TrendingUp : untung < 0 ? TrendingDown : Minus;
  const trendColor = untung > 0 ? "text-primary" : untung < 0 ? "text-destructive" : "text-muted-foreground";

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Smart Analitik" subtitle="Prestasi pertanian & AI insight" showBack={false} />

      {/* Summary cards - always visible */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground font-medium">Jumlah Pendapatan</p>
          <p className="text-xl font-extrabold text-primary mt-1">RM {totalHasil.toLocaleString("ms-MY")}</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <p className="text-xs text-muted-foreground font-medium">Jumlah Kos</p>
          <p className="text-xl font-extrabold text-destructive mt-1">RM {totalKos.toLocaleString("ms-MY")}</p>
        </div>
      </div>

      {/* Profit card - show estimated yield for free */}
      <div className="bg-card rounded-2xl p-5 border border-border mb-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">Keuntungan Bersih</p>
            <p className={`text-2xl font-extrabold mt-1 ${trendColor}`}>
              RM {Math.abs(untung).toLocaleString("ms-MY")}
            </p>
          </div>
          <div className={`w-12 h-12 rounded-2xl bg-muted flex items-center justify-center ${trendColor}`}>
            <TrendIcon className="w-6 h-6" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">Margin: {margin.toFixed(1)}%</p>
      </div>

      {/* PDF Export - Pro only */}
      <div className="relative mb-5">
        {!isPremium && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/70 backdrop-blur-sm rounded-2xl">
            <Lock className="w-6 h-6 text-muted-foreground mb-2" />
            <p className="text-sm font-bold text-foreground mb-1">Laporan Kewangan PDF</p>
            <p className="text-xs text-muted-foreground mb-3 text-center px-4">Muat turun laporan penuh dengan Pro</p>
            <Button onClick={startCheckout} size="sm" className="h-10 rounded-xl font-bold gap-2 gradient-gold text-foreground border-0">
              <Crown className="w-4 h-4" /> Unlock Pro — RM10
            </Button>
          </div>
        )}
        <div className={`bg-card rounded-2xl p-4 border border-border ${!isPremium ? "pointer-events-none" : ""}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              <p className="text-sm font-bold text-foreground">Laporan Kewangan PDF</p>
            </div>
            <Button size="sm" className="h-8 rounded-xl text-xs" disabled={!isPremium}>
              Muat Turun
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Eksport ringkasan pendapatan, kos & untung dalam PDF berjenama.</p>
        </div>
      </div>

      {/* NDVI Summary */}
      {ndviData.length > 0 && (
        <div className="bg-card rounded-2xl p-4 border border-border mb-5">
          <div className="flex items-center gap-2 mb-3">
            <Satellite className="w-4 h-4 text-primary" />
            <p className="text-sm font-bold text-foreground">NDVI Kesihatan Tanaman</p>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { label: "Sihat", count: ndviData.filter(n => n.status === "sihat").length, color: "bg-primary/20 text-primary" },
              { label: "Sederhana", count: ndviData.filter(n => n.status === "sederhana").length, color: "bg-farm-yellow/20 text-farm-yellow" },
              { label: "Masalah", count: ndviData.filter(n => n.status === "bermasalah" || n.status === "kritikal").length, color: "bg-destructive/20 text-destructive" },
            ].map(s => (
              <div key={s.label} className={`rounded-xl p-2 text-center ${s.color}`}>
                <p className="text-lg font-extrabold">{s.count}</p>
                <p className="text-[10px] font-medium">{s.label}</p>
              </div>
            ))}
          </div>
          {ndviChart.length > 0 && (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={ndviChart}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="ndvi" radius={[4, 4, 0, 0]}>
                  {ndviChart.map((entry, i) => (
                    <Cell key={i} fill={entry.ndvi >= 0.65 ? "hsl(var(--primary))" : entry.ndvi >= 0.5 ? "hsl(45, 90%, 55%)" : "hsl(var(--destructive))"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {/* AI Insight - Pro only */}
      <div className="relative mb-5">
        {!isPremium && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-background/70 backdrop-blur-sm rounded-2xl">
            <Lock className="w-6 h-6 text-muted-foreground mb-2" />
            <p className="text-sm font-bold text-foreground mb-1">AI Smart Insight</p>
            <p className="text-xs text-muted-foreground mb-3">Analisa AI mendalam untuk pengguna Pro</p>
            <Button onClick={startCheckout} size="sm" className="h-10 rounded-xl font-bold gap-2 gradient-gold text-foreground border-0">
              <Crown className="w-4 h-4" /> Unlock Pro — RM10
            </Button>
          </div>
        )}
        <div className={`bg-card rounded-2xl p-4 border border-border ${!isPremium ? "pointer-events-none" : ""}`}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-primary" />
              <p className="text-sm font-bold text-foreground">AI Insight</p>
            </div>
            <Button size="sm" onClick={getAiInsight} disabled={loadingAi || !isPremium} className="h-8 rounded-xl text-xs">
              {loadingAi ? <Loader2 className="w-3 h-3 animate-spin" /> : "Jana Insight"}
            </Button>
          </div>
          {aiInsight ? (
            <div className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">{aiInsight}</div>
          ) : (
            <p className="text-xs text-muted-foreground">Tekan "Jana Insight" untuk analisa AI berdasarkan data anda.</p>
          )}
        </div>
      </div>

      {/* Charts - always visible */}
      {hasilChart.length > 0 && (
        <div className="bg-card rounded-2xl p-4 border border-border mb-5">
          <p className="text-sm font-bold text-foreground mb-3">📊 Trend Hasil (kg)</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={hasilChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="hasil" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {pieData.length > 0 && (
        <div className="bg-card rounded-2xl p-4 border border-border mb-5">
          <p className="text-sm font-bold text-foreground mb-3">📊 Pecahan Kos</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {hasilChart.length === 0 && pieData.length === 0 && ndviData.length === 0 && (
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground">Belum ada data. Gunakan kalkulator untuk mula merekod.</p>
        </div>
      )}

      {/* Bottom upsell for free users */}
      {!isPremium && (
        <button onClick={startCheckout} className="w-full gradient-gold rounded-2xl p-4 flex items-center gap-3 text-left hover:scale-[1.01] active:scale-[0.99] transition-transform mt-4">
          <Crown className="w-8 h-8 text-foreground shrink-0" />
          <div>
            <p className="font-bold text-sm text-foreground">Upgrade ke Pro & Mula Jana!</p>
            <p className="text-xs text-foreground/70">AI penuh, Laporan PDF, NDVI, GPS Map — RM10 / 30 hari</p>
          </div>
        </button>
      )}
    </div>
  );
};

export default Analitik;
