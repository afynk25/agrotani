import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Loader2, Wallet, ArrowDownCircle, ArrowUpCircle, Clock, Info, AlertTriangle, DollarSign, TrendingUp, Minus } from "lucide-react";
import { isAdminDemo, DEMO_WALLET, generateDemoTransactions } from "@/lib/demo-data";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const WalletPage = () => {
  const { user } = useAuth();
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAgent, setIsAgent] = useState(false);
  const [agent, setAgent] = useState<any>(null);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  // Stats for vendor
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [totalCommission, setTotalCommission] = useState(0);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [walletRes, txRes, agentRes] = await Promise.all([
        supabase.from("wallet").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("wallet_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("agents").select("*").eq("user_id", user.id).maybeSingle(),
      ]);

      if (!walletRes.data) {
        // Create wallet if doesn't exist
        const { data: newWallet } = await supabase.from("wallet").insert({ user_id: user.id } as any).select().single();
        setWallet(newWallet);
      } else {
        setWallet(walletRes.data);
      }

      // Admin demo overlay
      if (isAdminDemo(user.email)) {
        setWallet({ ...(walletRes.data || {}), ...DEMO_WALLET });
        setTransactions(generateDemoTransactions());
      } else {
        setTransactions(txRes.data || []);
      }

      if (agentRes.data) {
        setIsAgent(true);
        setAgent(agentRes.data);
        // Calculate vendor stats from completed orders
        const { data: orders } = await supabase.from("orders").select("harga, commission").eq("agent_id", agentRes.data.id).eq("status", "completed");
        if (orders) {
          const earnings = orders.reduce((s, o) => s + Number(o.harga), 0);
          const commission = orders.reduce((s, o) => s + Number(o.commission), 0);
          setTotalEarnings(earnings);
          setTotalCommission(commission);
        }
      }

      setLoading(false);
    };
    load();
  }, [user]);

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) { toast.error("Sila masukkan jumlah yang sah"); return; }
    if (amount > (wallet?.balance || 0)) { toast.error("Baki tidak mencukupi"); return; }
    if (amount < 100) { toast.error("Jumlah minimum pengeluaran ialah RM100"); return; }

    setWithdrawing(true);
    const netAmount = amount - 1; // RM1 fee

    // Record withdrawal transaction
    const { error: txError } = await supabase.from("wallet_transactions").insert({
      user_id: user!.id,
      type: "withdrawal",
      amount: -amount,
      description: `Pengeluaran RM${amount.toFixed(2)} (Caj RM1.00, Bersih: RM${netAmount.toFixed(2)})`,
    } as any);

    // Record fee transaction
    await supabase.from("wallet_transactions").insert({
      user_id: user!.id,
      type: "fee",
      amount: -1,
      description: "Caj transaksi pengeluaran",
    } as any);

    // Update wallet balance
    const newBalance = (wallet?.balance || 0) - amount;
    const newWithdrawn = (wallet?.total_withdrawn || 0) + netAmount;
    const { error: walletError } = await supabase.from("wallet").update({
      balance: newBalance,
      total_withdrawn: newWithdrawn,
    } as any).eq("user_id", user!.id);

    setWithdrawing(false);
    if (txError || walletError) { toast.error("Gagal membuat pengeluaran"); return; }

    setWallet({ ...wallet, balance: newBalance, total_withdrawn: newWithdrawn });
    // Refresh transactions
    const { data: newTxs } = await supabase.from("wallet_transactions").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(50);
    setTransactions(newTxs || []);
    setWithdrawOpen(false);
    setWithdrawAmount("");
    toast.success(`Pengeluaran RM${netAmount.toFixed(2)} berjaya! (Caj RM1.00)`);
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "deposit": return <ArrowDownCircle className="w-4 h-4 text-primary" />;
      case "withdrawal": return <ArrowUpCircle className="w-4 h-4 text-destructive" />;
      case "commission": return <DollarSign className="w-4 h-4 text-farm-yellow" />;
      case "fee": return <Minus className="w-4 h-4 text-muted-foreground" />;
      default: return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "deposit": return "Masuk";
      case "withdrawal": return "Keluar";
      case "commission": return "Komisyen";
      case "fee": return "Caj";
      case "earning": return "Pendapatan";
      default: return type;
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Wallet AgroSpace" subtitle="Urus kewangan anda" />

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 mb-5 text-primary-foreground">
        <div className="flex items-center gap-2 mb-1">
          <Wallet className="w-5 h-5" />
          <span className="text-sm font-medium opacity-90">Baki Semasa</span>
        </div>
        <p className="text-4xl font-extrabold mb-3">RM{(wallet?.balance || 0).toFixed(2)}</p>
        <div className="flex gap-4 text-xs opacity-80">
          <span>Jumlah Masuk: RM{(wallet?.total_earned || 0).toFixed(2)}</span>
          <span>Dikeluarkan: RM{(wallet?.total_withdrawn || 0).toFixed(2)}</span>
        </div>
      </div>

      {/* Vendor Stats */}
      {isAgent && (
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-card rounded-2xl p-3 border border-border text-center">
            <TrendingUp className="w-4 h-4 mx-auto text-primary mb-1" />
            <p className="text-lg font-extrabold text-foreground">RM{totalEarnings.toFixed(0)}</p>
            <p className="text-[9px] text-muted-foreground">Jumlah Jualan</p>
          </div>
          <div className="bg-card rounded-2xl p-3 border border-border text-center">
            <DollarSign className="w-4 h-4 mx-auto text-farm-yellow mb-1" />
            <p className="text-lg font-extrabold text-foreground">RM{totalCommission.toFixed(0)}</p>
            <p className="text-[9px] text-muted-foreground">Komisyen (20%)</p>
          </div>
          <div className="bg-card rounded-2xl p-3 border border-border text-center">
            <Wallet className="w-4 h-4 mx-auto text-primary mb-1" />
            <p className="text-lg font-extrabold text-foreground">RM{(totalEarnings - totalCommission).toFixed(0)}</p>
            <p className="text-[9px] text-muted-foreground">Bersih</p>
          </div>
        </div>
      )}

      {/* Info tooltip for vendor */}
      {isAgent && (
        <div className="bg-accent rounded-2xl p-4 mb-5 flex items-start gap-3">
          <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs text-accent-foreground">
            <p className="font-bold mb-1">ℹ️ Maklumat Komisyen & Pengeluaran</p>
            <p>Setiap pengeluaran dikenakan <strong>caj pemprosesan RM1.00</strong>. Minimum pengeluaran: <strong>RM100.00</strong>. Komisyen platform <strong>20%</strong> telah ditolak secara automatik dari setiap jualan.</p>
          </div>
        </div>
      )}

      {/* Withdraw Button */}
      <Button onClick={() => setWithdrawOpen(true)} className="w-full h-14 rounded-2xl font-bold mb-5 gap-2" disabled={(wallet?.balance || 0) < 100}>
        <ArrowUpCircle className="w-5 h-5" /> Pengeluaran ke Bank
      </Button>

      {/* Transaction History */}
      <h3 className="text-sm font-bold text-foreground mb-3">Sejarah Transaksi</h3>
      {transactions.length === 0 ? (
        <div className="text-center py-10">
          <Clock className="w-10 h-10 text-muted mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Tiada transaksi lagi</p>
        </div>
      ) : (
        <div className="space-y-2">
          {transactions.map((tx) => (
            <div key={tx.id} className="bg-card rounded-xl border border-border p-3 flex items-center gap-3">
              {getTypeIcon(tx.type)}
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{tx.description || getTypeLabel(tx.type)}</p>
                <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              <span className={`text-sm font-bold ${Number(tx.amount) >= 0 ? "text-primary" : "text-destructive"}`}>
                {Number(tx.amount) >= 0 ? "+" : ""}RM{Math.abs(Number(tx.amount)).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Withdraw Dialog */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg">Pengeluaran ke Bank</DialogTitle>
            <DialogDescription className="text-sm">
              Masukkan jumlah yang ingin dikeluarkan. Baki semasa: <strong>RM{(wallet?.balance || 0).toFixed(2)}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-semibold text-foreground mb-1.5 block">Jumlah (RM)</label>
              <Input
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Contoh: 50"
                className="h-12 rounded-xl text-lg font-bold"
              />
            </div>

            <div className="bg-destructive/10 rounded-xl p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-xs text-destructive font-medium">
                Caj transaksi sebanyak <strong>RM1</strong> akan dikenakan bagi setiap pengeluaran.
              </p>
            </div>

            {withdrawAmount && parseFloat(withdrawAmount) > 1 && (
              <div className="bg-accent rounded-xl p-3 text-xs text-accent-foreground space-y-1">
                <div className="flex justify-between"><span>Jumlah:</span><span className="font-bold">RM{parseFloat(withdrawAmount).toFixed(2)}</span></div>
                <div className="flex justify-between"><span>Caj Transaksi:</span><span className="font-bold text-destructive">-RM1.00</span></div>
                <div className="border-t border-border pt-1 flex justify-between"><span className="font-bold">Bersih ke Bank:</span><span className="font-bold text-primary">RM{(parseFloat(withdrawAmount) - 1).toFixed(2)}</span></div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawOpen(false)} className="rounded-xl">Batal</Button>
            <Button onClick={handleWithdraw} disabled={withdrawing} className="rounded-xl font-bold gap-2">
              {withdrawing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUpCircle className="w-4 h-4" />}
              Sahkan Pengeluaran
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WalletPage;
