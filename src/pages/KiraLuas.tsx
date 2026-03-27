import { useState, useEffect, useCallback, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import { MapPin, Plus, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import "leaflet/dist/leaflet.css";

// Area calculation from polygon coordinates using Shoelace formula
const calculateArea = (coords: [number, number][]): number => {
  if (coords.length < 3) return 0;
  const R = 6371000; // Earth radius in meters
  let area = 0;
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    const lat1 = (coords[i][0] * Math.PI) / 180;
    const lat2 = (coords[j][0] * Math.PI) / 180;
    const lng1 = (coords[i][1] * Math.PI) / 180;
    const lng2 = (coords[j][1] * Math.PI) / 180;
    area += (lng2 - lng1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  area = Math.abs((area * R * R) / 2);
  return area;
};

const KiraLuas = () => {
  const { user } = useAuth();
  const [mode, setMode] = useState<"manual" | "map">("manual");
  const [panjang, setPanjang] = useState("");
  const [lebar, setLebar] = useState("");
  const [namaLot, setNamaLot] = useState("");
  const [points, setPoints] = useState<[number, number][]>([]);
  const [savedLots, setSavedLots] = useState<any[]>([]);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polygonRef = useRef<any>(null);

  // Manual calculation
  const luasMeter = (parseFloat(panjang) || 0) * (parseFloat(lebar) || 0);
  const hektar = luasMeter / 10000;
  const ekar = hektar * 2.471;
  const relong = hektar * 1.3378;

  // Map area calculation
  const mapAreaM2 = calculateArea(points);
  const mapHektar = mapAreaM2 / 10000;
  const mapEkar = mapHektar * 2.471;
  const mapRelong = mapHektar * 1.3378;

  const currentKeluasan = mode === "manual" ? hektar : mapHektar;
  const showResult = mode === "manual" ? luasMeter > 0 : points.length >= 3;

  // Load saved lots
  useEffect(() => {
    if (!user) return;
    supabase
      .from("tanah")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setSavedLots(data);
      });
  }, [user]);

  // Initialize Leaflet map
  useEffect(() => {
    if (mode !== "map" || !mapRef.current || mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      const map = L.map(mapRef.current!, {
        center: [4.2, 103.4], // Center of Peninsular Malaysia
        zoom: 8,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
      }).addTo(map);

      // Fix icon paths
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      });

      map.on("click", (e: any) => {
        const pt: [number, number] = [e.latlng.lat, e.latlng.lng];
        setPoints((prev) => [...prev, pt]);
      });

      mapInstanceRef.current = map;

      // Try to get user location
      navigator.geolocation?.getCurrentPosition(
        (pos) => map.setView([pos.coords.latitude, pos.coords.longitude], 15),
        () => {} // fail silently
      );
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mode]);

  // Update markers and polygon when points change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      // Clear old markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (polygonRef.current) polygonRef.current.remove();

      // Add new markers
      points.forEach((pt) => {
        const marker = L.marker(pt).addTo(mapInstanceRef.current);
        markersRef.current.push(marker);
      });

      // Draw polygon
      if (points.length >= 3) {
        polygonRef.current = L.polygon(points, {
          color: "hsl(142, 55%, 35%)",
          fillOpacity: 0.3,
        }).addTo(mapInstanceRef.current);
      }
    });
  }, [points]);

  const saveLot = async () => {
    if (!user || !namaLot.trim()) {
      toast.error("Sila masukkan nama lot");
      return;
    }
    if (!showResult) {
      toast.error("Sila ukur keluasan terlebih dahulu");
      return;
    }

    const { error } = await supabase.from("tanah").insert({
      user_id: user.id,
      nama_lot: namaLot.trim(),
      keluasan: currentKeluasan,
      koordinat: mode === "map" ? points : null,
    });

    if (error) {
      toast.error("Gagal menyimpan");
      return;
    }

    toast.success("Lot berjaya disimpan!");
    setNamaLot("");
    setPanjang("");
    setLebar("");
    setPoints([]);

    // Reload
    const { data } = await supabase.from("tanah").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (data) setSavedLots(data);
  };

  const deleteLot = async (id: string) => {
    await supabase.from("tanah").delete().eq("id", id);
    setSavedLots((prev) => prev.filter((l) => l.id !== id));
    toast.success("Lot dipadam");
  };

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Luas Tanah" subtitle="Ukur keluasan sawah anda" />

      {/* Mode switcher */}
      <div className="grid grid-cols-2 gap-2 mb-5">
        <button
          onClick={() => setMode("manual")}
          className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${
            mode === "manual" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"
          }`}
        >
          Kira Manual
        </button>
        <button
          onClick={() => setMode("map")}
          className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${
            mode === "map" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"
          }`}
        >
          Lukis Atas Peta
        </button>
      </div>

      {mode === "manual" ? (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Panjang (meter)</label>
            <Input type="number" placeholder="Contoh: 100" value={panjang} onChange={(e) => setPanjang(e.target.value)} className="h-12 rounded-xl text-base" />
          </div>
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Lebar (meter)</label>
            <Input type="number" placeholder="Contoh: 50" value={lebar} onChange={(e) => setLebar(e.target.value)} className="h-12 rounded-xl text-base" />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div ref={mapRef} className="w-full h-64 rounded-2xl overflow-hidden border border-border z-0" />
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{points.length} titik ditanda. Tap peta untuk tambah.</p>
            {points.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => setPoints([])} className="rounded-xl text-xs gap-1">
                <Trash2 className="w-3 h-3" /> Reset
              </Button>
            )}
          </div>
        </div>
      )}

      {showResult && (
        <div className="bg-accent rounded-2xl p-5 space-y-3 mt-4">
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="w-5 h-5 text-accent-foreground" />
            <span className="font-bold text-accent-foreground">Keputusan</span>
          </div>
          {mode === "manual" && (
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Meter Persegi</span>
              <span className="font-extrabold text-foreground">{luasMeter.toLocaleString()} m²</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Hektar</span>
            <span className="font-extrabold text-primary">{(mode === "manual" ? hektar : mapHektar).toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Ekar</span>
            <span className="font-bold text-foreground">{(mode === "manual" ? ekar : mapEkar).toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Relong</span>
            <span className="font-bold text-foreground">{(mode === "manual" ? relong : mapRelong).toFixed(4)}</span>
          </div>

          {/* Save */}
          <div className="pt-3 border-t border-border space-y-3">
            <Input
              placeholder="Nama lot (cth: Lot Belakang Rumah)"
              value={namaLot}
              onChange={(e) => setNamaLot(e.target.value)}
              className="h-11 rounded-xl"
            />
            <Button onClick={saveLot} className="w-full h-12 rounded-2xl gap-2 font-bold">
              <Save className="w-4 h-4" /> Simpan Lot
            </Button>
          </div>
        </div>
      )}

      {/* Saved lots */}
      {savedLots.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-bold text-foreground mb-3">Lot Tersimpan</h3>
          <div className="space-y-2">
            {savedLots.map((lot) => (
              <div key={lot.id} className="bg-card border border-border rounded-2xl p-4 flex justify-between items-center">
                <div>
                  <p className="font-semibold text-sm text-foreground">{lot.nama_lot}</p>
                  <p className="text-xs text-muted-foreground">{Number(lot.keluasan).toFixed(4)} hektar</p>
                </div>
                <button onClick={() => deleteLot(lot.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default KiraLuas;
