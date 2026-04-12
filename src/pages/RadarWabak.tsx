import { useEffect, useState, useRef } from "react";
import PageHeader from "@/components/PageHeader";
import { Shield, AlertTriangle, Loader2, Filter } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

interface DiseasePoint {
  lat: number;
  lon: number;
  masalah: string;
  negeri: string;
  created_at: string;
  severity: "kritikal" | "sederhana" | "rendah";
}

interface RegionSummary {
  negeri: string;
  count: number;
  diseases: Record<string, number>;
  severity: "kritikal" | "sederhana" | "rendah";
}

const NEGERI_COORDS: Record<string, [number, number]> = {
  "Perlis": [6.45, 100.2],
  "Kedah": [6.12, 100.37],
  "Pulau Pinang": [5.41, 100.33],
  "Perak": [4.59, 101.09],
  "Selangor": [3.07, 101.5],
  "Negeri Sembilan": [2.73, 101.94],
  "Melaka": [2.19, 102.25],
  "Johor": [1.49, 103.74],
  "Pahang": [3.81, 103.32],
  "Terengganu": [5.31, 103.13],
  "Kelantan": [6.12, 102.24],
  "Sabah": [5.98, 116.07],
  "Sarawak": [2.47, 111.83],
};

const getSeverity = (count: number): "kritikal" | "sederhana" | "rendah" => {
  if (count >= 5) return "kritikal";
  if (count >= 2) return "sederhana";
  return "rendah";
};

const severityColor = (s: string) => {
  if (s === "kritikal") return { fill: "#ef4444", bg: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300", dot: "bg-red-500" };
  if (s === "sederhana") return { fill: "#f97316", bg: "bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300", dot: "bg-orange-500" };
  return { fill: "#eab308", bg: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300", dot: "bg-yellow-500" };
};

const FitBounds = ({ points }: { points: DiseasePoint[] }) => {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) {
      map.setView([4.2, 108.5], 6);
      return;
    }
    const lats = points.map(p => p.lat);
    const lons = points.map(p => p.lon);
    map.fitBounds([
      [Math.min(...lats) - 0.5, Math.min(...lons) - 0.5],
      [Math.max(...lats) + 0.5, Math.max(...lons) + 0.5],
    ]);
  }, [points, map]);
  return null;
};

