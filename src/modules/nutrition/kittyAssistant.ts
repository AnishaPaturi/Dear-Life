import { supabase } from '../../lib/supabase';
import type { FoodItem, NutritionSourceType } from '../../types/nutrition';
import { searchFoodCatalogue } from './foodCatalogue';

type Estimate = Pick<FoodItem, 'name' | 'calories' | 'proteinG' | 'carbsG' | 'fatG'>;

export function readEstimate(input: unknown): Estimate | undefined {
  if (!input || typeof input !== 'object' || ('identified' in input && input.identified !== true)) return;
  const {name, calories, proteinG, carbsG, fatG} = input as Estimate;
  if (typeof name !== 'string' || !name.trim() || name.length > 160 ||
      ![calories, proteinG, carbsG, fatG].every(v => Number.isFinite(v) && v >= 0)) return;
  return { name: name.trim(), calories: Math.round(calories), proteinG, carbsG, fatG };
}

export function portionEstimate(meal: Estimate, fraction: number): Estimate | undefined {
  if (!Number.isFinite(fraction) || fraction <= 0 || fraction > 1) return;
  const grams = (value: number) => Math.round(value * fraction * 10) / 10;
  return { name: meal.name, calories: Math.round(meal.calories * fraction),
    proteinG: grams(meal.proteinG), carbsG: grams(meal.carbsG), fatG: grams(meal.fatG) };
}

export interface KittyAssistantResponse {
  estimate?: Estimate;
  text: string;
  sourceType: NutritionSourceType;
  disclaimer?: string;
  suggestedFoods?: Array<{ item: FoodItem; quantity: number }>;
}

/**
 * Deterministic natural-language meal parser fallback when offline or when
 * GEMINI_API_KEY is not configured on the server.
 */
export function parseMealLocally(input: string, customFoods: FoodItem[] = []): KittyAssistantResponse {
  const tokens = input
    .toLowerCase()
    .split(/,|\band\b|\+/g)
    .map((t) => t.trim())
    .filter(Boolean);

  const matches: Array<{ item: FoodItem; quantity: number }> = [];
  for (const token of tokens) {
    const qtyMatch = token.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    let quantity = qtyMatch ? parseFloat(qtyMatch[1]) : 1;
    let query = qtyMatch ? qtyMatch[2].trim() : token;
    const grams = qtyMatch && /^(?:g|grams?)(?:\s+|$)/.test(query);
    if (grams) query = query.replace(/^(?:g|grams?)(?:\s+|$)/, '');
    if (!query || !Number.isFinite(quantity) || quantity <= 0) continue;
    const found = searchFoodCatalogue(query, customFoods).filter(item =>
      [item.name, ...(item.aliases ?? [])].some(name => name.toLowerCase().includes(query)));
    if (grams && found.length) quantity /= found[0].servingSizeG;
    if (found.length > 0) {
      matches.push({ item: found[0], quantity });
    }
  }

  if (matches.length === 0) {
    return {
      text: 'I could not match that to a food in your local catalogue. Try naming an item like "150 g brown rice and 1 plain dosa", or add it as a custom food.',
      sourceType: 'database',
    };
  }

  const summary = matches.map((m) => `${m.quantity}x ${m.item.name} (${Math.round(m.item.calories * m.quantity)} kcal)`).join(', ');
  return {
    text: `Matched from your catalogue: ${summary}. Review and confirm to log.`,
    sourceType: 'database',
    suggestedFoods: matches,
  };
}

export async function askKittyAssistant(
  action: 'parse_meal' | 'suggest_meal' | 'analyze_image' | 'chat',
  prompt: string,
  options?: { imageBase64?: string; mimeType?: string; customFoods?: FoodItem[] },
): Promise<KittyAssistantResponse> {
  if (action === 'analyze_image' && !options?.imageBase64) {
    return { text: 'Choose a photo first.', sourceType: 'database' };
  }
  if (supabase && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const { data, error } = await supabase.functions.invoke('gemini-nutrition', {
        body: {
          action,
          prompt,
          imageBase64: options?.imageBase64,
          mimeType: options?.mimeType,
        },
      });
      if (error && action === 'analyze_image') {
        const status = error.context?.status;
        const text = status === 401 ? 'Sign in again to analyze photos.'
          : status === 504 ? 'Analysis timed out. Retry this photo or type the meal.'
          : status === 400 ? 'Choose a smaller JPEG, PNG or WebP photo.'
          : 'Photo analysis failed. Retry this photo or type the meal.';
        return {text, sourceType:'database'};
      }
      if (!error && typeof data?.text === 'string' && data.text.trim()) {
        return {
          text: data.text,
          estimate: readEstimate(data.estimate),
          sourceType: 'ai_estimated',
          disclaimer: data.disclaimer ?? 'AI-estimated values — please review before saving.',
        };
      }
    } catch {
      // Fall through to deterministic local parser
    }
  }

  if (action === 'parse_meal') {
    const local = parseMealLocally(prompt, options?.customFoods);
    return { ...local, disclaimer: 'Using the local food catalogue. Gemini is unavailable.' };
  }

  if (supabase && typeof navigator !== 'undefined' && navigator.onLine) {
    return { text: 'Photo analysis is unavailable. Type a meal to search the local catalogue.', sourceType: 'database' };
  }
  return {
    text: 'Nourishment AI Coach is currently in offline mode. You can still log meals using natural-language catalogue matching (e.g. "150 g brown rice and 1 bowl dal tadka").',
    sourceType: 'database',
  };
}
