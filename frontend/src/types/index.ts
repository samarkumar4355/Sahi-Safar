export interface JourneyLeg {
  mode: 'walk' | 'metro' | 'bus' | 'erickshaw' | 'auto';
  line_id?: string;
  line_name?: string;
  line_color?: string;
  route_number?: string;
  route_title?: string;
  from_name: string;
  to_name: string;
  distance_km: number;
  duration_mins: number;
  fare: number;
  instructions: string;
  polyline: [number, number][]; // [lon, lat]
  provenance: string;
  provenance_note?: string;
}

export interface RoadmapStep {
  step_number: number;
  type: string;
  action_badge: string;
  title: string;
  description: string;
  fare_note?: string;
  duration_mins?: number;
  coords: [number, number]; // [lat, lon]
  icon?: string;
}

export interface NearestMetroInfo {
  name: string;
  distance_km: number;
  walk_duration_mins: number;
  line_name: string;
  line_color: string;
  lat: number;
  lon: number;
  instructions: string;
}

export interface JourneyOption {
  id: string;
  title: string;
  badge: 'Cheapest' | 'Fastest' | 'Less Walking' | 'Direct Ride' | 'Cab Desk' | 'Bike Taxi';
  category?: 'public_transit' | 'cabs_and_bikes' | 'road_mobility';
  total_fare: number;
  token_fare?: number;
  women_fare?: number;
  total_duration_mins: number;
  total_walking_m: number;
  transfers: number;
  primary_mode: string;
  carbon_kg: number;
  calories_burned: number;
  is_women_safety_pick?: boolean;
  women_safety_note?: string;
  provenance: string;
  provenance_note?: string;
  legs: JourneyLeg[];
  roadmap_steps?: RoadmapStep[];
  saathi_verdict: string;
  saathi_verdicts?: {
    English?: string;
    Hindi?: string;
    Hinglish?: string;
  };
  deeplinks?: {
    uber: string;
    ola: string;
    rapido: string;
    provenance?: string;
  };
}

export interface JourneyData {
  origin: { name: string; lat: number; lon: number };
  destination: { name: string; lat: number; lon: number };
  preference: string;
  preferred_language?: string;
  direct_distance_km: number;
  nearest_origin_metro?: NearestMetroInfo | null;
  nearest_dest_metro?: NearestMetroInfo | null;
  google_maps_url?: string;
  options: JourneyOption[];
  women_safety_pick?: JourneyOption;
  local_tips: string[];
  deeplinks: Record<string, string>;
  provenance_meta: Record<string, string>;
}

export interface AgentStatusStep {
  step: string;
  message: string;
  tool?: string;
  status?: string;
}

export interface UserPrefs {
  preference: 'cheapest' | 'fastest' | 'less_walking' | 'balanced' | 'safest_women';
  max_budget_inr: number;
  max_walk_m: number;
  language: 'English' | 'Hindi' | 'Hinglish';
  isWomanCommuter?: boolean;
  hasCompletedOnboarding: boolean;
}

export interface VisionVerification {
  is_verified: boolean;
  matched_type: string;
  matched_name: string;
  official_details: Record<string, any>;
  provenance: string;
}

export interface VisionResult {
  gemma_extracted_text: string;
  detected_entities: string[];
  verification: VisionVerification;
  saathi_explanation: string;
}
