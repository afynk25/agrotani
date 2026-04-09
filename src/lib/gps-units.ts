// Hyper-local GPS State Detection & Unit Logic for Malaysian agriculture

export interface StateUnitConfig {
  state: string;
  unitName: string;
  relongRatio: number; // relong per acre
  description: string;
}

const STATE_CONFIGS: Record<string, StateUnitConfig> = {
  PERLIS: {
    state: "Perlis",
    unitName: "Relong Kedah",
    relongRatio: 1.406,
    description: "1 Ekar = 1.406 Relong (MADA)",
  },
  KEDAH: {
    state: "Kedah",
    unitName: "Relong Kedah",
    relongRatio: 1.406,
    description: "1 Ekar = 1.406 Relong Kedah (MADA)",
  },
  PENANG: {
    state: "Pulau Pinang",
    unitName: "Relong Pulau Pinang",
    relongRatio: 1.322,
    description: "1 Ekar = 1.322 Relong Pulau Pinang",
  },
  PERAK: {
    state: "Perak",
    unitName: "Relong Perak (Kaki Besar)",
    relongRatio: 1.322,
    description: "1 Ekar = 1.322 Relong Perak",
  },
  SELANGOR: {
    state: "Selangor",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  NEGERI_SEMBILAN: {
    state: "Negeri Sembilan",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  MELAKA: {
    state: "Melaka",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  JOHOR: {
    state: "Johor",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  PAHANG: {
    state: "Pahang",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  TERENGGANU: {
    state: "Terengganu",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  KELANTAN: {
    state: "Kelantan",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  SABAH: {
    state: "Sabah",
    unitName: "Hektar",
    relongRatio: 0.4047, // 1 acre = 0.4047 hectare (display as hektar)
    description: "Hektar",
  },
  SARAWAK: {
    state: "Sarawak",
    unitName: "Hektar",
    relongRatio: 0.4047,
    description: "Hektar",
  },
  WP_KL: {
    state: "W.P. Kuala Lumpur",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  WP_PUTRAJAYA: {
    state: "W.P. Putrajaya",
    unitName: "Ekar",
    relongRatio: 1.0,
    description: "Ekar / Hektar",
  },
  WP_LABUAN: {
    state: "W.P. Labuan",
    unitName: "Hektar",
    relongRatio: 0.4047,
    description: "Hektar",
  },
};

// Known state bounding boxes (approximate lat/lng)
const STATE_BOUNDS: { state: string; key: string; latMin: number; latMax: number; lngMin: number; lngMax: number }[] = [
  { state: "Perlis", key: "PERLIS", latMin: 6.3, latMax: 6.75, lngMin: 100.0, lngMax: 100.5 },
  { state: "Kedah", key: "KEDAH", latMin: 5.4, latMax: 6.5, lngMin: 100.0, lngMax: 101.2 },
  { state: "Pulau Pinang", key: "PENANG", latMin: 5.1, latMax: 5.6, lngMin: 100.1, lngMax: 100.6 },
  { state: "Perak", key: "PERAK", latMin: 3.6, latMax: 5.5, lngMin: 100.5, lngMax: 101.8 },
  { state: "Selangor", key: "SELANGOR", latMin: 2.6, latMax: 3.8, lngMin: 101.0, lngMax: 102.0 },
  { state: "Negeri Sembilan", key: "NEGERI_SEMBILAN", latMin: 2.4, latMax: 3.0, lngMin: 101.7, lngMax: 102.5 },
  { state: "Melaka", key: "MELAKA", latMin: 2.0, latMax: 2.5, lngMin: 102.0, lngMax: 102.6 },
  { state: "Johor", key: "JOHOR", latMin: 1.3, latMax: 2.6, lngMin: 102.5, lngMax: 104.4 },
  { state: "Pahang", key: "PAHANG", latMin: 3.0, latMax: 4.8, lngMin: 101.5, lngMax: 103.5 },
  { state: "Terengganu", key: "TERENGGANU", latMin: 4.0, latMax: 5.8, lngMin: 102.5, lngMax: 103.8 },
  { state: "Kelantan", key: "KELANTAN", latMin: 4.5, latMax: 6.3, lngMin: 101.5, lngMax: 102.8 },
  { state: "Sabah", key: "SABAH", latMin: 4.0, latMax: 7.4, lngMin: 115.5, lngMax: 119.5 },
  { state: "Sarawak", key: "SARAWAK", latMin: 0.8, latMax: 5.1, lngMin: 109.5, lngMax: 115.8 },
  { state: "W.P. Kuala Lumpur", key: "WP_KL", latMin: 3.07, latMax: 3.24, lngMin: 101.6, lngMax: 101.76 },
  { state: "W.P. Putrajaya", key: "WP_PUTRAJAYA", latMin: 2.89, latMax: 2.96, lngMin: 101.66, lngMax: 101.72 },
  { state: "W.P. Labuan", key: "WP_LABUAN", latMin: 5.23, latMax: 5.4, lngMin: 115.17, lngMax: 115.32 },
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

// ==========================================
// SMART FARM PLANNER — MADA/KADA Standards
// ==========================================

export interface SmartCropPlan {
  crop: string;
  cropLabel: string;
  // Input needs
  seedKg: number;
  seedDescription: string;
  fertilizerDetails: { name: string; bagsOrKg: number; unit: string }[];
  pesticideLiters: number;
  seedlings: number; // for sawit/buah
  // Service costs
  serviceCosts: { name: string; cost: number; emoji: string; bookable: boolean }[];
  totalServiceCost: number;
  // Yield & revenue
  estimatedYieldTons: number;
  revenueBreakdown: { label: string; amount: number }[];
  totalRevenue: number;
  // Summary
  totalCapital: number;
  netProfit: number;
  roi: number; // percentage
}

// PADI standards (MADA/KADA guidelines)
function calculatePadiPlan(acres: number): SmartCropPlan {
  const seedKg = acres * 28; // 20kg per Relong Kedah ≈ 28kg per Acre
  const fertBags = Math.ceil(acres * 4); // 4 bags per acre (3 applications: Urea, NPK, Zink)
  const pesticide = acres * 2; // 2 liters per acre
  
  const bajak = Math.round(acres * 150);
  const tuai = Math.round(acres * 200);
  const drone = Math.round(acres * 25);
  const potongRumput = Math.round(acres * 80);
  
  const totalService = bajak + tuai + drone + potongRumput;
  const fertCost = fertBags * 95; // RM95 avg per bag
  const seedCost = Math.round(seedKg * 3.5); // RM3.50/kg
  const pesticideCost = Math.round(pesticide * 45); // RM45/liter
  const totalCapital = totalService + fertCost + seedCost + pesticideCost;
  
  const yieldTons = acres * 2.5; // 2.5 ton per acre average
  const harvestRevenue = Math.round(yieldTons * 1450); // RM1,450/ton
  const subsidy = Math.round(yieldTons * 500); // RM500/ton subsidy
  const totalRevenue = harvestRevenue + subsidy;
  
  return {
    crop: "padi",
    cropLabel: "Padi 🌾",
    seedKg: Math.round(seedKg),
    seedDescription: "28kg / Ekar (Standard MADA)",
    fertilizerDetails: [
      { name: "Urea (46-0-0)", bagsOrKg: Math.ceil(fertBags * 0.4), unit: "beg" },
      { name: "NPK (15-15-15)", bagsOrKg: Math.ceil(fertBags * 0.4), unit: "beg" },
      { name: "Zink Sulfat", bagsOrKg: Math.ceil(fertBags * 0.2), unit: "beg" },
    ],
    pesticideLiters: Math.round(pesticide),
    seedlings: 0,
    serviceCosts: [
      { name: "Bajak (Plowing)", cost: bajak, emoji: "🚜", bookable: true },
      { name: "Tuai (Harvesting)", cost: tuai, emoji: "🌾", bookable: true },
      { name: "Semburan Dron", cost: drone, emoji: "🚁", bookable: true },
      { name: "Potong Rumput", cost: potongRumput, emoji: "🌿", bookable: true },
    ],
    totalServiceCost: totalService,
    estimatedYieldTons: parseFloat(yieldTons.toFixed(2)),
    revenueBreakdown: [
      { label: "Jualan Padi (RM1,450/tan)", amount: harvestRevenue },
      { label: "Subsidi Kerajaan (RM500/tan)", amount: subsidy },
    ],
    totalRevenue,
    totalCapital,
    netProfit: totalRevenue - totalCapital,
    roi: totalCapital > 0 ? Math.round(((totalRevenue - totalCapital) / totalCapital) * 100) : 0,
  };
}

// SAWIT standards (triangular planting 9m x 9m)
function calculateSawitPlan(acres: number): SmartCropPlan {
  const trees = Math.round(acres * 55); // 55 trees per acre (9m x 9m triangle)
  const fertKgPerTree = 8; // 8kg per tree per year
  const totalFertKg = trees * fertKgPerTree;
  const fertBags = Math.ceil(totalFertKg / 50); // 50kg per bag
  const herbicide = acres * 2; // 2 liters per acre per round
  
  const upahKutip = Math.round(acres * 0.8 * 40); // 0.8 ton/acre/month × RM40/ton
  const lori = Math.round(acres * 0.8 * 20); // RM20/ton transport
  const potongRumput = Math.round(acres * 100);
  const drone = Math.round(acres * 25);
  
  const totalService = upahKutip + lori + potongRumput + drone;
  const fertCost = fertBags * 125; // RM125/bag NPK
  const herbCost = Math.round(herbicide * 45);
  const totalCapital = totalService + fertCost + herbCost;
  
  // Monthly yield: 0.8 ton/acre → annual: 9.6 ton/acre
  const monthlyYield = acres * 0.8;
  const annualYield = parseFloat((monthlyYield * 12).toFixed(2));
  const ffbPrice = 850; // RM/ton MPOB average
  const totalRevenue = Math.round(annualYield * ffbPrice);
  
  return {
    crop: "sawit",
    cropLabel: "Sawit 🌴",
    seedKg: 0,
    seedDescription: `${trees} anak pokok (jarak 9m × 9m segitiga)`,
    fertilizerDetails: [
      { name: "NPK Khas Sawit", bagsOrKg: fertBags, unit: "beg (50kg)" },
      { name: "Racun Rumput", bagsOrKg: Math.round(herbicide), unit: "liter" },
    ],
    pesticideLiters: Math.round(herbicide),
    seedlings: trees,
    serviceCosts: [
      { name: "Upah Kutip FFB", cost: upahKutip, emoji: "🧑‍🌾", bookable: true },
      { name: "Lori (Transport)", cost: lori, emoji: "🚛", bookable: true },
      { name: "Potong Rumput", cost: potongRumput, emoji: "🌿", bookable: true },
      { name: "Semburan Dron", cost: drone, emoji: "🚁", bookable: true },
    ],
    totalServiceCost: totalService,
    estimatedYieldTons: annualYield,
    revenueBreakdown: [
      { label: `Jualan FFB (RM${ffbPrice}/tan × ${annualYield} tan/tahun)`, amount: totalRevenue },
    ],
    totalRevenue,
    totalCapital,
    netProfit: totalRevenue - totalCapital,
    roi: totalCapital > 0 ? Math.round(((totalRevenue - totalCapital) / totalCapital) * 100) : 0,
  };
}

// Generic vegetable/fruit plan
function calculateGenericPlan(acres: number, crop: string): SmartCropPlan {
  const configs: Record<string, { label: string; seedPerAcre: number; fertBags: number; yieldTon: number; price: number }> = {
    cili: { label: "Cili 🌶️", seedPerAcre: 8000, fertBags: 4, yieldTon: 6, price: 4000 },
    jagung: { label: "Jagung 🌽", seedPerAcre: 24000, fertBags: 2, yieldTon: 3.2, price: 1500 },
    sayur: { label: "Sayur-sayuran 🥬", seedPerAcre: 12000, fertBags: 3, yieldTon: 10, price: 2000 },
  };
  const c = configs[crop] || configs.sayur;
  
  const seedlings = Math.round(acres * c.seedPerAcre);
  const fertBags = Math.ceil(acres * c.fertBags);
  const pesticide = acres * 3;
  
  const bajak = Math.round(acres * 150);
  const potongRumput = Math.round(acres * 80);
  const drone = Math.round(acres * 25);
  const totalService = bajak + potongRumput + drone;
  
  const fertCost = fertBags * 110;
  const seedCost = Math.round(seedlings * 0.15);
  const pesticideCost = Math.round(pesticide * 45);
  const totalCapital = totalService + fertCost + seedCost + pesticideCost;
  
  const yieldTons = parseFloat((acres * c.yieldTon).toFixed(2));
  const totalRevenue = Math.round(yieldTons * c.price);
  
  return {
    crop,
    cropLabel: c.label,
    seedKg: 0,
    seedDescription: `${seedlings.toLocaleString()} anak pokok`,
    fertilizerDetails: [
      { name: "NPK (15-15-15)", bagsOrKg: fertBags, unit: "beg" },
      { name: "Racun Perosak", bagsOrKg: Math.round(pesticide), unit: "liter" },
    ],
    pesticideLiters: Math.round(pesticide),
    seedlings,
    serviceCosts: [
      { name: "Bajak (Plowing)", cost: bajak, emoji: "🚜", bookable: true },
      { name: "Potong Rumput", cost: potongRumput, emoji: "🌿", bookable: true },
      { name: "Semburan Dron", cost: drone, emoji: "🚁", bookable: true },
    ],
    totalServiceCost: totalService,
    estimatedYieldTons: yieldTons,
    revenueBreakdown: [
      { label: `Jualan (RM${c.price.toLocaleString()}/tan)`, amount: totalRevenue },
    ],
    totalRevenue,
    totalCapital,
    netProfit: totalRevenue - totalCapital,
    roi: totalCapital > 0 ? Math.round(((totalRevenue - totalCapital) / totalCapital) * 100) : 0,
  };
}

export function calculateSmartFarmPlan(acres: number, crop: string): SmartCropPlan {
  if (crop === "padi") return calculatePadiPlan(acres);
  if (crop === "sawit") return calculateSawitPlan(acres);
  return calculateGenericPlan(acres, crop);
}

// Legacy functions (kept for backward compat)
export interface CropAnalysis {
  seedlings: number;
  fertilizerBags: number;
  estimatedYield: number;
  estimatedRevenue: number;
}

export const CROP_OPTIONS = [
  { value: "padi", label: "Padi 🌾" },
  { value: "sawit", label: "Sawit 🌴" },
  { value: "cili", label: "Cili 🌶️" },
  { value: "jagung", label: "Jagung 🌽" },
  { value: "sayur", label: "Sayur-sayuran 🥬" },
];

export function analyzeCropNeeds(hektar: number, cropType: string): CropAnalysis {
  const plan = calculateSmartFarmPlan(hektar * 2.471, cropType);
  return {
    seedlings: plan.seedlings || plan.seedKg,
    fertilizerBags: plan.fertilizerDetails.reduce((s, f) => s + f.bagsOrKg, 0),
    estimatedYield: plan.estimatedYieldTons,
    estimatedRevenue: plan.totalRevenue,
  };
}

export function calculateZakat(yieldTons: number, pricePerTon: number, isRainFed: boolean): number {
  const rate = isRainFed ? 0.10 : 0.05;
  return Math.round(yieldTons * pricePerTon * rate);
}

export function estimateMachineryCost(hektar: number): { bajak: number; tuai: number; total: number } {
  const acres = hektar * 2.471;
  const bajak = Math.round(acres * 150);
  const tuai = Math.round(acres * 200);
  return { bajak, tuai, total: bajak + tuai };
}

// Sample commodity prices for ticker
export interface CommodityPrice {
  name: string;
  price: number;
  unit: string;
  change: number;
}

export function getSamplePrices(): CommodityPrice[] {
  return [
    { name: "Padi Gred A", price: 1280, unit: "RM/tan", change: 2.1 },
    { name: "Padi Gred B", price: 1150, unit: "RM/tan", change: -0.5 },
    { name: "Beras ST15", price: 3.20, unit: "RM/kg", change: 1.8 },
    { name: "Sawit (CPO)", price: 4250, unit: "RM/tan", change: -1.2 },
    { name: "FFB Sawit", price: 850, unit: "RM/tan", change: 1.5 },
    { name: "Baja Urea", price: 95, unit: "RM/beg", change: 0.0 },
    { name: "Baja NPK", price: 125, unit: "RM/beg", change: 3.5 },
    { name: "Racun Rumpai", price: 45, unit: "RM/liter", change: -0.8 },
  ];
}
