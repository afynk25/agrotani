import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

interface UserProfile {
  user_id: string;
  nama: string;
  negeri: string;
  jenis_tanaman: string;
  created_at: string;
}

export const AdminUserManagement = () => {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [purchases, setPurchases] = useState<Record<string, { is_active: boolean; expires_at: string }>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [profileRes, purchaseRes] = await Promise.all([
        supabase.from("profiles").select("user_id, nama, negeri, jenis_tanaman, created_at").order("created_at", { ascending: false }),
        supabase.from("purchases").select("user_id, is_active, expires_at").eq("is_active", true),
      ]);
      setProfiles(profileRes.data || []);
      const pMap: Record<string, { is_active: boolean; expires_at: string }> = {};
      (purchaseRes.data || []).forEach((p) => { pMap[p.user_id] = p; });
      setPurchases(pMap);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = profiles.filter(
    (p) => p.nama.toLowerCase().includes(search.toLowerCase()) || p.negeri.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Users className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-bold text-foreground">Pengurusan Pengguna</h2>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Senarai Pengguna ({filtered.length})</CardTitle>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Cari nama atau negeri..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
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
                    <TableHead>Negeri</TableHead>
                    <TableHead>Tanaman</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Daftar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((p) => (
                    <TableRow key={p.user_id}>
                      <TableCell className="font-medium">{p.nama || "—"}</TableCell>
                      <TableCell>{p.negeri || "—"}</TableCell>
                      <TableCell>{p.jenis_tanaman}</TableCell>
                      <TableCell>
                        {purchases[p.user_id] ? (
                          <Badge className="bg-primary/10 text-primary">Pro</Badge>
                        ) : (
                          <Badge variant="secondary">Free</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(p.created_at).toLocaleDateString("ms-MY")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
