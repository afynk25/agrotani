import { useState, useEffect, useCallback, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import { MapPin, Save, Trash2, Undo2, RotateCcw, Crosshair, Layers, Satellite, Footprints, Triangle, Circle, Square, Ruler, Navigation, Signal, Plus, MapPinned, FileDown, Info, Truck, Sprout, Wheat, Calculator } from "lucide-react";
import { exportLotPDF } from "@/lib/pdf-export";
import SmartFarmPlanner from "@/components/SmartFarmPlanner";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { detectStateFromCoords, calculateLocalRelong, type StateUnitConfig } from "@/lib/gps-units";
import "leaflet/dist/leaflet.css";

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

const calculatePerimeter = (coords: [number, number][]): number => {
  if (coords.length < 2) return 0;
  let perimeter = 0;
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    perimeter += haversineDistance(coords[i], coords[j]);
  }
  return perimeter;
};

const MIN_POINT_DISTANCE = 2;
const AUTO_CLOSE_DISTANCE = 8; // meters - auto close polygon when near start

const UNIT_TO_METER: Record<string, number> = {
  meter: 1,
  kaki: 0.3048,
  rantai: 20.1168,
};

// All available unit overrides — now covers all states
const UNIT_OVERRIDES = [
  { key: "auto", label: "Auto (GPS)", desc: "Pilih automatik ikut lokasi" },
  { key: "KEDAH", label: "Relong Kedah", desc: "1 Ekar = 1.406 Relong" },
  { key: "PERAK", label: "Relong Perak", desc: "1 Ekar = 1.322 Relong" },
  { key: "PENANG", label: "Relong P.Pinang", desc: "1 Ekar = 1.322 Relong" },
  { key: "SELANGOR", label: "Ekar", desc: "Ekar / Hektar" },
  { key: "JOHOR", label: "Ekar", desc: "Ekar / Hektar" },
  { key: "SABAH", label: "Hektar", desc: "Hektar (Sabah)" },
  { key: "SARAWAK", label: "Hektar", desc: "Hektar (Sarawak)" },
];

const STATE_CONFIGS_MAP: Record<string, StateUnitConfig> = {
  KEDAH: { state: "Kedah", unitName: "Relong Kedah", relongRatio: 1.406, description: "1 Ekar = 1.406 Relong Kedah (MADA)" },
  PERAK: { state: "Perak", unitName: "Relong Perak (Kaki Besar)", relongRatio: 1.322, description: "1 Ekar = 1.322 Relong Perak" },
  PENANG: { state: "Pulau Pinang", unitName: "Relong Penang", relongRatio: 1.322, description: "1 Ekar = 1.322 Relong Penang" },
  SELANGOR: { state: "Selangor", unitName: "Ekar / Relong Selangor", relongRatio: 1.0, description: "1 Ekar = 1 Relong Selangor (nisbah 1:1)" },
};

type MeasureMode = "manual" | "map" | "walk";
type ManualShape = "segiempat" | "segitiga" | "bulat";

