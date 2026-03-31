// Hyper-local GPS State Detection & Unit Logic for Malaysian agriculture

export interface StateUnitConfig {
  state: string;
  unitName: string;
  relongRatio: number; // relong per acre
  description: string;
}

const STATE_CONFIGS: Record<string, StateUnitConfig> = {
  PERAK: {
    state: "Perak",
    unitName: "Relong Perak (Kaki Besar)",
    relongRatio: 1.322,
    description: "1 Ekar = 1.322 Relong Perak",
  },
  KEDAH: {
    state: "Kedah",
    unitName: "Relong Kedah",
    relongRatio: 1.406,
    description: "1 Ekar = 1.406 Relong Kedah (MADA)",
  },
  PERLIS: {
    state: "Perlis",
    unitName: "Relong Kedah",
    relongRatio: 1.406,
    description: "1 Ekar = 1.406 Relong (MADA)",
  },
  PENANG: {
    state: "Pulau Pinang",
    unitName: "Relong Penang",
    relongRatio: 1.322,
    description: "1 Ekar = 1.322 Relong Penang",
  },
  SELANGOR: {
    state: "Selangor",
    unitName: "Ekar / Relong Selangor",
    relongRatio: 1.0,
    description: "1 Ekar = 1 Relong Selangor (nisbah 1:1)",
  },
};

// Known state bounding boxes (approximate lat/lng)
const STATE_BOUNDS: { state: string; key: string; latMin: number; latMax: number; lngMin: number; lngMax: number }[] = [
  { state: "Perlis", key: "PERLIS", latMin: 6.3, latMax: 6.75, lngMin: 100.0, lngMax: 100.5 },
  { state: "Kedah", key: "KEDAH", latMin: 5.4, latMax: 6.5, lngMin: 100.0, lngMax: 101.2 },
  { state: "Pulau Pinang", key: "PENANG", latMin: 5.1, latMax: 5.6, lngMin: 100.1, lngMax: 100.6 },
  { state: "Perak", key: "PERAK", latMin: 3.6, latMax: 5.5, lngMin: 100.5, lngMax: 101.8 },
  { state: "Selangor", key: "SELANGOR", latMin: 2.6, latMax: 3.8, lngMin: 101.0, lngMax: 102.0 },
];

const DEFAULT_CONFIG: StateUnitConfig = {
  state: "Malaysia",
  unitName: "Ekar (Acres)",
  relongRatio: 1.0,
  description: "Unit standard ekar",
};

export function detectStateFromCoords(lat: number, lng: number): StateUnitConfig {
  for (const bound of STATE_BOUNDS) {
    if (lat >= bound.latMin && lat <= bound.latMax && lng >= bound.lngMin && lng <= bound.lngMax) {
      return STATE_CONFIGS[bound.key];
    }
  }
  return DEFAULT_CONFIG;
}

export function calculateLocalRelong(ekar: number, config: StateUnitConfig): number {
  return ekar * config.relongRatio;
}

// Crop analysis data
export interface CropAnalysis {
  seedlings: number;
  fertilizerBags: number;
  estimatedYield: number; // tons
  estimatedRevenue: number; // RM
}

const CROP_DATA: Record<string, { seedPerHa: number; fertBagsPerHa: number; yieldTonPerHa: number; pricePerTon: number }> = {
  padi: { seedPerHa: 120, fertBagsPerHa: 6, yieldTonPerHa: 4.5, pricePerTon: 1200 },
  sawit: { seedPerHa: 136, fertBagsPerHa: 8, yieldTonPerHa: 20, pricePerTon: 800 },
  cili: { seedPerHa: 20000, fertBagsPerHa: 10, yieldTonPerHa: 15, pricePerTon: 4000 },
  jagung: { seedPerHa: 60000, fertBagsPerHa: 5, yieldTonPerHa: 8, pricePerTon: 1500 },
  sayur: { seedPerHa: 30000, fertBagsPerHa: 8, yieldTonPerHa: 25, pricePerTon: 2000 },
};

export const CROP_OPTIONS = [
  { value: "padi", label: "Padi 🌾" },
  { value: "sawit", label: "Sawit 🌴" },
  { value: "cili", label: "Cili 🌶️" },
  { value: "jagung", label: "Jagung 🌽" },
  { value: "sayur", label: "Sayur-sayuran 🥬" },
];

export function analyzeCropNeeds(hektar: number, cropType: string): CropAnalysis {
  const data = CROP_DATA[cropType] || CROP_DATA.padi;
  return {
    seedlings: Math.round(data.seedPerHa * hektar),
    fertilizerBags: Math.round(data.fertBagsPerHa * hektar),
    estimatedYield: parseFloat((data.yieldTonPerHa * hektar).toFixed(2)),
    estimatedRevenue: Math.round(data.yieldTonPerHa * hektar * data.pricePerTon),
  };
}

// Zakat calculation (5% if rain-fed, 10% if manual irrigation)
export function calculateZakat(yieldTons: number, pricePerTon: number, isRainFed: boolean): number {
  const rate = isRainFed ? 0.10 : 0.05;
  return Math.round(yieldTons * pricePerTon * rate);
}

// Machinery cost estimation
export function estimateMachineryCost(hektar: number): { bajak: number; tuai: number; total: number } {
  const bajak = Math.round(hektar * 350); // RM350/ha average
  const tuai = Math.round(hektar * 500); // RM500/ha average
  return { bajak, tuai, total: bajak + tuai };
}

// Sample commodity prices for ticker
export interface CommodityPrice {
  name: string;
  price: number;
  unit: string;
  change: number; // percentage
}

export function getSamplePrices(): CommodityPrice[] {
  return [
    { name: "Padi Gred A", price: 1280, unit: "RM/tan", change: 2.1 },
    { name: "Padi Gred B", price: 1150, unit: "RM/tan", change: -0.5 },
    { name: "Beras ST15", price: 3.20, unit: "RM/kg", change: 1.8 },
    { name: "Sawit (CPO)", price: 4250, unit: "RM/tan", change: -1.2 },
    { name: "Baja Urea", price: 95, unit: "RM/beg", change: 0.0 },
    { name: "Baja NPK", price: 125, unit: "RM/beg", change: 3.5 },
    { name: "Racun Rumpai", price: 45, unit: "RM/liter", change: -0.8 },
  ];
}
