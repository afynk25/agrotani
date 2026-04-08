import { useState, useEffect } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import {
  Truck, Wrench, Tractor, Phone, MessageSquare, Star,
  MapPin, Clock, Search, Plus, AlertTriangle, Navigation
} from "lucide-react";

// Categories
const CATEGORIES = [
  { id: "lori", label: "Sewa Lori", icon: Truck, color: "text-blue-500" },
  { id: "jentera", label: "Jentera Berat", icon: Tractor, color: "text-amber-500" },
  { id: "servis-kebun", label: "Servis Kebun", icon: Wrench, color: "text-emerald-500" },
  { id: "lori-hasil", label: "Lori Hasil", icon: Truck, color: "text-primary" },
];

// Sample providers (in production these would come from DB)
const SAMPLE_PROVIDERS = [
  { id: "1", nama: "Abang Mat Lori", kategori: "lori", plat: "PTK 3456", jenis_kenderaan: "Lori 3 Tan", harga: "RM150/trip", rating: 4.8, jarak_km: 5, telefon: "0124567890", negeri: "Kedah", bio: "Lori bersih, pemandu berpengalaman 15 tahun", reviews: 23 },
  { id: "2", nama: "Pak Daud JCB", kategori: "jentera", plat: "KDH 7890", jenis_kenderaan: "JCB Excavator", harga: "RM200/jam", rating: 4.5, jarak_km: 12, telefon: "0137654321", negeri: "Kedah", bio: "Servis korek parit & ratakan tanah", reviews: 15 },
  { id: "3", nama: "Cik Lina Garden Care", kategori: "servis-kebun", plat: "-", jenis_kenderaan: "Potong Rumput / Tebas", harga: "RM80/ekar", rating: 4.9, jarak_km: 3, telefon: "0199876543", negeri: "Perak", bio: "Potong rumput, tebas lalang, racun rumpai", reviews: 31 },
  { id: "4", nama: "Along Lori Sawit", kategori: "lori-hasil", plat: "PRK 1122", jenis_kenderaan: "Lori 5 Tan (Sawit/Padi)", harga: "RM180/trip", rating: 4.6, jarak_km: 8, telefon: "0161234567", negeri: "Perak", bio: "Hantar hasil ke kilang/ramp sawit & padi", reviews: 19 },
  { id: "5", nama: "Rizal Transport", kategori: "lori", plat: "SEL 9988", jenis_kenderaan: "Lori 1 Tan", harga: "RM100/trip", rating: 4.3, jarak_km: 15, telefon: "0145556677", negeri: "Selangor", bio: "Lori kecil untuk angkut baja & benih", reviews: 8 },
  { id: "6", nama: "Wak Zul Tractor", kategori: "jentera", plat: "KTN 5566", jenis_kenderaan: "Traktor Bajak", harga: "RM150/ekar", rating: 4.7, jarak_km: 6, telefon: "0178889900", negeri: "Kelantan", bio: "Bajak sawah & kebun kecil. Cermat & cepat.", reviews: 27 },
];

// SOS Backhaul posts
const SAMPLE_SOS = [
  { id: "s1", nama: "Abang Mat Lori", plat: "PTK 3456", dari: "Kilang Padi Kuala Muda", ke: "Semanggol", masa: "3:00 PM hari ini", harga: "RM50 (murah!)", telefon: "0124567890" },
  { id: "s2", nama: "Along Lori Sawit", plat: "PRK 1122", dari: "Ramp Sawit Slim River", ke: "Bagan Serai", masa: "5:00 PM esok", harga: "RM70", telefon: "0161234567" },
];

