import { FOOD_CATALOGUE as RAW_KITTY_CATALOGUE, type RawKittyFood } from '../../data/kittyFoodCatalogue';
import type { FoodItem } from '../../types/nutrition';

function mapRawFood(raw: RawKittyFood): FoodItem {
  return {
    id: raw.slug,
    name: raw.name,
    category: raw.category ?? 'General',
    aliases: [...raw.regional_names, ...raw.alt_names],
    servingSizeG: raw.ref_weight_g,
    servingLabel: `${raw.ref_weight_g}g`,
    calories: raw.kcal,
    proteinG: raw.protein_g,
    carbsG: raw.carbs_g,
    fatG: raw.fat_g,
    fiberG: raw.fibre_g,
    sugarG: raw.sugar_g,
    sodiumMg: raw.sodium_mg,
    micros: {
      ironMg: raw.iron_mg,
      calciumMg: raw.calcium_mg,
      vitaminCMg: raw.vit_c_mg,
      vitaminDMcg: raw.vit_d_mcg,
      potassiumMg: raw.potassium_mg,
    },
    barcode: raw.barcode ?? null,
  };
}

export const FOOD_CATALOGUE: FoodItem[] = RAW_KITTY_CATALOGUE.map(mapRawFood);

export function searchFoodCatalogue(query: string, customFoods: FoodItem[] = []): FoodItem[] {
  const q = query.trim().toLowerCase();
  const combined = [...customFoods, ...FOOD_CATALOGUE];
  if (!q) return combined;
  return combined.filter((item) => {
    if (item.name.toLowerCase().includes(q)) return true;
    if (item.category.toLowerCase().includes(q)) return true;
    if (item.barcode && item.barcode.toLowerCase() === q) return true;
    return item.aliases?.some((a) => a.toLowerCase().includes(q)) ?? false;
  });
}
