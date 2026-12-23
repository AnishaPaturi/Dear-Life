import type { FoodItem } from '../../types/nutrition';

export function validGTIN(code: string) {
  if (!/^(?:\d{8}|\d{12,14})$/.test(code)) return false;
  return [...code].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

interface Product {
  code?: string;
  product_name?: string;
  brands?: string;
  nutrition_data_per?: string;
  product_quantity_unit?: string;
  nutriments?: Record<string, unknown>;
}

export function packagedFood(code: string, p: Product): FoodItem | null {
  if (!validGTIN(code) || !p.code || String(p.code).padStart(14,'0') !== code.padStart(14,'0') ||
      typeof p.product_name !== 'string' || !p.product_name.trim()) return null;
  const nutrient = (key: string) => {
    const value = p.nutriments?.[key + '_100g'];
    if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  };
  const kj = nutrient('energy-kj');
  const kcal = nutrient('energy-kcal') ?? (kj == null ? null : kj / 4.184);
  const proteinG = nutrient('proteins'), carbsG = nutrient('carbohydrates'), fatG = nutrient('fat');
  if (kcal == null || proteinG == null || carbsG == null || fatG == null) return null;
  const salt = nutrient('salt');
  const sodium = nutrient('sodium') ?? (salt == null ? null : salt / 2.5);
  const liquid = /^(ml|l|cl)$/i.test(p.product_quantity_unit ?? '') || p.nutrition_data_per === '100ml';
  return {
    id: 'off-' + code, barcode: code, category: 'Packaged food',
    name: [p.product_name.trim(), p.brands].filter(Boolean).join(' · '),
    servingSizeG: 100, servingLabel: liquid ? '100 ml' : '100 g',
    calories: Math.round(kcal), proteinG, carbsG, fatG,
    fiberG: nutrient('fiber'), sugarG: nutrient('sugars'),
    sodiumMg: sodium == null ? null : Math.round(sodium * 1000),
  };
}

export async function fetchProduct(code: string, signal: AbortSignal) {
  if (!validGTIN(code)) throw Error('Check the barcode digits.');
  const fields = 'code,product_name,brands,product_quantity_unit,nutrition_data_per,nutriments';
  const res = await fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=' + fields, {
    signal, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: {'X-User-Agent': 'DearLife/1.0 (https://dear-life-five.vercel.app)'},
  });
  if (res.status === 404) return null;
  if (!res.ok) throw Error('Lookup unavailable');
  const { product } = await res.json();
  return product ? packagedFood(code, product) : null;
}
