import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, TrendingUp, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface AffiliateRow {
  user_id: string;
  referral_code: string;
  total_earning: number;
  total_withdrawn: number;
  created_at: string;
  nama?: string;
  referralCount: number;
  activeCount: number;
}

export const AdminAffiliateOverview = () => {
  const [affiliates, setAffiliates] = useState<AffiliateRow[]>([]);
  const [search, setSearch] = useState("");
  const [totals, setTotals] = useState({ totalAffiliates: 0, totalReferrals: 0, totalPaid: 0, totalPending: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [affRes, refRes, comRes, profileRes, purchaseRes] = await Promise.all([
      supabase.from("affiliate").select("*").order("total_earning", { ascending: false }),
      supabase.from("referrals").select("referrer_id, referred_user_id"),
      supabase.from("commissions").select("user_id, amount, status"),
      supabase.from("profiles").select("user_id, nama"),
      supabase.from("purchases").select("user_id, is_active"),
    ]);

    const profiles = profileRes.data || [];
    const nameMap: Record<string, string> = {};
    profiles.forEach(p => { nameMap[p.user_id] = p.nama; });

    const referrals = refRes.data || [];
    const purchases = purchaseRes.data || [];
    const activeUsers = new Set(purchases.filter(p => p.is_active).map(p => p.user_id));

    // Count referrals per affiliate
    const refCountMap: Record<string, string[]> = {};
    referrals.forEach(r => {
      if (!refCountMap[r.referrer_id]) refCountMap[r.referrer_id] = [];
      refCountMap[r.referrer_id].push(r.referred_user_id);
    });

    const commissions = comRes.data || [];
    const totalPaid = commissions.filter(c => c.status === "paid").reduce((s, c) => s + Number(c.amount), 0);
    const totalPending = commissions.filter(c => c.status === "pending").reduce((s, c) => s + Number(c.amount), 0);

    const mapped = (affRes.data || []).map(a => {
      const refs = refCountMap[a.user_id] || [];
      return {
        ...a,
        nama: nameMap[a.user_id] || "—",
        referralCount: refs.length,
        activeCount: refs.filter(uid => activeUsers.has(uid)).length,
      };
    });

    setAffiliates(mapped);
    setTotals({
      totalAffiliates: mapped.length,
      totalReferrals: referrals.length,
      totalPaid: Math.round(totalPaid),
      totalPending: Math.round(totalPending),
    });
    setLoading(false);
  };

  const filtered = affiliates.filter(a =>
    (a.nama || "").toLowerCase().includes(search.toLowerCase()) ||
    a.referral_code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Users className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">Rangkaian Affiliate</h2>
          <p className="text-xs text-muted-foreground">Pantau prestasi duta & komisyen</p>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Jumlah Duta", value: totals.totalAffiliates, icon: Users, color: "text-primary" },
          { label: "Jumlah Rujukan", value: totals.totalReferrals, icon: TrendingUp, color: "text-emerald-500" },
          { label: "Komisyen Dibayar", value: `RM${totals.totalPaid}`, icon: DollarSign, color: "text-amber-500" },
          { label: "Komisyen Pending", value: `RM${totals.totalPending}`, icon: DollarSign, color: "text-muted-foreground" },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-3 flex flex-col items-center text-center gap-1">
              <s.icon className={`w-5 h-5 ${s.color}`} />
              <p className="text-lg font-extrabold text-foreground">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Senarai Affiliate ({filtered.length})</CardTitle>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Cari nama atau kod..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>Kod</TableHead>
                    <TableHead className="text-right">Rujukan</TableHead>
                    <TableHead className="text-right">Aktif</TableHead>
                    <TableHead className="text-right">T1 (RM4)</TableHead>
                    <TableHead className="text-right">T2 (RM1)</TableHead>
                    <TableHead className="text-right">Jumlah</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(a => (
                    <TableRow key={a.user_id}>
                      <TableCell className="font-medium">{a.nama}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{a.referral_code}</Badge></TableCell>
                      <TableCell className="text-right">{a.referralCount}</TableCell>
                      <TableCell className="text-right">
                        <Badge className={a.activeCount > 0 ? "bg-primary/10 text-primary" : ""} variant="secondary">
                          {a.activeCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold text-primary">RM{(a.activeCount * 4).toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium text-muted-foreground">RM{(Math.max(0, a.referralCount - a.activeCount) * 1).toFixed(2)}</TableCell>
                      <TableCell className="text-right font-bold text-primary">RM{Number(a.total_earning).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {filtered.length === 0 && (
                <p className="text-center text-muted-foreground py-6 text-sm">Tiada data affiliate.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
