export type OriginId = 'dhaka' | 'gopalganj' | 'chattogram' | 'khulna';

export type DestinationId = string;

export type Language = 'en' | 'bn';

export type ThemeMode = 'light' | 'dark';

export type TripDuration = '1d' | '2d1n' | '3d2n';

export type TravelStyle = 'budget' | 'balanced' | 'comfort';

export type TimeSlot = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export type Weekday =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export type SpotStatus = 'open' | 'caution' | 'closed_on_day';

export interface OriginCity {
  id: OriginId;
  name: string;
  banglaName: string;
}

export interface OriginRouteInfo {
  originId: OriginId;
  distanceKm: number;
  durationHours: number;
  modes: {
    budget: {
      label: string;
      roundTripPerPerson: number;
      note: string;
    };
    balanced: {
      label: string;
      roundTripPerPerson: number;
      note: string;
    };
    comfort: {
      label: string;
      roundTripPerPerson: number;
      note: string;
    };
  };
}

export interface SpotItem {
  id: string;
  name: string;
  banglaName?: string;
  cluster: string;
  clusterOrder: number;
  lat: number;
  lng: number;
  category: 'heritage' | 'nature' | 'culture' | 'landmark' | 'market' | 'beach' | 'hill';
  recommendedSlot: TimeSlot;
  visitDurationHours: number;
  entryFeeBdt: number;
  /** Vehicle capacity for shared local transport (e.g. 4 for auto/easybike, 3 for CNG, 10 for Chander Gari) */
  vehicleType: 'Easybike / Auto' | 'Rickshaw' | 'CNG Auto' | 'Chander Gari (4x4)' | 'Reserve Boat' | 'Walking';
  vehicleCapacity: number;
  /** Typical fare per vehicle from cluster hub/previous spot */
  estimatedVehicleFareBdt: number;
  localTransportTip: string;
  openingHours: string;
  offDays: Weekday[];
  seasonalNote?: string;
  lastVerified: string;
  statusTag?: string;
  highlights: string[];
  description: string;
  /** Priority 1 = must-visit core, 2 = standard, 3 = optional/distant */
  priority: 1 | 2 | 3;
  /** Minimum duration code recommended to include easily */
  minDuration: TripDuration;
  /** True for authentic lesser-known / offbeat spots curated from travel portals & local guides */
  isHiddenGem?: boolean;
  /** True when spot lies outside the main city/town core (filtered by City-core only toggle) */
  isOutskirt?: boolean;
  /** Source attribution (e.g. gov.bd portal or travel guide) */
  sourceNote?: string;
}

export interface FoodRecommendation {
  id: string;
  dishName: string;
  dishNameBn: string;
  whereToTry: string;
  whereToTryBn: string;
  bestTime: string;
  bestTimeBn: string;
  whyFamous: string;
  whyFamousBn: string;
}

export interface FoodSpot {
  id: string;
  name: string;
  area: string;
  cluster: string;
  lat: number;
  lng: number;
  mealType: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
  specialty: string;
  pricePerPerson: {
    budget: number;
    balanced: number;
    comfort: number;
  };
  note: string;
}

export interface LocalAlert {
  id: string;
  severity: 'info' | 'warning' | 'closed';
  title: string;
  detail: string;
  spotId?: string;
  lastVerified: string;
}

export interface StayOption {
  budgetPerNightRoom: number;
  balancedPerNightRoom: number;
  comfortPerNightRoom: number;
  maxGuestsPerRoom: number;
  areas: {
    budget: string;
    balanced: string;
    comfort: string;
  };
}

export interface DestinationData {
  id: DestinationId;
  name: string;
  banglaName: string;
  tagline: string;
  region: string;
  bestSeason: string;
  keywords?: string[];
  center: [number, number];
  defaultZoom: number;
  routesFromOrigin: Record<OriginId, OriginRouteInfo>;
  stay: StayOption;
  spots: SpotItem[];
  foodSpots: FoodSpot[];
  foodRecommendations?: FoodRecommendation[];
  alerts: LocalAlert[];
}

export interface TripInput {
  originId: OriginId;
  destinationId: DestinationId | null;
  budgetPerPerson: number;
  groupSize: number;
  days: number;
  nights: number;
  /** Optional legacy shorthand ('1d' | '2d1n' | '3d2n'); resolved automatically if days/nights omitted */
  duration?: TripDuration;
  travelStyle: TravelStyle;
  startWeekday: Weekday;
  startDate?: string;
  lang?: Language;
}

export interface SpotOverride {
  spotId: string;
  entryFeeBdt?: number;
  statusNote?: string;
  offDays?: Weekday[];
  reportedAt: string;
}

export interface BudgetCategoryBreakdown {
  mainTransport: number;
  stay: number;
  food: number;
  localTransport: number;
  entryFees: number;
  emergencyBuffer: number;
  estimatedTotalPerPerson: number;
  estimatedTotalGroup: number;
  userBudgetPerPerson: number;
  userBudgetGroup: number;
  differencePerPerson: number;
}

export interface CostSavingSuggestion {
  id: string;
  title: string;
  description: string;
  estimatedSavingPerPerson: number;
  action?: {
    type: 'set_style' | 'set_duration' | 'trim_distant';
    value: string;
  };
}

export interface ItineraryStop {
  id: string;
  orderNumber: number;
  dayNumber: number;
  weekday: Weekday;
  slot: TimeSlot;
  timeRange: string;
  type: 'spot' | 'food' | 'transit';
  spotId?: string;
  title: string;
  subtitle?: string;
  cluster: string;
  lat: number;
  lng: number;
  entryFeePerPerson: number;
  localFarePerPerson: number;
  localFareDetail: string;
  accessTip?: string;
  foodCostPerPerson: number;
  foodRecommendation?: string;
  openingHours?: string;
  offDays?: Weekday[];
  isClosedOnVisitDay?: boolean;
  seasonalNote?: string;
  lastVerified?: string;
  statusBadge?: string;
  highlights?: string[];
  description: string;
  userReportedNote?: string;
  isHiddenGem?: boolean;
  sourceNote?: string;
}

export interface DayPlan {
  dayNumber: number;
  weekday: Weekday;
  date?: string;
  title: string;
  clusterSummary: string;
  estimatedDaySpendPerPerson: number;
  stops: ItineraryStop[];
}

export type BudgetHealth = 'comfortable' | 'tight' | 'insufficient';

export interface GeneratedTripPlan {
  input: Omit<TripInput, 'destinationId'> & { destinationId: DestinationId };
  origin: OriginCity;
  destination: DestinationData;
  transportModeLabel: string;
  transportModeNote: string;
  stayAreaNote: string;
  nightsCount: number;
  daysCount: number;
  roomsNeeded: number;
  budget: BudgetCategoryBreakdown;
  health: BudgetHealth;
  healthMessage: string;
  suggestions: CostSavingSuggestion[];
  days: DayPlan[];
  skippedSpots: SpotItem[];
  activeAlerts: LocalAlert[];
  foodRecommendations: FoodRecommendation[];
}
