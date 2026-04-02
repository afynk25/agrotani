import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import { Map as MapIcon } from "lucide-react";
import "leaflet/dist/leaflet.css";

interface MapPoint {
  lat: number;
  lon: number;
  label: string;
  type: "disease" | "activity" | "agent";
  color: string;
}

export const AdminHeatmap = () => {
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const mapPoints: MapPoint[] = [];

      // Agent locations
      const { data: agents } = await supabase
        .from("agents")
        .select("nama, lokasi_lat, lokasi_lon, negeri")
        .eq("is_active", true);
      (agents || []).forEach((a) => {
        if (a.lokasi_lat && a.lokasi_lon) {
          mapPoints.push({ lat: a.lokasi_lat, lon: a.lokasi_lon, label: `Agent: ${a.nama} (${a.negeri})`, type: "agent", color: "#3b82f6" });
        }
      });

      // Orders with locations
      const { data: orders } = await supabase
        .from("orders")
        .select("servis, lokasi_lat, lokasi_lon, status")
        .not("lokasi_lat", "is", null);
      (orders || []).forEach((o) => {
        if (o.lokasi_lat && o.lokasi_lon) {
          mapPoints.push({ lat: o.lokasi_lat, lon: o.lokasi_lon, label: `Servis: ${o.servis} (${o.status})`, type: "activity", color: "#22c55e" });
        }
      });

      // Scan history — disease detections (approximate locations from tanah)
      const { data: tanah } = await supabase.from("tanah").select("nama_lot, koordinat, user_id");
      (tanah || []).forEach((t) => {
        if (t.koordinat && Array.isArray(t.koordinat) && (t.koordinat as any[]).length > 0) {
          const first = (t.koordinat as any[])[0];
          if (first && typeof first.lat === "number") {
            mapPoints.push({ lat: first.lat, lon: first.lng || first.lon, label: `Lot: ${t.nama_lot}`, type: "activity", color: "#eab308" });
          }
        }
      });

      setPoints(mapPoints);
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <MapIcon className="w-6 h-6 text-primary" />
        <h2 className="text-xl font-bold text-foreground">Peta Heatmap Interaktif</h2>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Lokasi Agent, Servis & Lot Tanah</CardTitle>
          <div className="flex gap-4 mt-2 text-xs">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> Agent</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Servis</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-500 inline-block" /> Lot Tanah</span>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="rounded-xl overflow-hidden border border-border" style={{ height: 450 }}>
              <MapContainer
                center={[4.5, 102]}
                zoom={6}
                style={{ height: "100%", width: "100%" }}
                scrollWheelZoom={true}
              >
                <TileLayer
                  attribution='&copy; Esri'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                />
                {points.map((p, i) => (
                  <CircleMarker
                    key={i}
                    center={[p.lat, p.lon]}
                    radius={8}
                    pathOptions={{ color: p.color, fillColor: p.color, fillOpacity: 0.7 }}
                  >
                    <Popup><span className="text-xs font-medium">{p.label}</span></Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
