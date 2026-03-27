import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Star as StarIcon, CheckCircle, Clock, XCircle, MessageSquare } from "lucide-react";

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Menunggu", color: "bg-farm-yellow/20 text-secondary-foreground", icon: Clock },
  accepted: { label: "Diterima", color: "bg-primary/10 text-primary", icon: CheckCircle },
  completed: { label: "Selesai", color: "bg-accent text-accent-foreground", icon: CheckCircle },
  cancelled: { label: "Dibatal", color: "bg-destructive/10 text-destructive", icon: XCircle },
};

const TempahanSaya = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingOrder, setReviewingOrder] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.from("orders").select("*, agents(nama, jenis_peralatan)").eq("user_id", user.id).order("created_at", { ascending: false }).then(({ data }) => {
      setOrders(data || []);
      setLoading(false);
    });
  }, [user]);

  const submitReview = async (orderId: string, agentId: string) => {
    if (!user) return;
    const { error } = await supabase.from("reviews").insert({
      user_id: user.id,
      agent_id: agentId,
      order_id: orderId,
      rating,
      comment: comment.trim() || null,
    } as any);
    if (error) { toast.error("Gagal hantar review"); return; }
    toast.success("Review dihantar! Terima kasih.");
    setReviewingOrder(null);
    setRating(5);
    setComment("");
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Tempahan Saya" subtitle="Senarai tempahan servis anda" />

      {loading ? (
        <div className="text-center py-12"><p className="text-sm text-muted-foreground">Memuat...</p></div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground mb-4">Tiada tempahan. Cari servis untuk mula.</p>
          <Button onClick={() => window.location.href = "/servis"} className="h-12 rounded-2xl px-6 font-bold">Cari Servis</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const st = STATUS_MAP[order.status] || STATUS_MAP.pending;
            const StIcon = st.icon;
            return (
              <div key={order.id} className="bg-card rounded-2xl border border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-sm font-bold text-foreground">{order.servis}</p>
                    <p className="text-xs text-muted-foreground">{order.agents?.nama || "Agent"}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${st.color}`}>
                    <StIcon className="w-3 h-3 inline mr-1" />{st.label}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">Tarikh: {new Date(order.tarikh_kerja).toLocaleDateString("ms-MY")}</p>
                <p className="text-sm font-bold text-primary mt-1">RM{Number(order.harga).toFixed(2)}</p>

                {order.status === "completed" && reviewingOrder !== order.id && (
                  <Button variant="outline" size="sm" onClick={() => setReviewingOrder(order.id)} className="w-full mt-3 h-9 rounded-xl text-xs gap-1">
                    <MessageSquare className="w-3 h-3" /> Beri Review
                  </Button>
                )}

                {reviewingOrder === order.id && (
                  <div className="mt-3 p-3 bg-muted/50 rounded-xl space-y-3">
                    <div className="flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <button key={i} onClick={() => setRating(i + 1)}>
                          <StarIcon className={`w-6 h-6 ${i < rating ? "text-farm-yellow fill-farm-yellow" : "text-muted-foreground"}`} />
                        </button>
                      ))}
                    </div>
                    <Input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Komen (pilihan)" className="h-10 rounded-lg" />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => submitReview(order.id, order.agent_id)} className="flex-1 h-9 rounded-lg text-xs font-bold">Hantar</Button>
                      <Button size="sm" variant="outline" onClick={() => setReviewingOrder(null)} className="h-9 rounded-lg text-xs">Batal</Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TempahanSaya;
