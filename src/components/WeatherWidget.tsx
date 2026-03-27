import { useState, useEffect } from "react";
import { Cloud, Droplets, Wind, Thermometer, Sun, CloudRain, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface WeatherData {
  semasa: {
    suhu: number;
    kelembapan: number;
    hujan: number;
    angin: number;
    kod_cuaca: number;
  };
  ramalan: Array<{
    tarikh: string;
    suhu_max: number;
    suhu_min: number;
    hujan_mm: number;
    kod_cuaca: number;
  }>;
  cadangan_ai: string;
}

const getWeatherIcon = (code: number) => {
  if (code <= 1) return Sun;
  if (code <= 3) return Cloud;
  return CloudRain;
};

const getDayName = (dateStr: string) => {
  const days = ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  return days[new Date(dateStr).getDay()];
};

const WeatherWidget = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchWeather = async (lat: number, lon: number) => {
      try {
        const { data, error: fnErr } = await supabase.functions.invoke("weather", {
          body: { lat, lon },
        });
        if (fnErr) throw fnErr;
        setWeather(data);
      } catch {
        setError("Gagal muat cuaca");
      } finally {
        setLoading(false);
      }
    };

    navigator.geolocation?.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
      () => {
        // Default: Kedah (major rice area)
        fetchWeather(6.12, 100.37);
      }
    );
  }, []);

  if (loading) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border">
        <div className="flex items-center justify-center gap-2 py-4">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Memuat cuaca...</span>
        </div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border">
        <p className="text-sm text-muted-foreground text-center">{error || "Tiada data cuaca"}</p>
      </div>
    );
  }

  const WeatherIcon = getWeatherIcon(weather.semasa.kod_cuaca);

  return (
    <div className="bg-card rounded-2xl border border-border overflow-hidden">
      {/* Current weather */}
      <div className="p-5 gradient-hero text-primary-foreground">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium opacity-80">Cuaca Semasa</p>
            <p className="text-4xl font-extrabold mt-1">{weather.semasa.suhu}°C</p>
          </div>
          <WeatherIcon className="w-12 h-12 opacity-90" />
        </div>
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="flex items-center gap-1.5">
            <Droplets className="w-3.5 h-3.5 opacity-70" />
            <span className="text-xs">{weather.semasa.kelembapan}%</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CloudRain className="w-3.5 h-3.5 opacity-70" />
            <span className="text-xs">{weather.semasa.hujan}mm</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wind className="w-3.5 h-3.5 opacity-70" />
            <span className="text-xs">{weather.semasa.angin}km/j</span>
          </div>
        </div>
      </div>

      {/* AI suggestion */}
      {weather.cadangan_ai && (
        <div className="px-5 py-3 bg-farm-yellow/10 border-b border-border">
          <p className="text-xs font-semibold text-secondary-foreground mb-1">💡 Cadangan AI</p>
          <p className="text-xs text-foreground leading-relaxed">{weather.cadangan_ai}</p>
        </div>
      )}

      {/* 7-day forecast */}
      <div className="p-4">
        <p className="text-xs font-bold text-muted-foreground mb-3">RAMALAN 7 HARI</p>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {weather.ramalan.map((day, i) => {
            const Icon = getWeatherIcon(day.kod_cuaca);
            return (
              <div key={i} className="flex flex-col items-center gap-1 min-w-[52px] p-2 rounded-xl bg-muted/50">
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {i === 0 ? "Hari ini" : getDayName(day.tarikh)}
                </span>
                <Icon className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-bold text-foreground">{day.suhu_max}°</span>
                <span className="text-[10px] text-muted-foreground">{day.suhu_min}°</span>
                {day.hujan_mm > 0 && (
                  <span className="text-[9px] text-blue-500 font-medium">{day.hujan_mm}mm</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WeatherWidget;