const RadarWabak = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [points, setPoints] = useState<DiseasePoint[]>([]);
  const [regions, setRegions] = useState<RegionSummary[]>([]);
  const [filterNegeri, setFilterNegeri] = useState("semua");

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);

      // Fetch scan_history with disease data
      const { data: scans } = await supabase
        .from("scan_history")
        .select("masalah, cadangan, created_at, user_id")
        .not("masalah", "is", null);

      if (!scans || scans.length === 0) {
        setLoading(false);
        return;
      }

      // Get profiles for location mapping
      const userIds = [...new Set(scans.map(s => s.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, negeri")
        .in("user_id", userIds);

      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

      // Build disease points
      const diseasePoints: DiseasePoint[] = [];
      const regionMap = new Map<string, { count: number; diseases: Record<string, number> }>();

      scans.forEach(scan => {
        const profile = profileMap.get(scan.user_id);
        const negeri = profile?.negeri || "Lain-lain";
        if (!negeri || negeri === "") return;

        const coords = NEGERI_COORDS[negeri];
        if (!coords) return;

        // Add jitter for visual spread
        const lat = coords[0] + (Math.random() - 0.5) * 0.8;
        const lon = coords[1] + (Math.random() - 0.5) * 0.8;

        const existing = regionMap.get(negeri) || { count: 0, diseases: {} };
        existing.count++;
        const disease = scan.masalah || "Tidak dikenal pasti";
        existing.diseases[disease] = (existing.diseases[disease] || 0) + 1;
        regionMap.set(negeri, existing);

        diseasePoints.push({
          lat, lon,
          masalah: disease,
          negeri,
          created_at: scan.created_at,
          severity: "rendah", // will be updated
        });
      });

      // Calculate severity per region
      const regionSummaries: RegionSummary[] = [];
      regionMap.forEach((val, negeri) => {
        const sev = getSeverity(val.count);
        regionSummaries.push({ negeri, count: val.count, diseases: val.diseases, severity: sev });
      });

      // Update point severity based on region
      diseasePoints.forEach(p => {
        const region = regionSummaries.find(r => r.negeri === p.negeri);
        if (region) p.severity = region.severity;
      });

      regionSummaries.sort((a, b) => b.count - a.count);
      setPoints(diseasePoints);
      setRegions(regionSummaries);
      setLoading(false);
    };
    load();
  }, [user]);

  const filteredPoints = filterNegeri === "semua" ? points : points.filter(p => p.negeri === filterNegeri);
  const filteredRegions = filterNegeri === "semua" ? regions : regions.filter(r => r.negeri === filterNegeri);
  const totalCases = filteredRegions.reduce((s, r) => s + r.count, 0);

  if (loading) {
    return (
      <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
        <PageHeader title="Radar Wabak" subtitle="Pantau serangan penyakit setempat" />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (points.length === 0) {
    return (
      <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
        <PageHeader title="Radar Wabak" subtitle="Pantau serangan penyakit setempat" />
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-20 h-20 rounded-3xl bg-accent flex items-center justify-center mb-5">
            <Shield className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-xl font-extrabold text-foreground mb-2">Tiada Wabak Dikesan</h2>
          <p className="text-sm text-muted-foreground">Belum ada laporan penyakit daripada imbasan AI.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 px-5 pt-6 max-w-lg mx-auto">
      <PageHeader title="Radar Wabak" subtitle="Pantau serangan penyakit setempat" />

      {/* Filter */}
      <div className="flex items-center gap-2 mb-4">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <Select value={filterNegeri} onValueChange={setFilterNegeri}>
          <SelectTrigger className="h-9 rounded-xl text-xs flex-1">
            <SelectValue placeholder="Semua Negeri" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Negeri</SelectItem>
            {regions.map(r => (
              <SelectItem key={r.negeri} value={r.negeri}>{r.negeri} ({r.count})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        <Card className="p-3 text-center">
          <p className="text-2xl font-extrabold text-foreground">{totalCases}</p>
          <p className="text-[10px] text-muted-foreground">Jumlah Kes</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-2xl font-extrabold text-red-600">{filteredRegions.filter(r => r.severity === "kritikal").length}</p>
          <p className="text-[10px] text-muted-foreground">Zon Kritikal</p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-2xl font-extrabold text-foreground">{filteredRegions.length}</p>
          <p className="text-[10px] text-muted-foreground">Negeri Terjejas</p>
        </Card>
      </div>

      {/* Leaflet Map */}
      <div className="rounded-2xl overflow-hidden border border-border mb-4" style={{ height: 300 }}>
        <MapContainer
          center={[4.2, 108.5]}
          zoom={6}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={false}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <FitBounds points={filteredPoints} />
          {filteredPoints.map((p, i) => {
            const color = severityColor(p.severity);
            return (
              <CircleMarker
                key={i}
                center={[p.lat, p.lon]}
                radius={p.severity === "kritikal" ? 12 : p.severity === "sederhana" ? 9 : 6}
                pathOptions={{
                  color: color.fill,
                  fillColor: color.fill,
                  fillOpacity: 0.5,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold">{p.masalah}</p>
                    <p className="text-muted-foreground">{p.negeri}</p>
                    <p className="text-muted-foreground">{new Date(p.created_at).toLocaleDateString("ms-MY")}</p>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mb-4 justify-center">
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500" /><span className="text-[10px] font-semibold text-foreground">Kritikal (≥5)</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-orange-500" /><span className="text-[10px] font-semibold text-foreground">Sederhana (2-4)</span></div>
        <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full bg-yellow-500" /><span className="text-[10px] font-semibold text-foreground">Rendah (1)</span></div>
      </div>

      {/* Region alerts */}
      <h3 className="text-sm font-bold text-foreground mb-2">Senarai Zon Terjejas</h3>
      <div className="space-y-2">
        {filteredRegions.map(r => {
          const color = severityColor(r.severity);
          const topDisease = Object.entries(r.diseases).sort((a, b) => b[1] - a[1])[0];
          return (
            <Card key={r.negeri} className="p-3 flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${color.dot} shrink-0`} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-foreground">{r.negeri} — {topDisease?.[0] || "Pelbagai"}</p>
                <p className="text-[10px] text-muted-foreground">{r.count} kes dilaporkan • {Object.keys(r.diseases).length} jenis penyakit</p>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${color.bg}`}>
                {r.severity.charAt(0).toUpperCase() + r.severity.slice(1)}
              </span>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default RadarWabak;
