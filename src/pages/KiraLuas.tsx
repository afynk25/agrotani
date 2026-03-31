import { useState, useEffect, useCallback, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import { MapPin, Plus, Save, Trash2, Undo2, RotateCcw, Crosshair, Layers, Satellite, Loader2, Sprout, Droplets, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { detectStateFromCoords, calculateLocalRelong, analyzeCropNeeds, estimateMachineryCost, calculateZakat, CROP_OPTIONS, type StateUnitConfig } from "@/lib/gps-units";
import "leaflet/dist/leaflet.css";

// Spherical excess area calculation (Girard's theorem)
const toRad = (d: number) => (d * Math.PI) / 180;

const calculateSphericalArea = (coords: [number, number][]): number => {
  if (coords.length < 3) return 0;
  const R = 6371000;
  let area = 0;
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    const lat1 = toRad(coords[i][0]);
    const lat2 = toRad(coords[j][0]);
    const dLng = toRad(coords[j][1] - coords[i][1]);
    area += dLng * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs((area * R * R) / 2);
};

const haversineDistance = (a: [number, number], b: [number, number]): number => {
  const R = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};

const MIN_POINT_DISTANCE = 2;

const KiraLuas = () => {
  const { user } = useAuth();
  const [mode, setMode] = useState<"manual" | "map">("manual");
  const [panjang, setPanjang] = useState("");
  const [lebar, setLebar] = useState("");
  const [namaLot, setNamaLot] = useState("");
  const [points, setPoints] = useState<[number, number][]>([]);
  const [savedLots, setSavedLots] = useState<any[]>([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [mapLayer, setMapLayer] = useState<"satellite" | "street">("satellite");
  const [stateConfig, setStateConfig] = useState<StateUnitConfig | null>(null);
  const [selectedCrop, setSelectedCrop] = useState("padi");
  const [isRainFed, setIsRainFed] = useState(true);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polygonRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);

  // Manual calculation
  const luasMeter = (parseFloat(panjang) || 0) * (parseFloat(lebar) || 0);
  const hektar = luasMeter / 10000;
  const ekar = hektar * 2.471;

  // Map area calculation (spherical)
  const mapAreaM2 = calculateSphericalArea(points);
  const mapHektar = mapAreaM2 / 10000;
  const mapEkar = mapHektar * 2.471;

  const currentHektar = mode === "manual" ? hektar : mapHektar;
  const currentEkar = mode === "manual" ? ekar : mapEkar;
  const showResult = mode === "manual" ? luasMeter > 0 : points.length >= 3;

  // Dynamic relong based on detected state
  const localRelong = stateConfig ? calculateLocalRelong(currentEkar, stateConfig) : currentEkar;
  const relongLabel = stateConfig?.unitName || "Ekar (Acres)";

  // Crop analysis
  const cropAnalysis = analyzeCropNeeds(currentHektar, selectedCrop);
  const machineryCost = estimateMachineryCost(currentHektar);
  const zakatAmount = calculateZakat(cropAnalysis.estimatedYield, selectedCrop === "padi" ? 1200 : 800, isRainFed);

  // Auto-detect state from GPS
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const config = detectStateFromCoords(pos.coords.latitude, pos.coords.longitude);
        setStateConfig(config);
      },
      () => {},
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  // Also detect from map points
  useEffect(() => {
    if (points.length > 0) {
      const avgLat = points.reduce((s, p) => s + p[0], 0) / points.length;
      const avgLng = points.reduce((s, p) => s + p[1], 0) / points.length;
      const config = detectStateFromCoords(avgLat, avgLng);
      setStateConfig(config);
    }
  }, [points]);

  const vibrate = useCallback(() => {
    try { navigator.vibrate?.(30); } catch {}
  }, []);

  const getHighAccuracyPosition = useCallback(() => {
    setGpsLoading(true);
    const readings: { lat: number; lng: number; acc: number }[] = [];
    let count = 0;
    const target = 5;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        readings.push({ lat: pos.coords.latitude, lng: pos.coords.longitude, acc: pos.coords.accuracy });
        count++;
        if (count >= target) {
          navigator.geolocation.clearWatch(watchId);
          const avgLat = readings.reduce((s, r) => s + r.lat, 0) / readings.length;
          const avgLng = readings.reduce((s, r) => s + r.lng, 0) / readings.length;
          const avgAcc = readings.reduce((s, r) => s + r.acc, 0) / readings.length;
          setGpsAccuracy(Math.round(avgAcc));
          setGpsLoading(false);
          const config = detectStateFromCoords(avgLat, avgLng);
          setStateConfig(config);
          if (mapInstanceRef.current) mapInstanceRef.current.setView([avgLat, avgLng], 18);
          toast.success(`GPS tepat: ±${Math.round(avgAcc)}m • ${config.state}`);
        }
      },
      () => { setGpsLoading(false); toast.error("Gagal mendapatkan lokasi GPS"); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    setTimeout(() => {
      navigator.geolocation.clearWatch(watchId);
      if (readings.length > 0 && count < target) {
        const avgLat = readings.reduce((s, r) => s + r.lat, 0) / readings.length;
        const avgLng = readings.reduce((s, r) => s + r.lng, 0) / readings.length;
        setGpsLoading(false);
        if (mapInstanceRef.current) mapInstanceRef.current.setView([avgLat, avgLng], 18);
      } else if (count < target) { setGpsLoading(false); }
    }, 15000);
  }, []);

  // Load saved lots
  useEffect(() => {
    if (!user) return;
    supabase.from("tanah").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setSavedLots(data); });
  }, [user]);

  const switchLayer = useCallback(() => {
    if (!mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const newLayer = mapLayer === "satellite" ? "street" : "satellite";
    setMapLayer(newLayer);
    if (tileLayerRef.current) tileLayerRef.current.remove();
    tileLayerRef.current = L.tileLayer(
      newLayer === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      { attribution: newLayer === "satellite" ? "© Esri" : "© OpenStreetMap", maxZoom: 19 }
    ).addTo(mapInstanceRef.current);
  }, [mapLayer]);

  // Initialize Leaflet map
  useEffect(() => {
    if (mode !== "map" || !mapRef.current || mapInstanceRef.current) return;
    import("leaflet").then((L) => {
      leafletRef.current = L;
      const map = L.map(mapRef.current!, { center: [4.2, 103.4], zoom: 8, zoomControl: false, tapTolerance: 15 });
      tileLayerRef.current = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "© Esri", maxZoom: 19 }
      ).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);

      map.on("click", (e: any) => {
        const newPt: [number, number] = [e.latlng.lat, e.latlng.lng];
        setPoints((prev) => {
          if (prev.length > 0) {
            const lastPt = prev[prev.length - 1];
            if (haversineDistance(lastPt, newPt) < MIN_POINT_DISTANCE) return prev;
            if (prev.length >= 3 && haversineDistance(prev[0], newPt) < 5) return prev;
          }
          return [...prev, newPt];
        });
        vibrate();
      });

      mapInstanceRef.current = map;
      navigator.geolocation?.getCurrentPosition(
        (pos) => map.setView([pos.coords.latitude, pos.coords.longitude], 17),
        () => {},
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

    return () => {
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; leafletRef.current = null; }
    };
  }, [mode, vibrate]);

  // Update markers and polygon
  useEffect(() => {
    if (!mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (polygonRef.current) polygonRef.current.remove();

    points.forEach((pt, i) => {
      const numIcon = L.divIcon({
        className: "custom-pin",
        html: `<div style="width:${i === 0 ? 20 : 14}px;height:${i === 0 ? 20 : 14}px;background:${i === 0 ? 'hsl(45,90%,55%)' : 'hsl(142,55%,35%)'};border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>`,
        iconSize: [i === 0 ? 20 : 14, i === 0 ? 20 : 14],
        iconAnchor: [i === 0 ? 10 : 7, i === 0 ? 10 : 7],
      });
      const marker = L.marker(pt, { icon: numIcon, draggable: true }).addTo(mapInstanceRef.current);
      marker.on("dragend", (e: any) => {
        const nl = e.target.getLatLng();
        setPoints((prev) => { const u = [...prev]; u[i] = [nl.lat, nl.lng]; return u; });
        vibrate();
      });
      markersRef.current.push(marker);
    });

    if (points.length >= 3) {
      polygonRef.current = L.polygon(points, { color: "hsl(142, 55%, 45%)", weight: 3, fillColor: "hsl(142, 55%, 45%)", fillOpacity: 0.25, smoothFactor: 1.5 }).addTo(mapInstanceRef.current);
    } else if (points.length === 2) {
      polygonRef.current = L.polyline(points, { color: "hsl(142, 55%, 45%)", weight: 3, dashArray: "8 4" }).addTo(mapInstanceRef.current);
    }
  }, [points, vibrate]);

  const undoLastPoint = useCallback(() => { setPoints((p) => p.slice(0, -1)); vibrate(); }, [vibrate]);
  const resetPoints = useCallback(() => { setPoints([]); vibrate(); }, [vibrate]);

  const saveLot = async () => {
    if (!user || !namaLot.trim()) { toast.error("Sila masukkan nama lot"); return; }
    if (!showResult) { toast.error("Sila ukur keluasan terlebih dahulu"); return; }
    const { error } = await supabase.from("tanah").insert({
      user_id: user.id, nama_lot: namaLot.trim(), keluasan: currentHektar,
      koordinat: mode === "map" ? points : null,
    });
    if (error) { toast.error("Gagal menyimpan"); return; }
    toast.success("Lot berjaya disimpan!");
    setNamaLot(""); setPanjang(""); setLebar(""); setPoints([]);
    const { data } = await supabase.from("tanah").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (data) setSavedLots(data);
  };

  const deleteLot = async (id: string) => {
    await supabase.from("tanah").delete().eq("id", id);
    setSavedLots((prev) => prev.filter((l) => l.id !== id));
    toast.success("Lot dipadam");
  };

  const viewLotOnMap = (lot: any) => {
    if (!lot.koordinat || !Array.isArray(lot.koordinat) || lot.koordinat.length === 0) return;
    setMode("map");
    setTimeout(() => {
      setPoints(lot.koordinat as [number, number][]);
      if (mapInstanceRef.current && leafletRef.current) {
        const L = leafletRef.current;
        mapInstanceRef.current.fitBounds(L.latLngBounds(lot.koordinat), { padding: [30, 30] });
      }
    }, 500);
  };

  return (
    <div className="min-h-screen pb-20 px-4 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Luas Tanah" subtitle="Ukur keluasan sawah anda dengan ketepatan tinggi" />

      {/* State detection badge */}
      {stateConfig && (
        <div className="bg-accent border border-primary/20 rounded-2xl px-4 py-2.5 mb-4 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary shrink-0" />
          <div>
            <p className="text-xs font-bold text-foreground">📍 Unit dilaraskan automatik untuk lokasi {stateConfig.state}</p>
            <p className="text-[10px] text-muted-foreground">{stateConfig.description}</p>
          </div>
        </div>
      )}

      {/* Mode switcher */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button onClick={() => setMode("manual")} className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${mode === "manual" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
          📏 Kira Manual
        </button>
        <button onClick={() => setMode("map")} className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${mode === "map" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
          🛰️ Lukis Atas Peta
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
          <div className="relative">
            <div ref={mapRef} className="w-full h-80 rounded-2xl overflow-hidden border-2 border-primary/30 z-0" />
            <button onClick={switchLayer} className="absolute top-3 right-3 z-[1000] bg-card/90 backdrop-blur-sm rounded-xl p-2.5 shadow-lg border border-border">
              <Layers className="w-5 h-5 text-foreground" />
            </button>
            {gpsAccuracy !== null && (
              <div className="absolute top-3 left-3 z-[1000] bg-primary/90 text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-full">
                GPS ±{gpsAccuracy}m
              </div>
            )}
            {points.length >= 3 && (
              <div className="absolute bottom-3 left-3 right-3 z-[1000] bg-card/95 backdrop-blur-sm rounded-xl px-4 py-2.5 shadow-lg border border-border">
                <div className="flex justify-between items-center">
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">Hektar</p>
                    <p className="text-sm font-extrabold text-primary">{mapHektar.toFixed(4)}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">Ekar</p>
                    <p className="text-sm font-bold text-foreground">{mapEkar.toFixed(4)}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">{stateConfig?.unitName || "Relong"}</p>
                    <p className="text-sm font-bold text-foreground">{calculateLocalRelong(mapEkar, stateConfig || { state: "Malaysia", unitName: "Ekar", relongRatio: 1, description: "" }).toFixed(4)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2">
            <Button onClick={getHighAccuracyPosition} variant="outline" disabled={gpsLoading} className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1">
              <Crosshair className={`w-5 h-5 ${gpsLoading ? "animate-spin" : ""}`} />
              {gpsLoading ? "..." : "GPS"}
            </Button>
            <Button onClick={undoLastPoint} variant="outline" disabled={points.length === 0} className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1">
              <Undo2 className="w-5 h-5" /> Undo
            </Button>
            <Button onClick={resetPoints} variant="outline" disabled={points.length === 0} className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1">
              <RotateCcw className="w-5 h-5" /> Reset
            </Button>
            <Button onClick={switchLayer} variant="outline" className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1">
              <Layers className="w-5 h-5" /> {mapLayer === "satellite" ? "Peta" : "Satelit"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground px-1">{points.length} titik ditanda • Tap peta untuk tambah • Seret pin untuk adjust</p>
        </div>
      )}

      {/* RESULTS */}
      {showResult && (
        <div className="bg-accent rounded-2xl p-5 space-y-3 mt-4">
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="w-5 h-5 text-accent-foreground" />
            <span className="font-bold text-accent-foreground">Keputusan Keluasan</span>
          </div>
          {mode === "manual" && (
            <div className="flex justify-between">
              <span className="text-muted-foreground text-sm">Meter Persegi</span>
              <span className="font-extrabold text-foreground">{luasMeter.toLocaleString()} m²</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Hektar</span>
            <span className="font-extrabold text-primary text-lg">{currentHektar.toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Ekar</span>
            <span className="font-bold text-foreground">{currentEkar.toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">{relongLabel}</span>
            <span className="font-bold text-foreground">{localRelong.toFixed(4)}</span>
          </div>

          {/* Save */}
          <div className="pt-3 border-t border-border space-y-3">
            <Input placeholder="Nama lot (cth: Lot Belakang Rumah)" value={namaLot} onChange={(e) => setNamaLot(e.target.value)} className="h-11 rounded-xl" />
            <Button onClick={saveLot} className="w-full h-12 rounded-2xl gap-2 font-bold">
              <Save className="w-4 h-4" /> Simpan Lot
            </Button>
          </div>
        </div>
      )}

      {/* ANALISA KEPERLUAN */}
      {showResult && currentHektar > 0 && (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-4 mt-4">
          <div className="flex items-center gap-2">
            <Sprout className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground">Analisa Keperluan</span>
          </div>

          {/* Crop selector */}
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">Jenis Tanaman</label>
            <div className="flex flex-wrap gap-2">
              {CROP_OPTIONS.map((c) => (
                <button key={c.value} onClick={() => setSelectedCrop(c.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${selectedCrop === c.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Analysis results */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-accent rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground font-medium">🌱 Benih / Anak Benih</p>
              <p className="text-lg font-extrabold text-foreground">{cropAnalysis.seedlings.toLocaleString()}</p>
            </div>
            <div className="bg-accent rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground font-medium">🧪 Baja (beg 50kg)</p>
              <p className="text-lg font-extrabold text-foreground">{cropAnalysis.fertilizerBags}</p>
            </div>
            <div className="bg-accent rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground font-medium">📦 Anggaran Hasil</p>
              <p className="text-lg font-extrabold text-primary">{cropAnalysis.estimatedYield} tan</p>
            </div>
            <div className="bg-accent rounded-xl p-3">
              <p className="text-[10px] text-muted-foreground font-medium">💰 Anggaran Pendapatan</p>
              <p className="text-lg font-extrabold text-foreground">RM {cropAnalysis.estimatedRevenue.toLocaleString()}</p>
            </div>
          </div>

          {/* Zakat & Machinery */}
          <div className="border-t border-border pt-3 space-y-2">
            <div className="flex items-center gap-2 mb-2">
              <Droplets className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground">Zakat & Jentera</span>
            </div>
            <div className="flex gap-2 mb-2">
              <button onClick={() => setIsRainFed(true)} className={`px-3 py-1 rounded-full text-xs font-bold ${isRainFed ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                🌧️ Hujan (10%)
              </button>
              <button onClick={() => setIsRainFed(false)} className={`px-3 py-1 rounded-full text-xs font-bold ${!isRainFed ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                💧 Saliran (5%)
              </button>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Zakat Pertanian</span>
              <span className="font-bold text-foreground">RM {zakatAmount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Kos Bajak (anggaran)</span>
              <span className="font-bold text-foreground">RM {machineryCost.bajak.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Kos Tuai (anggaran)</span>
              <span className="font-bold text-foreground">RM {machineryCost.tuai.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-sm pt-1 border-t border-border">
              <span className="text-muted-foreground font-semibold">Jumlah Jentera</span>
              <span className="font-extrabold text-primary">RM {machineryCost.total.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Saved lots */}
      {savedLots.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-bold text-foreground mb-3">Lot Tersimpan</h3>
          <div className="space-y-2">
            {savedLots.map((lot) => (
              <div key={lot.id} className="bg-card border border-border rounded-2xl p-4">
                <div className="flex justify-between items-center">
                  <button onClick={() => viewLotOnMap(lot)} className="text-left flex-1">
                    <p className="font-semibold text-sm text-foreground">{lot.nama_lot}</p>
                    <p className="text-xs text-muted-foreground">
                      {Number(lot.keluasan).toFixed(4)} hektar
                      {lot.koordinat ? " • 🛰️ GPS" : " • 📏 Manual"}
                    </p>
                  </button>
                  <div className="flex items-center gap-2 ml-2">
                    {lot.koordinat && (
                      <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs gap-1"
                        onClick={async () => {
                          const coords = Array.isArray(lot.koordinat) ? lot.koordinat : [];
                          if (coords.length < 3) { toast.error("Perlu sekurang-kurangnya 3 titik"); return; }
                          toast.info("Mengimbas NDVI...");
                          try {
                            const { data, error } = await supabase.functions.invoke("get-ndvi-data", { body: { tanah_id: lot.id, koordinat: coords } });
                            if (error) throw error;
                            toast.success(`NDVI: ${data.summary.overall_status} (purata ${data.summary.avg_ndvi})`);
                          } catch { toast.error("Gagal imbas NDVI"); }
                        }}>
                        <Satellite className="w-3 h-3" /> NDVI
                      </Button>
                    )}
                    <button onClick={() => deleteLot(lot.id)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default KiraLuas;
