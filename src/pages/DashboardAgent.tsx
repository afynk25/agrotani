import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, CheckCircle, Clock, XCircle, Star as StarIcon, DollarSign, Package, TrendingUp, Wallet, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Menunggu", color: "bg-farm-yellow/20 text-secondary-foreground", icon: Clock },
  accepted: { label: "Diterima", color: "bg-primary/10 text-primary", icon: CheckCircle },
  completed: { label: "Selesai", color: "bg-accent text-accent-foreground", icon: CheckCircle },
  cancelled: { label: "Dibatal", color: "bg-destructive/10 text-destructive", icon: XCircle },
};

const DashboardAgent = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [agent, setAgent] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [wallet, setWallet] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"orders" | "reviews">("orders");

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: agentData } = await supabase.from("agents").select("*").eq("user_id", user.id).maybeSingle();
      if (!agentData) { setLoading(false); return; }
      setAgent(agentData);

      const [ordersRes, walletRes, reviewsRes] = await Promise.all([
        supabase.from("orders").select("*").eq("agent_id", agentData.id).order("created_at", { ascending: false }),
        supabase.from("wallet").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("reviews").select("*").eq("agent_id", agentData.id).order("created_at", { ascending: false }),
      ]);
      setOrders(ordersRes.data || []);
      setWallet(walletRes.data);
      setReviews(reviewsRes.data || []);
      setLoading(false);
    };
    load();
  }, [user]);

  const updateOrderStatus = async (orderId: string, status: string) => {
    const { error } = await supabase.from("orders").update({ status } as any).eq("id", orderId);
    if (error) { toast.error("Gagal kemaskini"); return; }
    setOrders(orders.map((o) => o.id === orderId ? { ...o, status } : o));
    toast.success(`Tempahan ${status === "accepted" ? "diterima" : "selesai"}!`);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  if (!agent) {
    return (
      <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
        <PageHeader title="Dashboard Agent" subtitle="Panel agent anda" />
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground mb-4">Anda belum berdaftar sebagai agent.</p>
          <Button onClick={() => window.location.href = "/daftar-agent"} className="h-12 rounded-2xl px-6 font-bold">Daftar Sekarang</Button>
        </div>
      </div>
    );
  }

  const totalIncome = orders.filter((o) => o.status === "completed").reduce((s, o) => s + Number(o.harga) - Number(o.commission), 0);
  const completedJobs = orders.filter((o) => o.status === "completed").length;
  const pendingJobs = orders.filter((o) => o.status === "pending").length;

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Dashboard Agent" subtitle={agent.nama} />

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="bg-card rounded-2xl p-4 border border-border">
          <Package className="w-5 h-5 text-primary mb-1" />
          <p className="text-2xl font-extrabold text-foreground">{completedJobs}</p>
          <p className="text-[10px] text-muted-foreground">Job Selesai</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <DollarSign className="w-5 h-5 text-primary mb-1" />
          <p className="text-2xl font-extrabold text-foreground">RM{totalIncome.toFixed(0)}</p>
          <p className="text-[10px] text-muted-foreground">Jumlah Income</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <StarIcon className="w-5 h-5 text-farm-yellow mb-1" />
          <p className="text-2xl font-extrabold text-foreground">{agent.avg_rating.toFixed(1)}</p>
          <p className="text-[10px] text-muted-foreground">Rating</p>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border cursor-pointer hover:border-primary transition-colors" onClick={() => navigate("/wallet")}>
          <Wallet className="w-5 h-5 text-primary mb-1" />
          <p className="text-2xl font-extrabold text-foreground">RM{wallet?.balance?.toFixed(0) || 0}</p>
          <div className="flex items-center gap-1">
            <p className="text-[10px] text-muted-foreground">Baki Wallet</p>
            <ArrowRight className="w-3 h-3 text-primary" />
          </div>
        </div>
      </div>

      {/* Pending alert */}
      {pendingJobs > 0 && (
        <div className="bg-farm-yellow/20 rounded-2xl p-4 mb-5 flex items-center gap-3">
          <Clock className="w-6 h-6 text-secondary-foreground shrink-0" />
          <div>
            <p className="text-sm font-bold text-foreground">{pendingJobs} tempahan menunggu</p>
            <p className="text-xs text-muted-foreground">Sila semak dan terima/tolak</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button onClick={() => setTab("orders")} className={`h-10 rounded-xl text-sm font-bold ${tab === "orders" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
          Tempahan ({orders.length})
        </button>
        <button onClick={() => setTab("reviews")} className={`h-10 rounded-xl text-sm font-bold ${tab === "reviews" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
          Review ({reviews.length})
        </button>
      </div>

      {tab === "orders" ? (
        <div className="space-y-3">
          {orders.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Tiada tempahan lagi.</p>}
          {orders.map((order) => {
            const st = STATUS_MAP[order.status] || STATUS_MAP.pending;
            const StIcon = st.icon;
            return (
              <div key={order.id} className="bg-card rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-foreground">{order.servis}</span>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${st.color}`}>
                    <StIcon className="w-3 h-3 inline mr-1" />{st.label}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">Tarikh: {new Date(order.tarikh_kerja).toLocaleDateString("ms-MY")}</p>
                <p className="text-xs text-muted-foreground">Harga: RM{Number(order.harga).toFixed(2)} • Komisyen: RM{Number(order.commission).toFixed(2)}</p>
                {order.nota && <p className="text-xs text-muted-foreground mt-1">Nota: {order.nota}</p>}
                {order.status === "pending" && (
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" onClick={() => updateOrderStatus(order.id, "accepted")} className="flex-1 h-9 rounded-xl text-xs font-bold">Terima</Button>
                    <Button size="sm" variant="outline" onClick={() => updateOrderStatus(order.id, "cancelled")} className="flex-1 h-9 rounded-xl text-xs">Tolak</Button>
                  </div>
                )}
                {order.status === "accepted" && (
                  <Button size="sm" onClick={() => updateOrderStatus(order.id, "completed")} className="w-full mt-3 h-9 rounded-xl text-xs font-bold gradient-gold text-foreground border-0">
                    Tandakan Selesai
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Tiada review lagi.</p>}
          {reviews.map((r) => (
            <div key={r.id} className="bg-card rounded-2xl border border-border p-4">
              <div className="flex items-center gap-1 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon key={i} className={`w-4 h-4 ${i < r.rating ? "text-farm-yellow fill-farm-yellow" : "text-muted"}`} />
                ))}
              </div>
              {r.comment && <p className="text-sm text-foreground">{r.comment}</p>}
              <p className="text-[10px] text-muted-foreground mt-2">{new Date(r.created_at).toLocaleDateString("ms-MY")}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DashboardAgent;
