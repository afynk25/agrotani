import { useState, useEffect, useCallback, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import { MapPin, Plus, Save, Trash2, Undo2, RotateCcw, Crosshair, Layers, Satellite, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import "leaflet/dist/leaflet.css";

// Spherical excess area calculation (Girard's theorem) - accurate for earth curvature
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

// Minimum distance between two points to avoid duplicates (meters)
const haversineDistance = (a: [number, number], b: [number, number]): number => {
  const R = 6371000;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};

const MIN_POINT_DISTANCE = 2; // meters - magnetic snapping threshold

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
  const relong = hektar * 1.3378;

  // Map area calculation (spherical)
  const mapAreaM2 = calculateSphericalArea(points);
  const mapHektar = mapAreaM2 / 10000;
  const mapEkar = mapHektar * 2.471;
  const mapRelong = mapHektar * 1.3378;

  const currentKeluasan = mode === "manual" ? hektar : mapHektar;
  const showResult = mode === "manual" ? luasMeter > 0 : points.length >= 3;

  // Vibration feedback
  const vibrate = useCallback(() => {
    try { navigator.vibrate?.(30); } catch {}
  }, []);

  // High-accuracy GPS with 5-point averaging
  const getHighAccuracyPosition = useCallback(() => {
    setGpsLoading(true);
    const readings: { lat: number; lng: number; acc: number }[] = [];
    let count = 0;
    const target = 5;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        readings.push({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          acc: pos.coords.accuracy,
        });
        count++;
        if (count >= target) {
          navigator.geolocation.clearWatch(watchId);
          const avgLat = readings.reduce((s, r) => s + r.lat, 0) / readings.length;
          const avgLng = readings.reduce((s, r) => s + r.lng, 0) / readings.length;
          const avgAcc = readings.reduce((s, r) => s + r.acc, 0) / readings.length;
          setGpsAccuracy(Math.round(avgAcc));
          setGpsLoading(false);

          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([avgLat, avgLng], 18);
          }
          toast.success(`GPS tepat: ±${Math.round(avgAcc)}m`);
        }
      },
      (err) => {
        setGpsLoading(false);
        toast.error("Gagal mendapatkan lokasi GPS");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // Safety timeout
    setTimeout(() => {
      navigator.geolocation.clearWatch(watchId);
      if (readings.length > 0 && count < target) {
        const avgLat = readings.reduce((s, r) => s + r.lat, 0) / readings.length;
        const avgLng = readings.reduce((s, r) => s + r.lng, 0) / readings.length;
        setGpsLoading(false);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([avgLat, avgLng], 18);
        }
        toast.info(`GPS: ${readings.length} bacaan sahaja`);
      } else if (count < target) {
        setGpsLoading(false);
      }
    }, 15000);
  }, []);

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

  // Switch tile layer
  const switchLayer = useCallback(() => {
    if (!mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const newLayer = mapLayer === "satellite" ? "street" : "satellite";
    setMapLayer(newLayer);

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    if (newLayer === "satellite") {
      tileLayerRef.current = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "© Esri", maxZoom: 19 }
      ).addTo(mapInstanceRef.current);
    } else {
      tileLayerRef.current = L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        { attribution: "© OpenStreetMap", maxZoom: 19 }
      ).addTo(mapInstanceRef.current);
    }
  }, [mapLayer]);

  // Initialize Leaflet map
  useEffect(() => {
    if (mode !== "map" || !mapRef.current || mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      leafletRef.current = L;

      const map = L.map(mapRef.current!, {
        center: [4.2, 103.4],
        zoom: 8,
        zoomControl: false,
        tapTolerance: 15,
      });

      // Satellite tiles by default (Esri World Imagery - high res, free)
      tileLayerRef.current = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "© Esri", maxZoom: 19 }
      ).addTo(map);

      // Zoom control bottom-right
      L.control.zoom({ position: "bottomright" }).addTo(map);

      // Custom pin icon
      const pinIcon = L.divIcon({
        className: "custom-pin",
        html: `<div style="width:14px;height:14px;background:hsl(142,55%,35%);border:3px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      map.on("click", (e: any) => {
        const newPt: [number, number] = [e.latlng.lat, e.latlng.lng];

        // Magnetic snapping - avoid duplicate points within threshold
        setPoints((prev) => {
          if (prev.length > 0) {
            const lastPt = prev[prev.length - 1];
            if (haversineDistance(lastPt, newPt) < MIN_POINT_DISTANCE) {
              return prev; // Skip too-close point
            }
            // Snap to first point if close enough (to close polygon)
            if (prev.length >= 3 && haversineDistance(prev[0], newPt) < 5) {
              return prev; // Polygon already closed visually
            }
          }
          return [...prev, newPt];
        });

        vibrate();
      });

      mapInstanceRef.current = map;

      // High-accuracy GPS on load
      navigator.geolocation?.getCurrentPosition(
        (pos) => map.setView([pos.coords.latitude, pos.coords.longitude], 17),
        () => {},
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        leafletRef.current = null;
      }
    };
  }, [mode, vibrate]);

  // Update markers and polygon when points change
  useEffect(() => {
    if (!mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (polygonRef.current) polygonRef.current.remove();

    const pinIcon = L.divIcon({
      className: "custom-pin",
      html: `<div style="width:14px;height:14px;background:hsl(142,55%,35%);border:3px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });

    // Add numbered markers
    points.forEach((pt, i) => {
      const numIcon = L.divIcon({
        className: "custom-pin",
        html: `<div style="width:${i === 0 ? 20 : 14}px;height:${i === 0 ? 20 : 14}px;background:${i === 0 ? 'hsl(45,90%,55%)' : 'hsl(142,55%,35%)'};border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:bold;color:white;"></div>`,
        iconSize: [i === 0 ? 20 : 14, i === 0 ? 20 : 14],
        iconAnchor: [i === 0 ? 10 : 7, i === 0 ? 10 : 7],
      });
      const marker = L.marker(pt, { icon: numIcon, draggable: true }).addTo(mapInstanceRef.current);

      // Allow dragging to adjust points
      marker.on("dragend", (e: any) => {
        const newLatLng = e.target.getLatLng();
        setPoints((prev) => {
          const updated = [...prev];
          updated[i] = [newLatLng.lat, newLatLng.lng];
          return updated;
        });
        vibrate();
      });

      markersRef.current.push(marker);
    });

    // Draw polygon with smooth fill
    if (points.length >= 3) {
      polygonRef.current = L.polygon(points, {
        color: "hsl(142, 55%, 45%)",
        weight: 3,
        fillColor: "hsl(142, 55%, 45%)",
        fillOpacity: 0.25,
        smoothFactor: 1.5,
      }).addTo(mapInstanceRef.current);
    } else if (points.length === 2) {
      // Draw line between 2 points
      polygonRef.current = L.polyline(points, {
        color: "hsl(142, 55%, 45%)",
        weight: 3,
        dashArray: "8 4",
      }).addTo(mapInstanceRef.current);
    }
  }, [points, vibrate]);

  const undoLastPoint = useCallback(() => {
    setPoints((prev) => prev.slice(0, -1));
    vibrate();
  }, [vibrate]);

  const resetPoints = useCallback(() => {
    setPoints([]);
    vibrate();
  }, [vibrate]);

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

    const { data } = await supabase.from("tanah").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (data) setSavedLots(data);
  };

  const deleteLot = async (id: string) => {
    await supabase.from("tanah").delete().eq("id", id);
    setSavedLots((prev) => prev.filter((l) => l.id !== id));
    toast.success("Lot dipadam");
  };

  // View saved lot on map
  const viewLotOnMap = (lot: any) => {
    if (!lot.koordinat || !Array.isArray(lot.koordinat) || lot.koordinat.length === 0) return;
    setMode("map");
    setTimeout(() => {
      setPoints(lot.koordinat as [number, number][]);
      if (mapInstanceRef.current && leafletRef.current) {
        const L = leafletRef.current;
        const bounds = L.latLngBounds(lot.koordinat);
        mapInstanceRef.current.fitBounds(bounds, { padding: [30, 30] });
      }
    }, 500);
  };

  return (
    <div className="min-h-screen pb-20 px-4 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Luas Tanah" subtitle="Ukur keluasan sawah anda dengan ketepatan tinggi" />

      {/* Mode switcher */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button
          onClick={() => setMode("manual")}
          className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${
            mode === "manual" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"
          }`}
        >
          📏 Kira Manual
        </button>
        <button
          onClick={() => setMode("map")}
          className={`h-12 rounded-2xl font-bold text-sm border-2 transition-all ${
            mode === "map" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"
          }`}
        >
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
          {/* Map container - taller for better UX */}
          <div className="relative">
            <div ref={mapRef} className="w-full h-80 rounded-2xl overflow-hidden border-2 border-primary/30 z-0" />

            {/* Layer toggle */}
            <button
              onClick={switchLayer}
              className="absolute top-3 right-3 z-[1000] bg-card/90 backdrop-blur-sm rounded-xl p-2.5 shadow-lg border border-border"
              title={mapLayer === "satellite" ? "Tukar ke peta jalan" : "Tukar ke satelit"}
            >
              <Layers className="w-5 h-5 text-foreground" />
            </button>

            {/* GPS accuracy badge */}
            {gpsAccuracy !== null && (
              <div className="absolute top-3 left-3 z-[1000] bg-primary/90 text-primary-foreground text-xs font-bold px-3 py-1.5 rounded-full">
                GPS ±{gpsAccuracy}m
              </div>
            )}

            {/* Real-time area overlay */}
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
                    <p className="text-[10px] text-muted-foreground">Relong</p>
                    <p className="text-sm font-bold text-foreground">{mapRelong.toFixed(4)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Map controls - big buttons for mobile */}
          <div className="grid grid-cols-4 gap-2">
            <Button
              onClick={getHighAccuracyPosition}
              variant="outline"
              disabled={gpsLoading}
              className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1"
            >
              <Crosshair className={`w-5 h-5 ${gpsLoading ? "animate-spin" : ""}`} />
              {gpsLoading ? "..." : "GPS"}
            </Button>
            <Button
              onClick={undoLastPoint}
              variant="outline"
              disabled={points.length === 0}
              className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1"
            >
              <Undo2 className="w-5 h-5" />
              Undo
            </Button>
            <Button
              onClick={resetPoints}
              variant="outline"
              disabled={points.length === 0}
              className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1"
            >
              <RotateCcw className="w-5 h-5" />
              Reset
            </Button>
            <Button
              onClick={switchLayer}
              variant="outline"
              className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1"
            >
              <Layers className="w-5 h-5" />
              {mapLayer === "satellite" ? "Peta" : "Satelit"}
            </Button>
          </div>

          <div className="flex items-center justify-between px-1">
            <p className="text-xs text-muted-foreground">
              {points.length} titik ditanda • Tap peta untuk tambah • Seret pin untuk adjust
            </p>
          </div>
        </div>
      )}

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
            <span className="font-extrabold text-primary text-lg">{(mode === "manual" ? hektar : mapHektar).toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Ekar</span>
            <span className="font-bold text-foreground">{(mode === "manual" ? ekar : mapEkar).toFixed(4)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground text-sm">Relong (Kedah/Penang)</span>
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
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-xl text-xs gap-1"
                        onClick={async () => {
                          const coords = Array.isArray(lot.koordinat) ? lot.koordinat : [];
                          if (coords.length < 3) { toast.error("Perlu sekurang-kurangnya 3 titik"); return; }
                          toast.info("Mengimbas NDVI...");
                          try {
                            const { data, error } = await supabase.functions.invoke("get-ndvi-data", {
                              body: { tanah_id: lot.id, koordinat: coords },
                            });
                            if (error) throw error;
                            toast.success(`NDVI: ${data.summary.overall_status} (purata ${data.summary.avg_ndvi})`);
                          } catch (e: any) {
                            toast.error("Gagal imbas NDVI");
                          }
                        }}
                      >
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