const KiraLuas = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<MeasureMode>("manual");

  // Manual mode state
  const [manualShape, setManualShape] = useState<ManualShape>("segiempat");
  const [inputUnit, setInputUnit] = useState<"meter" | "kaki" | "rantai">("meter");
  const [dimA, setDimA] = useState("");
  const [dimB, setDimB] = useState("");
  const [dimC, setDimC] = useState("");

  const [namaLot, setNamaLot] = useState("");
  const [points, setPoints] = useState<[number, number][]>([]);
  const [savedLots, setSavedLots] = useState<any[]>([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [mapLayer, setMapLayer] = useState<"satellite" | "street">("satellite");
  const [autoStateConfig, setAutoStateConfig] = useState<StateUnitConfig | null>(null);
  const [unitOverride, setUnitOverride] = useState("auto");
  const [showUnitPicker, setShowUnitPicker] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState("padi");
  const [isRainFed, setIsRainFed] = useState(true);

  // Manual coordinate entry
  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");
  const [showCoordInput, setShowCoordInput] = useState(false);

  // Walk mode state
  const [isWalking, setIsWalking] = useState(false);
  const [walkPoints, setWalkPoints] = useState<[number, number][]>([]);
  const [walkAccuracy, setWalkAccuracy] = useState<number | null>(null);
  const walkWatchRef = useRef<number | null>(null);

  // GPS Signal strength (pre-check)
  const [gpsSignal, setGpsSignal] = useState<number | null>(null);
  const [gpsCheckDone, setGpsCheckDone] = useState(false);

  const mapRef = useRef<HTMLDivElement>(null);
  const walkMapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const walkMapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const walkMarkersRef = useRef<any[]>([]);
  const polygonRef = useRef<any>(null);
  const walkPolygonRef = useRef<any>(null);
  const walkLineRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const walkTileRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);

  // Effective state config (auto or manual override)
  const stateConfig = unitOverride === "auto" ? autoStateConfig : STATE_CONFIGS_MAP[unitOverride] || autoStateConfig;

  // --- Manual calculations ---
  const unitFactor = UNIT_TO_METER[inputUnit];
  const calcManualArea = (): number => {
    const a = (parseFloat(dimA) || 0) * unitFactor;
    const b = (parseFloat(dimB) || 0) * unitFactor;
    const c = (parseFloat(dimC) || 0) * unitFactor;
    if (manualShape === "segiempat") return a * b;
    if (manualShape === "segitiga") return 0.5 * a * b;
    if (manualShape === "bulat") return Math.PI * c * c;
    return 0;
  };
  const manualAreaM2 = calcManualArea();
  const manualPerimeter = (): number => {
    const a = (parseFloat(dimA) || 0) * unitFactor;
    const b = (parseFloat(dimB) || 0) * unitFactor;
    const c = (parseFloat(dimC) || 0) * unitFactor;
    if (manualShape === "segiempat") return 2 * (a + b);
    if (manualShape === "segitiga") {
      const hyp = Math.sqrt(a * a + b * b);
      return a + b + hyp;
    }
    if (manualShape === "bulat") return 2 * Math.PI * c;
    return 0;
  };

  const mapAreaM2 = calculateSphericalArea(points);
  const mapPerimeterM = calculatePerimeter(points);
  const walkAreaM2 = calculateSphericalArea(walkPoints);
  const walkPerimeterM = calculatePerimeter(walkPoints);

  const currentAreaM2 = mode === "manual" ? manualAreaM2 : mode === "map" ? mapAreaM2 : walkAreaM2;
  const currentPerimeter = mode === "manual" ? manualPerimeter() : mode === "map" ? mapPerimeterM : walkPerimeterM;
  const currentHektar = currentAreaM2 / 10000;
  const currentEkar = currentHektar * 2.471;
  const showResult = mode === "manual" ? manualAreaM2 > 0 : mode === "map" ? points.length >= 3 : walkPoints.length >= 3;

  const localRelong = stateConfig ? calculateLocalRelong(currentEkar, stateConfig) : currentEkar;
  const relongLabel = stateConfig?.unitName || "Ekar (Acres)";


  // Auto-detect state from GPS
  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        const config = detectStateFromCoords(pos.coords.latitude, pos.coords.longitude);
        setAutoStateConfig(config);
        setGpsSignal(Math.round(pos.coords.accuracy));
        setGpsCheckDone(true);
      },
      () => { setGpsCheckDone(true); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    if (points.length > 0) {
      const avgLat = points.reduce((s, p) => s + p[0], 0) / points.length;
      const avgLng = points.reduce((s, p) => s + p[1], 0) / points.length;
      setAutoStateConfig(detectStateFromCoords(avgLat, avgLng));
    }
  }, [points]);

  useEffect(() => {
    if (walkPoints.length > 0) {
      const avgLat = walkPoints.reduce((s, p) => s + p[0], 0) / walkPoints.length;
      const avgLng = walkPoints.reduce((s, p) => s + p[1], 0) / walkPoints.length;
      setAutoStateConfig(detectStateFromCoords(avgLat, avgLng));
    }
  }, [walkPoints]);

  const vibrate = useCallback(() => {
    try { navigator.vibrate?.(30); } catch {}
  }, []);

  // GPS Signal Strength check
  const checkGpsSignal = useCallback(() => {
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsSignal(Math.round(pos.coords.accuracy));
        setGpsCheckDone(true);
        setGpsLoading(false);
        toast.success(`Isyarat GPS: ±${Math.round(pos.coords.accuracy)}m`);
      },
      () => { setGpsLoading(false); toast.error("Gagal baca GPS"); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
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
          setGpsSignal(Math.round(avgAcc));
          setGpsLoading(false);
          const config = detectStateFromCoords(avgLat, avgLng);
          setAutoStateConfig(config);
          const activeMap = mode === "walk" ? walkMapInstanceRef.current : mapInstanceRef.current;
          if (activeMap) activeMap.setView([avgLat, avgLng], 18);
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
        const activeMap = mode === "walk" ? walkMapInstanceRef.current : mapInstanceRef.current;
        if (activeMap) activeMap.setView([avgLat, avgLng], 18);
      } else if (count < target) { setGpsLoading(false); }
    }, 15000);
  }, [mode]);

  // Load saved lots
  useEffect(() => {
    if (!user) return;
    supabase.from("tanah").select("*").eq("user_id", user.id).order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setSavedLots(data); });
  }, [user]);

  const switchLayer = useCallback(() => {
    const activeMap = mode === "walk" ? walkMapInstanceRef.current : mapInstanceRef.current;
    const activeTile = mode === "walk" ? walkTileRef : tileLayerRef;
    if (!activeMap || !leafletRef.current) return;
    const L = leafletRef.current;
    const newLayer = mapLayer === "satellite" ? "street" : "satellite";
    setMapLayer(newLayer);
    if (activeTile.current) activeTile.current.remove();
    activeTile.current = L.tileLayer(
      newLayer === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      { attribution: newLayer === "satellite" ? "© Esri" : "© OpenStreetMap", maxZoom: 19 }
    ).addTo(activeMap);
  }, [mapLayer, mode]);

  // Initialize Leaflet map (draw mode)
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
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }
    };
  }, [mode, vibrate]);

  // Initialize Leaflet map (walk mode)
  useEffect(() => {
    if (mode !== "walk" || !walkMapRef.current || walkMapInstanceRef.current) return;
    import("leaflet").then((L) => {
      leafletRef.current = L;
      const map = L.map(walkMapRef.current!, { center: [4.2, 103.4], zoom: 8, zoomControl: false, tapTolerance: 15 });
      walkTileRef.current = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { attribution: "© Esri", maxZoom: 19 }
      ).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);
      walkMapInstanceRef.current = map;
      navigator.geolocation?.getCurrentPosition(
        (pos) => map.setView([pos.coords.latitude, pos.coords.longitude], 18),
        () => {},
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
    return () => {
      if (walkMapInstanceRef.current) { walkMapInstanceRef.current.remove(); walkMapInstanceRef.current = null; }
    };
  }, [mode]);

  // Update markers/polygon on draw map
  useEffect(() => {
    if (!mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (polygonRef.current) polygonRef.current.remove();

    points.forEach((pt, i) => {
      const numIcon = L.divIcon({
        className: "custom-pin",
        html: `<div style="width:${i === 0 ? 20 : 14}px;height:${i === 0 ? 20 : 14}px;background:${i === 0 ? 'hsl(45,90%,55%)' : 'hsl(142,55%,35%)'};border:3px solid white;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:8px;color:white;font-weight:bold;">${i + 1}</div>`,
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

  // Update walk map markers/line/polygon
  useEffect(() => {
    if (!walkMapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    walkMarkersRef.current.forEach((m) => m.remove());
    walkMarkersRef.current = [];
    if (walkPolygonRef.current) walkPolygonRef.current.remove();
    if (walkLineRef.current) walkLineRef.current.remove();

    walkPoints.forEach((pt, i) => {
      const size = i === 0 ? 14 : 6;
      const color = i === 0 ? "hsl(45,90%,55%)" : "hsl(200,80%,50%)";
      const icon = L.divIcon({
        className: "walk-pin",
        html: `<div style="width:${size}px;height:${size}px;background:${color};border:2px solid white;border-radius:50%;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      walkMarkersRef.current.push(L.marker(pt, { icon }).addTo(walkMapInstanceRef.current));
    });

    if (walkPoints.length >= 2) {
      if (isWalking) {
        walkLineRef.current = L.polyline(walkPoints, { color: "hsl(200,80%,50%)", weight: 3, dashArray: "6 4" }).addTo(walkMapInstanceRef.current);
      } else if (walkPoints.length >= 3) {
        walkPolygonRef.current = L.polygon(walkPoints, { color: "hsl(142, 55%, 45%)", weight: 3, fillColor: "hsl(142, 55%, 45%)", fillOpacity: 0.25 }).addTo(walkMapInstanceRef.current);
      }
    }

    if (walkPoints.length > 0 && isWalking) {
      const last = walkPoints[walkPoints.length - 1];
      walkMapInstanceRef.current.setView(last, walkMapInstanceRef.current.getZoom());
    }
  }, [walkPoints, isWalking]);

  // Walk tracking with auto-close
  const startWalking = useCallback(() => {
    setWalkPoints([]);
    setIsWalking(true);
    vibrate();
    toast.info("🚶 Mula berjalan sekeliling tanah anda...");
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const pt: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setWalkAccuracy(Math.round(pos.coords.accuracy));
        setWalkPoints((prev) => {
          if (prev.length > 0) {
            const lastPt = prev[prev.length - 1];
            const dist = haversineDistance(lastPt, pt);
            if (dist < 2) return prev;
          }
          const updated = [...prev, pt];
          // Auto-close polygon when returning near start point
          if (updated.length >= 10 && haversineDistance(updated[0], pt) < AUTO_CLOSE_DISTANCE) {
            toast.success("🔒 Sempadan auto-ditutup! Anda kembali ke titik mula.");
            // Stop walking automatically
            setTimeout(() => {
              if (walkWatchRef.current !== null) {
                navigator.geolocation.clearWatch(walkWatchRef.current);
                walkWatchRef.current = null;
              }
              setIsWalking(false);
            }, 100);
          }
          return updated;
        });
      },
      (err) => {
        toast.error("GPS gagal: " + err.message);
        setIsWalking(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
    walkWatchRef.current = watchId;
  }, [vibrate]);

  const stopWalking = useCallback(() => {
    if (walkWatchRef.current !== null) {
      navigator.geolocation.clearWatch(walkWatchRef.current);
      walkWatchRef.current = null;
    }
    setIsWalking(false);
    vibrate();
    if (walkPoints.length >= 3) {
      toast.success(`✅ Sempadan ditutup! ${walkPoints.length} titik direkod.`);
    } else {
      toast.error("Perlu sekurang-kurangnya 3 titik. Sila jalan lebih jauh.");
    }
  }, [walkPoints.length, vibrate]);

  const undoLastPoint = useCallback(() => { setPoints((p) => p.slice(0, -1)); vibrate(); }, [vibrate]);
  const resetPoints = useCallback(() => { setPoints([]); vibrate(); }, [vibrate]);
  const resetWalk = useCallback(() => {
    if (walkWatchRef.current !== null) {
      navigator.geolocation.clearWatch(walkWatchRef.current);
      walkWatchRef.current = null;
    }
    setWalkPoints([]);
    setIsWalking(false);
    vibrate();
  }, [vibrate]);

  // Add manual coordinate point
  const addManualCoord = useCallback(() => {
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      toast.error("Koordinat tidak sah");
      return;
    }
    setPoints((prev) => [...prev, [lat, lng]]);
    setManualLat("");
    setManualLng("");
    vibrate();
    toast.success(`Titik ditambah: ${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 18);
    }
  }, [manualLat, manualLng, vibrate]);

  const saveLot = async () => {
    if (!user || !namaLot.trim()) { toast.error("Sila masukkan nama lot"); return; }
    if (!showResult) { toast.error("Sila ukur keluasan terlebih dahulu"); return; }
    const coords = mode === "map" ? points : mode === "walk" ? walkPoints : null;
    const { error } = await supabase.from("tanah").insert({
      user_id: user.id, nama_lot: namaLot.trim(), keluasan: currentHektar,
      koordinat: coords,
    });
    if (error) { toast.error("Gagal menyimpan"); return; }
    toast.success("Lot berjaya disimpan ke 'Kebun Saya'!");
    setNamaLot(""); setDimA(""); setDimB(""); setDimC(""); setPoints([]); setWalkPoints([]);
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

  // GPS Signal indicator component
  const GpsSignalBar = () => {
    const acc = gpsSignal;
    let level = 0;
    let color = "text-muted-foreground";
    let label = "Belum disemak";
    if (acc !== null) {
      if (acc <= 5) { level = 4; color = "text-primary"; label = `Sangat Tepat (±${acc}m)`; }
      else if (acc <= 10) { level = 3; color = "text-primary"; label = `Tepat (±${acc}m)`; }
      else if (acc <= 20) { level = 2; color = "text-yellow-500"; label = `Sederhana (±${acc}m)`; }
      else { level = 1; color = "text-destructive"; label = `Lemah (±${acc}m)`; }
    }
    return (
      <div className="bg-card border border-border rounded-2xl p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Signal className={`w-6 h-6 ${color}`} />
            <div>
              <p className="text-sm font-bold text-foreground">Isyarat GPS</p>
              <p className={`text-xs font-medium ${color}`}>{label}</p>
            </div>
          </div>
          <div className="flex items-end gap-0.5 h-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className={`w-1.5 rounded-full transition-all ${i <= level ? (level >= 3 ? "bg-primary" : level >= 2 ? "bg-yellow-500" : "bg-destructive") : "bg-muted"}`}
                style={{ height: `${i * 5 + 4}px` }} />
            ))}
          </div>
        </div>
        {!gpsCheckDone && (
          <Button onClick={checkGpsSignal} variant="outline" size="sm" className="mt-3 w-full rounded-xl gap-2" disabled={gpsLoading}>
            <Signal className={`w-4 h-4 ${gpsLoading ? "animate-pulse" : ""}`} />
            {gpsLoading ? "Menyemak..." : "Semak Isyarat GPS"}
          </Button>
        )}
      </div>
    );
  };

  // --- Summary Card Component (Enhanced) ---
  const SummaryCard = () => {
    if (!showResult) return null;
    const perimeterLabel = currentPerimeter >= 1000
      ? `${(currentPerimeter / 1000).toFixed(2)} km`
      : `${Math.round(currentPerimeter)} m`;

    // Analisa Keperluan based on crop & area
    const benihKg = Math.round(currentEkar * 28);
    const benihBeg = Math.ceil(benihKg / 20);
    const bajaBeg = Math.ceil(currentEkar * 4);
    const hasilTan = parseFloat((currentEkar * 2.5).toFixed(2));
    const pendapatanRM = Math.round(hasilTan * 1950);

    // Zakat & Upah
    const zakatRate5 = Math.round(hasilTan * 1950 * 0.05);
    const zakatRate10 = Math.round(hasilTan * 1950 * 0.10);
    const kosBajak = Math.round(currentEkar * 150);
    const kosTuai = Math.round(currentEkar * 200);
    const kosDron = Math.round(currentEkar * 25);

    // Relong info tooltip text
    const relongInfo = stateConfig?.unitName.includes("Kedah")
      ? "1 Relong Kedah = 0.711 Ekar = 30,976 kaki²"
      : stateConfig?.unitName.includes("Perak")
      ? "1 Relong Perak = 1.322 Ekar = 48,400 kaki²"
      : stateConfig?.unitName.includes("Penang")
      ? "1 Relong P.Pinang = 1.322 Ekar = 48,400 kaki²"
      : stateConfig?.unitName.includes("Hektar")
      ? "1 Hektar = 2.471 Ekar = 10,000 m²"
      : "1 Ekar = 43,560 kaki² = 0.4047 Hektar";

    const [showInfo, setShowInfo] = useState(false);
    const [showAnalysis, setShowAnalysis] = useState(true);
    const navigate = useNavigate();

    return (
      <div className="space-y-4 mt-4">
        {/* Comparison Card */}
        <div className="bg-card border-2 border-primary/30 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Ruler className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground">Keputusan Keluasan</span>
          </div>

          {mode === "manual" && (
            <div className="bg-accent/40 rounded-xl p-3 mb-3 text-center">
              <p className="text-xs text-muted-foreground">Meter Persegi</p>
              <p className="text-xl font-extrabold text-foreground">{manualAreaM2.toLocaleString(undefined, { maximumFractionDigits: 2 })} m²</p>
            </div>
          )}

          {/* 3 comparison boxes */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="bg-primary/10 rounded-xl p-3 text-center border border-primary/20">
              <p className="text-[10px] font-semibold text-muted-foreground">Hektar</p>
              <p className="text-lg font-extrabold text-primary">{currentHektar.toFixed(4)}</p>
            </div>
            <div className="bg-accent rounded-xl p-3 text-center border border-border">
              <p className="text-[10px] font-semibold text-muted-foreground">Ekar (Acres)</p>
              <p className="text-lg font-extrabold text-foreground">{currentEkar.toFixed(4)}</p>
            </div>
            <div className="bg-accent rounded-xl p-3 text-center border border-border relative">
              <div className="flex items-center justify-center gap-1">
                <p className="text-[10px] font-semibold text-muted-foreground">{relongLabel}</p>
                <button onClick={() => setShowInfo(!showInfo)} className="text-muted-foreground hover:text-primary">
                  <Info className="w-3 h-3" />
                </button>
              </div>
              <p className="text-lg font-extrabold text-foreground">{localRelong.toFixed(4)}</p>
              {showInfo && (
                <div className="absolute top-full left-0 right-0 mt-1 z-10 bg-card border border-border rounded-lg p-2 shadow-lg text-[10px] text-muted-foreground">
                  {relongInfo}
                </div>
              )}
            </div>
          </div>

          {/* Perimeter */}
          <div className="flex justify-between items-center bg-muted/50 rounded-xl px-4 py-2">
            <span className="text-xs text-muted-foreground">📏 Perimeter (pagar/parit)</span>
            <span className="text-sm font-bold text-foreground">{perimeterLabel}</span>
          </div>
        </div>

        {/* Analisa Keperluan */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <button onClick={() => setShowAnalysis(!showAnalysis)} className="w-full flex items-center justify-between px-5 py-3 bg-accent/50">
            <div className="flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-foreground">Analisa Keperluan (Padi)</span>
            </div>
            <span className="text-xs text-muted-foreground">{showAnalysis ? "▲" : "▼"}</span>
          </button>
          {showAnalysis && (
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-primary/5 rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground">🌾 Keperluan Benih</p>
                  <p className="text-sm font-bold text-foreground">~{benihKg} kg ({benihBeg} beg)</p>
                </div>
                <div className="bg-primary/5 rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground">🧪 Anggaran Baja</p>
                  <p className="text-sm font-bold text-foreground">~{bajaBeg} beg (NPK/Urea)</p>
                </div>
                <div className="bg-primary/5 rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground">📦 Anggaran Hasil</p>
                  <p className="text-sm font-bold text-foreground">~{hasilTan} Tan</p>
                </div>
                <div className="bg-primary/5 rounded-xl p-3">
                  <p className="text-[10px] text-muted-foreground">💰 Anggaran Pendapatan</p>
                  <p className="text-sm font-bold text-primary">RM {pendapatanRM.toLocaleString()}</p>
                </div>
              </div>

              {/* Zakat & Upah */}
              <div className="border-t border-border pt-3">
                <p className="text-xs font-bold text-foreground mb-2 flex items-center gap-1">
                  <Wheat className="w-3.5 h-3.5" /> Zakat & Kos Jentera
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-accent/50 rounded-xl p-2.5">
                    <p className="text-[10px] text-muted-foreground">Zakat 5% (air paip)</p>
                    <p className="text-sm font-bold text-foreground">RM {zakatRate5.toLocaleString()}</p>
                  </div>
                  <div className="bg-accent/50 rounded-xl p-2.5">
                    <p className="text-[10px] text-muted-foreground">Zakat 10% (hujan)</p>
                    <p className="text-sm font-bold text-foreground">RM {zakatRate10.toLocaleString()}</p>
                  </div>
                  <div className="bg-accent/50 rounded-xl p-2.5">
                    <p className="text-[10px] text-muted-foreground">🚜 Bajak</p>
                    <p className="text-sm font-bold text-foreground">RM {kosBajak.toLocaleString()}</p>
                  </div>
                  <div className="bg-accent/50 rounded-xl p-2.5">
                    <p className="text-[10px] text-muted-foreground">🌾 Tuai</p>
                    <p className="text-sm font-bold text-foreground">RM {kosTuai.toLocaleString()}</p>
                  </div>
                </div>
                <div className="bg-accent/50 rounded-xl p-2.5 mt-2">
                  <p className="text-[10px] text-muted-foreground">🚁 Semburan Dron</p>
                  <p className="text-sm font-bold text-foreground">RM {kosDron.toLocaleString()}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-11 rounded-xl gap-2 text-xs font-bold" onClick={() => navigate("/servis")}>
              <Truck className="w-4 h-4" /> Cari Lori / Drone
            </Button>
            <Button variant="outline" className="h-11 rounded-xl gap-2 text-xs font-bold" onClick={() => navigate("/servis")}>
              <Sprout className="w-4 h-4" /> Cari Kedai Baja
            </Button>
          </div>
          <Input placeholder="Nama lot (cth: Lot 123 - Parit Haji Ismail)" value={namaLot} onChange={(e) => setNamaLot(e.target.value)} className="h-11 rounded-xl" />
          <Button onClick={saveLot} className="w-full h-12 rounded-2xl gap-2 font-bold">
            <Save className="w-4 h-4" /> Simpan ke Kebun Saya
          </Button>
          <Button variant="outline" className="w-full h-12 rounded-2xl gap-2 font-bold" onClick={() => {
            const coords = mode === "map" ? points : mode === "walk" ? walkPoints : null;
            exportLotPDF({
              namaLot: namaLot || "Lot Tanah",
              hektar: currentHektar,
              ekar: currentEkar,
              relong: localRelong,
              relongLabel,
              perimeter: currentPerimeter,
              stateConfig,
              selectedCrop,
              isRainFed,
              koordinat: coords,
            });
            toast.success("PDF berjaya dimuat turun!");
          }}>
            <FileDown className="w-4 h-4" /> Jana Laporan PDF (MyGAP/MSPO)
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen pb-20 px-4 pt-6 max-w-lg mx-auto">
      <PageHeader title="Kira Luas Tanah" subtitle="Ukur keluasan sawah anda dengan ketepatan tinggi" />

      {/* GPS Signal Strength Indicator */}
      <GpsSignalBar />

      {/* State detection badge + manual unit override */}
      {stateConfig && (
        <div className="bg-accent border border-primary/20 rounded-2xl px-4 py-2.5 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary shrink-0" />
              <div>
                <p className="text-xs font-bold text-foreground">📍 {stateConfig.state}</p>
                <p className="text-[10px] text-muted-foreground">{stateConfig.description}</p>
              </div>
            </div>
            <button onClick={() => setShowUnitPicker(!showUnitPicker)}
              className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
              {unitOverride === "auto" ? "Auto" : "Manual"} ▼
            </button>
          </div>
          {showUnitPicker && (
            <div className="mt-3 space-y-1.5 border-t border-border pt-3">
              <p className="text-[10px] font-semibold text-muted-foreground mb-1">Tukar Unit:</p>
              {UNIT_OVERRIDES.map((u) => (
                <button key={u.key} onClick={() => { setUnitOverride(u.key); setShowUnitPicker(false); }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all ${unitOverride === u.key ? "bg-primary text-primary-foreground font-bold" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
                  {u.label} <span className="opacity-70">— {u.desc}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Mode switcher */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <button onClick={() => setMode("manual")} className={`h-14 rounded-2xl font-bold text-xs border-2 transition-all flex flex-col items-center justify-center gap-1 ${mode === "manual" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
          <Square className="w-4 h-4" />
          📏 Manual
        </button>
        <button onClick={() => setMode("map")} className={`h-14 rounded-2xl font-bold text-xs border-2 transition-all flex flex-col items-center justify-center gap-1 ${mode === "map" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
          <MapPinned className="w-4 h-4" />
          🛰️ Pin Peta
        </button>
        <button onClick={() => setMode("walk")} className={`h-14 rounded-2xl font-bold text-xs border-2 transition-all flex flex-col items-center justify-center gap-1 ${mode === "walk" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
          <Footprints className="w-4 h-4" />
          🚶 Jalan Ukur
        </button>
      </div>

      {/* ===== METHOD 1: MANUAL ===== */}
      {mode === "manual" && (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 block">Bentuk Tanah</label>
            <div className="grid grid-cols-3 gap-2">
              <button onClick={() => setManualShape("segiempat")} className={`h-14 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${manualShape === "segiempat" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
                <Square className="w-5 h-5" /> Segi Empat
              </button>
              <button onClick={() => setManualShape("segitiga")} className={`h-14 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${manualShape === "segitiga" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
                <Triangle className="w-5 h-5" /> Segi Tiga
              </button>
              <button onClick={() => setManualShape("bulat")} className={`h-14 rounded-xl border-2 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-all ${manualShape === "bulat" ? "border-primary bg-accent text-accent-foreground" : "border-border text-muted-foreground"}`}>
                <Circle className="w-5 h-5" /> Bulat
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground mb-2 block">Unit Input</label>
            <div className="flex gap-2">
              {(["meter", "kaki", "rantai"] as const).map((u) => (
                <button key={u} onClick={() => setInputUnit(u)}
                  className={`flex-1 h-9 rounded-full text-xs font-bold transition-all ${inputUnit === u ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {u === "meter" ? "Meter" : u === "kaki" ? "Kaki (Feet)" : "Rantai"}
                </button>
              ))}
            </div>
          </div>

          {manualShape === "segiempat" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Panjang ({inputUnit})</label>
                <Input type="number" placeholder="Contoh: 100" value={dimA} onChange={(e) => setDimA(e.target.value)} className="h-12 rounded-xl text-base" />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Lebar ({inputUnit})</label>
                <Input type="number" placeholder="Contoh: 50" value={dimB} onChange={(e) => setDimB(e.target.value)} className="h-12 rounded-xl text-base" />
              </div>
            </div>
          )}
          {manualShape === "segitiga" && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Tapak / Base ({inputUnit})</label>
                <Input type="number" placeholder="Contoh: 80" value={dimA} onChange={(e) => setDimA(e.target.value)} className="h-12 rounded-xl text-base" />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground mb-1.5 block">Tinggi / Height ({inputUnit})</label>
                <Input type="number" placeholder="Contoh: 60" value={dimB} onChange={(e) => setDimB(e.target.value)} className="h-12 rounded-xl text-base" />
              </div>
            </div>
          )}
          {manualShape === "bulat" && (
            <div>
              <label className="text-sm font-semibold text-foreground mb-1.5 block">Jejari / Radius ({inputUnit})</label>
              <Input type="number" placeholder="Contoh: 50" value={dimC} onChange={(e) => setDimC(e.target.value)} className="h-12 rounded-xl text-base" />
            </div>
          )}
        </div>
      )}

      {/* ===== METHOD 2: MAP PIN ===== */}
      {mode === "map" && (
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
                    <p className="text-sm font-extrabold text-primary">{(mapAreaM2 / 10000).toFixed(4)}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">Ekar</p>
                    <p className="text-sm font-bold text-foreground">{(mapAreaM2 / 10000 * 2.471).toFixed(4)}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">{stateConfig?.unitName || "Relong"}</p>
                    <p className="text-sm font-bold text-foreground">{calculateLocalRelong(mapAreaM2 / 10000 * 2.471, stateConfig || { state: "Malaysia", unitName: "Ekar", relongRatio: 1, description: "" }).toFixed(4)}</p>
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
            <Button onClick={() => setShowCoordInput(!showCoordInput)} variant="outline" className="h-12 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-semibold px-1">
              <Navigation className="w-5 h-5" /> Koordinat
            </Button>
          </div>

          {/* Manual Coordinate Entry */}
          {showCoordInput && (
            <div className="bg-accent border border-border rounded-xl p-3 space-y-2">
              <p className="text-xs font-bold text-foreground">📌 Masukkan Koordinat (dari geran tanah)</p>
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" step="any" placeholder="Latitude (cth: 5.1234)" value={manualLat} onChange={(e) => setManualLat(e.target.value)} className="h-10 rounded-xl text-xs" />
                <Input type="number" step="any" placeholder="Longitude (cth: 100.456)" value={manualLng} onChange={(e) => setManualLng(e.target.value)} className="h-10 rounded-xl text-xs" />
              </div>
              <Button onClick={addManualCoord} size="sm" className="w-full rounded-xl gap-1">
                <Plus className="w-4 h-4" /> Tambah Titik
              </Button>
            </div>
          )}

          <p className="text-xs text-muted-foreground px-1">{points.length} titik ditanda • Tap peta / masuk koordinat • Seret pin untuk adjust</p>
        </div>
      )}

      {/* ===== METHOD 3: WALK THE FIELD ===== */}
      {mode === "walk" && (
        <div className="space-y-3">
          <div className="relative">
            <div ref={walkMapRef} className="w-full h-80 rounded-2xl overflow-hidden border-2 border-primary/30 z-0" />
            {walkAccuracy !== null && (
              <div className={`absolute top-3 left-3 z-[1000] text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 ${
                walkAccuracy <= 5 ? "bg-primary/90 text-primary-foreground" : walkAccuracy <= 15 ? "bg-yellow-500/90 text-white" : "bg-destructive/90 text-destructive-foreground"
              }`}>
                <Signal className="w-3 h-3" />
                ±{walkAccuracy}m {walkAccuracy <= 5 ? "🟢" : walkAccuracy <= 15 ? "🟡" : "🔴"}
              </div>
            )}
            {isWalking && (
              <div className="absolute top-3 right-3 z-[1000] bg-destructive/90 text-destructive-foreground text-xs font-bold px-3 py-1.5 rounded-full animate-pulse flex items-center gap-1.5">
                <Footprints className="w-3 h-3" />
                Merekod... {walkPoints.length} titik
              </div>
            )}
            {walkPoints.length >= 3 && !isWalking && (
              <div className="absolute bottom-3 left-3 right-3 z-[1000] bg-card/95 backdrop-blur-sm rounded-xl px-4 py-2.5 shadow-lg border border-border">
                <div className="flex justify-between items-center">
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">Hektar</p>
                    <p className="text-sm font-extrabold text-primary">{(walkAreaM2 / 10000).toFixed(4)}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">Ekar</p>
                    <p className="text-sm font-bold text-foreground">{(walkAreaM2 / 10000 * 2.471).toFixed(4)}</p>
                  </div>
                  <div className="w-px h-8 bg-border" />
                  <div className="text-center flex-1">
                    <p className="text-[10px] text-muted-foreground">{stateConfig?.unitName || "Relong"}</p>
                    <p className="text-sm font-bold text-foreground">{calculateLocalRelong(walkAreaM2 / 10000 * 2.471, stateConfig || { state: "Malaysia", unitName: "Ekar", relongRatio: 1, description: "" }).toFixed(4)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Walk controls */}
          <div className="grid grid-cols-3 gap-2">
            <Button onClick={getHighAccuracyPosition} variant="outline" disabled={gpsLoading || isWalking} className="h-14 rounded-2xl flex flex-col items-center gap-0.5 text-[10px] font-semibold">
              <Crosshair className={`w-5 h-5 ${gpsLoading ? "animate-spin" : ""}`} />
              {gpsLoading ? "..." : "GPS Tepat"}
            </Button>
            {!isWalking ? (
              <Button onClick={startWalking} className="h-14 rounded-2xl gap-2 font-bold text-sm">
                <Footprints className="w-5 h-5" /> Mula Ukur
              </Button>
            ) : (
              <Button onClick={stopWalking} variant="destructive" className="h-14 rounded-2xl gap-2 font-bold text-sm">
                ⏹️ Selesai
              </Button>
            )}
            <Button onClick={resetWalk} variant="outline" disabled={walkPoints.length === 0 && !isWalking} className="h-14 rounded-2xl gap-2 font-bold text-sm">
              <RotateCcw className="w-5 h-5" /> Reset
            </Button>
          </div>

          <div className="bg-muted rounded-xl p-3 text-xs text-muted-foreground space-y-1">
            <p className="font-bold text-foreground">📋 Cara Guna:</p>
            <p>1. Tekan "GPS Tepat" dahulu untuk pastikan isyarat kuat</p>
            <p>2. Tekan "Mula Ukur" dan berjalan sekeliling sempadan tanah</p>
            <p>3. GPS rekod titik setiap 2-3 meter secara automatik</p>
            <p>4. Bila kembali ke titik asal (~8m), sempadan auto-tutup 🔒</p>
            <p>5. Atau tekan "Selesai" untuk tutup sempadan secara manual</p>
          </div>
        </div>
      )}

      {/* ===== SUMMARY CARD ===== */}
      <SummaryCard />

      {/* SMART FARM PLANNER */}
      {showResult && currentHektar > 0 && (
        <SmartFarmPlanner
          hektar={currentHektar}
          ekar={currentEkar}
          relong={localRelong}
          relongLabel={relongLabel}
          perimeter={currentPerimeter}
          stateConfig={stateConfig}
          selectedCrop={selectedCrop}
          onCropChange={setSelectedCrop}
          isRainFed={isRainFed}
          onRainFedChange={setIsRainFed}
          namaLot={namaLot}
          koordinat={mode === "map" ? points : mode === "walk" ? walkPoints : null}
        />
      )}

      {/* Saved lots (Kebun Saya) */}
      {savedLots.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-bold text-foreground mb-3">🌾 Kebun Saya</h3>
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
                    <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs gap-1"
                      onClick={() => {
                        const lotHektar = Number(lot.keluasan);
                        const lotEkar = lotHektar * 2.471;
                        const coords = Array.isArray(lot.koordinat) ? lot.koordinat : null;
                        const lotState = coords && coords.length > 0 ? detectStateFromCoords(coords[0][0], coords[0][1]) : stateConfig;
                        const lotRelong = lotState ? calculateLocalRelong(lotEkar, lotState) : lotEkar;
                        exportLotPDF({
                          namaLot: lot.nama_lot,
                          hektar: lotHektar,
                          ekar: lotEkar,
                          relong: lotRelong,
                          relongLabel: lotState?.unitName || "Ekar",
                          perimeter: coords ? calculatePerimeter(coords) : 0,
                          stateConfig: lotState,
                          selectedCrop,
                          isRainFed,
                          koordinat: coords,
                        });
                        toast.success("PDF berjaya dimuat turun!");
                      }}>
                      <FileDown className="w-3 h-3" /> PDF
                    </Button>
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
