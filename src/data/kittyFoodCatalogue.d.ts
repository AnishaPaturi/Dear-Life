export interface RawKittyFood {
  slug: string;
  name: string;
  category: string;
  regional_names: string[];
  alt_names: string[];
  ref_weight_g: number;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number | null;
  sugar_g: number | null;
  sodium_mg: number | null;
  iron_mg: number | null;
  calcium_mg: number | null;
  vit_c_mg: number | null;
  vit_d_mcg: number | null;
  potassium_mg: number | null;
  barcode?: string | null;
}

export const NUTRIENT_KEYS: string[];
export const NUTRIENT_META: Record<string, { label: string; unit: string; group: string }>;
export const FOOD_CATALOGUE: RawKittyFood[];