const KampungLogistik = () => {
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState("lori");
  const [search, setSearch] = useState("");
  const [radius, setRadius] = useState("30");
  const [showQuote, setShowQuote] = useState(false);
  const [quoteData, setQuoteData] = useState({ item: "", dari: "", ke: "", nota: "" });

  const providers = SAMPLE_PROVIDERS.filter(p => {
    if (p.kategori !== activeCategory) return false;
    if (Number(radius) > 0 && p.jarak_km > Number(radius)) return false;
    if (search && !p.nama.toLowerCase().includes(search.toLowerCase()) && !p.negeri.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleWhatsApp = (telefon: string, nama: string) => {
    const text = `Assalamualaikum ${nama}, saya ingin tanya tentang servis logistik. Boleh bagi harga?`;
    window.open(`https://wa.me/6${telefon}?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleCall = (telefon: string) => {
    window.open(`tel:+6${telefon}`);
  };

  const submitQuote = () => {
    if (!quoteData.item || !quoteData.dari || !quoteData.ke) {
      toast.error("Sila isi semua maklumat");
      return;
    }
    toast.success("Permintaan sebut harga dihantar! Penyedia akan hubungi anda.");
    setShowQuote(false);
    setQuoteData({ item: "", dari: "", ke: "", nota: "" });
  };

  return (
    <div className="min-h-screen pb-24 px-4 pt-6 max-w-lg mx-auto">
      <PageHeader title="Logistik Kampung" subtitle="Sewa lori, jentera & servis kebun" />

      {/* Category Icons */}
      <div className="grid grid-cols-4 gap-2 mb-5">
        {CATEGORIES.map(c => (
          <button
            key={c.id}
            onClick={() => setActiveCategory(c.id)}
            className={`flex flex-col items-center gap-1 p-3 rounded-2xl border transition-all ${
              activeCategory === c.id
                ? "bg-primary/10 border-primary"
                : "bg-card border-border hover:bg-accent"
            }`}
          >
            <c.icon className={`w-6 h-6 ${activeCategory === c.id ? "text-primary" : c.color}`} />
            <span className="text-[10px] font-bold text-foreground text-center leading-tight">{c.label}</span>
          </button>
        ))}
      </div>

      <Tabs defaultValue="senarai">
        <TabsList className="w-full grid grid-cols-3 mb-4">
          <TabsTrigger value="senarai" className="text-xs">Senarai</TabsTrigger>
          <TabsTrigger value="sos" className="text-xs">🆘 SOS Lori</TabsTrigger>
          <TabsTrigger value="quote" className="text-xs">Sebut Harga</TabsTrigger>
        </TabsList>

        <TabsContent value="senarai">
          {/* Filters */}
          <div className="flex gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Cari nama / negeri..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-10 rounded-xl" />
            </div>
            <Select value={radius} onValueChange={setRadius}>
              <SelectTrigger className="w-28 h-10 rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="10">0-10km</SelectItem>
                <SelectItem value="30">0-30km</SelectItem>
                <SelectItem value="50">0-50km</SelectItem>
                <SelectItem value="100">0-100km</SelectItem>
                <SelectItem value="0">Semua</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Provider List */}
          <div className="space-y-3">
            {providers.map(p => (
              <Card key={p.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-sm text-foreground">{p.nama}</h3>
                        <Badge variant="outline" className="text-[10px]">{p.plat}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{p.jenis_kenderaan}</p>
                      <p className="text-xs text-muted-foreground mt-1">{p.bio}</p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-sm font-extrabold text-primary">{p.harga}</p>
                      <div className="flex items-center gap-1 justify-end mt-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span className="text-xs font-bold text-foreground">{p.rating}</span>
                        <span className="text-[10px] text-muted-foreground">({p.reviews})</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.jarak_km}km</span>
                    <span className="flex items-center gap-1"><Navigation className="w-3 h-3" />{p.negeri}</span>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-9 rounded-xl text-xs gap-1"
                      onClick={() => handleCall(p.telefon)}
                    >
                      <Phone className="w-3.5 h-3.5" /> Hubungi
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 h-9 rounded-xl text-xs gap-1 bg-[hsl(142,70%,40%)] hover:bg-[hsl(142,70%,35%)]"
                      onClick={() => handleWhatsApp(p.telefon, p.nama)}
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            {providers.length === 0 && (
              <div className="text-center py-8">
                <Truck className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Tiada penyedia dalam radius ini.</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="sos">
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-2xl p-4 mb-4 border border-amber-200 dark:border-amber-800">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h3 className="font-bold text-sm text-foreground">SOS Lori Kosong (Backhaul)</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Pemandu lori yang nak balik kosong tawarkan harga murah. Jimat kos angkutan!
            </p>
          </div>

          <div className="space-y-3">
            {SAMPLE_SOS.map(s => (
              <Card key={s.id} className="border-l-4 border-l-amber-500">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-bold text-sm text-foreground">{s.nama}</h3>
                      <Badge variant="outline" className="text-[10px] mt-1">{s.plat}</Badge>
                    </div>
                    <p className="text-sm font-extrabold text-primary">{s.harga}</p>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1 mb-3">
                    <p>📍 Dari: <span className="text-foreground font-medium">{s.dari}</span></p>
                    <p>🏁 Ke: <span className="text-foreground font-medium">{s.ke}</span></p>
                    <p>🕒 <span className="text-foreground font-medium">{s.masa}</span></p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1 h-9 rounded-xl text-xs" onClick={() => handleCall(s.telefon)}>
                      <Phone className="w-3.5 h-3.5 mr-1" /> Hubungi
                    </Button>
                    <Button size="sm" className="flex-1 h-9 rounded-xl text-xs bg-[hsl(142,70%,40%)] hover:bg-[hsl(142,70%,35%)]" onClick={() => handleWhatsApp(s.telefon, s.nama)}>
                      <MessageSquare className="w-3.5 h-3.5 mr-1" /> WhatsApp
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="quote">
          <Card>
            <CardContent className="p-5 space-y-4">
              <h3 className="font-bold text-sm text-foreground">📝 Minta Sebut Harga</h3>
              <p className="text-xs text-muted-foreground">Isi maklumat di bawah. Penyedia terdekat akan hubungi anda.</p>

              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Apa yang hendak diangkut?</label>
                <Input
                  placeholder="cth: 5 tan padi, baja 20 beg, anak pokok durian"
                  value={quoteData.item}
                  onChange={e => setQuoteData(d => ({ ...d, item: e.target.value }))}
                  className="rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Dari mana?</label>
                  <Input
                    placeholder="cth: Sawah Semanggol"
                    value={quoteData.dari}
                    onChange={e => setQuoteData(d => ({ ...d, dari: e.target.value }))}
                    className="rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Ke mana?</label>
                  <Input
                    placeholder="cth: Kilang BERNAS"
                    value={quoteData.ke}
                    onChange={e => setQuoteData(d => ({ ...d, ke: e.target.value }))}
                    className="rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Nota tambahan</label>
                <Textarea
                  placeholder="cth: Perlu lori bumbung, barang fragile..."
                  value={quoteData.nota}
                  onChange={e => setQuoteData(d => ({ ...d, nota: e.target.value }))}
                  rows={2}
                  className="rounded-xl"
                />
              </div>
              <Button onClick={submitQuote} className="w-full h-12 rounded-2xl font-bold">
                Hantar Permintaan
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default KampungLogistik;
