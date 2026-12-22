// Shared legally sourced nutrition catalogue (per 100g reference unless noted).
// Sources: USDA FoodData Central (Public Domain SR Legacy / Foundation Foods),
// IFCT 2017 / NIN Indian Food Composition reference summaries, and clearly tagged
// recipe-derived estimates. Unknown nutrients are strictly null, never 0.

export const NUTRIENT_KEYS = [
  'kcal',
  'protein_g',
  'carbs_g',
  'fat_g',
  'fibre_g',
  'sugar_g',
  'added_sugar_g',
  'sat_fat_g',
  'sodium_mg',
  'calcium_mg',
  'iron_mg',
  'magnesium_mg',
  'potassium_mg',
  'zinc_mg',
  'vit_a_mcg',
  'vit_b12_mcg',
  'vit_c_mg',
  'vit_d_mcg',
  'folate_mcg'
];

export const NUTRIENT_META = {
  kcal: { label: 'Calories', unit: 'kcal', group: 'macro' },
  protein_g: { label: 'Protein', unit: 'g', group: 'macro' },
  carbs_g: { label: 'Carbs', unit: 'g', group: 'macro' },
  fat_g: { label: 'Fat', unit: 'g', group: 'macro' },
  fibre_g: { label: 'Fibre', unit: 'g', group: 'macro' },
  sugar_g: { label: 'Total sugar', unit: 'g', group: 'macro' },
  added_sugar_g: { label: 'Added sugar', unit: 'g', group: 'macro' },
  sat_fat_g: { label: 'Saturated fat', unit: 'g', group: 'macro' },
  sodium_mg: { label: 'Sodium', unit: 'mg', group: 'micro' },
  calcium_mg: { label: 'Calcium', unit: 'mg', group: 'micro' },
  iron_mg: { label: 'Iron', unit: 'mg', group: 'micro' },
  magnesium_mg: { label: 'Magnesium', unit: 'mg', group: 'micro' },
  potassium_mg: { label: 'Potassium', unit: 'mg', group: 'micro' },
  zinc_mg: { label: 'Zinc', unit: 'mg', group: 'micro' },
  vit_a_mcg: { label: 'Vitamin A', unit: 'mcg', group: 'micro' },
  vit_b12_mcg: { label: 'Vitamin B12', unit: 'mcg', group: 'micro' },
  vit_c_mg: { label: 'Vitamin C', unit: 'mg', group: 'micro' },
  vit_d_mcg: { label: 'Vitamin D', unit: 'mcg', group: 'micro' },
  folate_mcg: { label: 'Folate', unit: 'mcg', group: 'micro' }
};

export const FOOD_CATEGORIES = [
  'Rice and grains',
  'Legumes and pulses',
  'South Indian breakfast',
  'Vegetable curries',
  'Chutneys and podis',
  'Snacks',
  'Fruits',
  'Desserts',
  'Beverages',
  'Vegetarian protein sources',
  'Restaurant and packaged'
];

function item(def) {
  return {
    regional_names: [],
    alt_names: [],
    food_state: 'cooked',
    prep_method: 'boiled / steamed',
    ref_weight_g: 100,
    household_servings: [],
    kcal: null,
    protein_g: null,
    carbs_g: null,
    fat_g: null,
    fibre_g: null,
    sugar_g: null,
    added_sugar_g: null,
    sat_fat_g: null,
    sodium_mg: null,
    calcium_mg: null,
    iron_mg: null,
    magnesium_mg: null,
    potassium_mg: null,
    zinc_mg: null,
    vit_a_mcg: null,
    vit_b12_mcg: null,
    vit_c_mg: null,
    vit_d_mcg: null,
    folate_mcg: null,
    ingredients: [],
    allergens: [],
    source: 'USDA FoodData Central (SR Legacy)',
    verification_status: 'reference',
    ...def
  };
}

export const FOOD_CATALOGUE = [
  // ---------------- RICE AND GRAINS ----------------
  item({
    slug: 'brown-rice-cooked',
    name: 'Brown rice (cooked)',
    regional_names: ['Mudi biyyam annam', 'Dampudu biyyam'],
    alt_names: ['Brown rice', 'Boiled brown rice', 'Steamed brown rice'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup cooked (195 g)', grams: 195 },
      { unit: 'small', label: 'Small portion (120 g)', grams: 120 },
      { unit: 'medium', label: 'Medium portion (180 g)', grams: 180 },
      { unit: 'large', label: 'Large portion (260 g)', grams: 260 }
    ],
    kcal: 123, protein_g: 2.74, carbs_g: 25.58, fat_g: 0.97, fibre_g: 1.6,
    sugar_g: 0.24, added_sugar_g: 0, sat_fat_g: 0.26, sodium_mg: 4,
    calcium_mg: 3, iron_mg: 0.56, magnesium_mg: 39, potassium_mg: 86, zinc_mg: 0.71,
    vit_a_mcg: 0, vit_b12_mcg: 0, vit_c_mg: 0, vit_d_mcg: 0, folate_mcg: 9,
    ingredients: ['brown rice', 'water']
  }),
  item({
    slug: 'brown-rice-raw',
    name: 'Brown rice (raw)',
    regional_names: ['Pachi dampudu biyyam'],
    alt_names: ['Uncooked brown rice'],
    category: 'Rice and grains',
    food_state: 'raw',
    prep_method: 'raw dry grain',
    household_servings: [
      { unit: 'cup', label: '1 cup raw (185 g)', grams: 185 },
      { unit: 'tbsp', label: '1 tbsp raw (12 g)', grams: 12 }
    ],
    kcal: 367, protein_g: 7.54, carbs_g: 76.25, fat_g: 3.2, fibre_g: 3.6,
    sugar_g: 0.66, added_sugar_g: 0, sat_fat_g: 0.64, sodium_mg: 5,
    calcium_mg: 9, iron_mg: 1.29, magnesium_mg: 116, potassium_mg: 250, zinc_mg: 1.76,
    vit_a_mcg: 0, vit_b12_mcg: 0, vit_c_mg: 0, vit_d_mcg: 0, folate_mcg: 23,
    ingredients: ['brown rice']
  }),
  item({
    slug: 'white-rice-cooked',
    name: 'White rice (cooked)',
    regional_names: ['Annam', 'Tella annam', 'Sona masoori cooked'],
    alt_names: ['White rice', 'Steamed white rice'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'steamed',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (165 g)', grams: 165 },
      { unit: 'cup', label: '1 cup cooked (158 g)', grams: 158 },
      { unit: 'small', label: 'Small portion (110 g)', grams: 110 },
      { unit: 'medium', label: 'Medium portion (165 g)', grams: 165 },
      { unit: 'large', label: 'Large portion (240 g)', grams: 240 }
    ],
    kcal: 130, protein_g: 2.69, carbs_g: 28.17, fat_g: 0.28, fibre_g: 0.4,
    sugar_g: 0.05, added_sugar_g: 0, sat_fat_g: 0.08, sodium_mg: 1,
    calcium_mg: 10, iron_mg: 0.2, magnesium_mg: 12, potassium_mg: 35, zinc_mg: 0.49,
    vit_a_mcg: 0, vit_b12_mcg: 0, vit_c_mg: 0, vit_d_mcg: 0, folate_mcg: 3,
    ingredients: ['white rice', 'water']
  }),
  item({
    slug: 'red-rice-cooked',
    name: 'Red rice / Matta rice (cooked)',
    regional_names: ['Erra biyyam annam', 'Matta rice'],
    alt_names: ['Red matta rice'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup cooked (190 g)', grams: 190 }
    ],
    kcal: 118, protein_g: 2.6, carbs_g: 24.8, fat_g: 0.8, fibre_g: 1.8,
    iron_mg: 0.7, magnesium_mg: 36, potassium_mg: 82,
    ingredients: ['red rice', 'water'],
    source: 'IFCT 2017 / NIN Reference (cooked yield estimate)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'foxtail-millet-cooked',
    name: 'Foxtail millet (cooked)',
    regional_names: ['Korralu annam', 'Korra'],
    alt_names: ['Millet cooked', 'Korralu'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (170 g)', grams: 170 },
      { unit: 'cup', label: '1 cup cooked (174 g)', grams: 174 }
    ],
    kcal: 119, protein_g: 3.51, carbs_g: 23.67, fat_g: 1.0, fibre_g: 1.3,
    magnesium_mg: 21, potassium_mg: 62, iron_mg: 0.63, folate_mcg: 19,
    ingredients: ['foxtail millet', 'water']
  }),
  item({
    slug: 'ragi-mudde-ball',
    name: 'Ragi sangati / Finger millet ball',
    regional_names: ['Ragi sangati', 'Ragi mudde'],
    alt_names: ['Finger millet porridge ball'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'boiled and kneaded',
    household_servings: [
      { unit: 'piece', label: '1 medium ball (180 g)', grams: 180 },
      { unit: 'small', label: '1 small ball (130 g)', grams: 130 }
    ],
    kcal: 112, protein_g: 2.4, carbs_g: 23.8, fat_g: 0.5, fibre_g: 3.2,
    calcium_mg: 98, iron_mg: 1.3,
    ingredients: ['finger millet flour', 'water'],
    source: 'IFCT 2017 / NIN Reference (cooked yield estimate)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'oats-cooked-water',
    name: 'Rolled oats (cooked in water)',
    regional_names: ['Oats porridge'],
    alt_names: ['Oatmeal', 'Cooked oats'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'boiled in water',
    household_servings: [
      { unit: 'bowl', label: '1 bowl (220 g)', grams: 220 },
      { unit: 'cup', label: '1 cup cooked (234 g)', grams: 234 }
    ],
    kcal: 71, protein_g: 2.54, carbs_g: 12.0, fat_g: 1.52, fibre_g: 1.7,
    sugar_g: 0.27, added_sugar_g: 0, sat_fat_g: 0.27, sodium_mg: 2,
    calcium_mg: 9, iron_mg: 0.9, magnesium_mg: 27, potassium_mg: 70, zinc_mg: 0.72,
    ingredients: ['rolled oats', 'water']
  }),
  item({
    slug: 'quinoa-cooked',
    name: 'Quinoa (cooked)',
    regional_names: ['Quinoa'],
    alt_names: ['Boiled quinoa'],
    category: 'Rice and grains',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (170 g)', grams: 170 },
      { unit: 'cup', label: '1 cup cooked (185 g)', grams: 185 }
    ],
    kcal: 120, protein_g: 4.4, carbs_g: 21.3, fat_g: 1.92, fibre_g: 2.8,
    sugar_g: 0.87, added_sugar_g: 0, sat_fat_g: 0.23, sodium_mg: 7,
    calcium_mg: 17, iron_mg: 1.49, magnesium_mg: 64, potassium_mg: 172, zinc_mg: 1.09, folate_mcg: 42,
    ingredients: ['quinoa', 'water']
  }),
  item({
    slug: 'chapati-whole-wheat',
    name: 'Whole wheat chapati / roti',
    regional_names: ['Chapati', 'Phulka', 'Roti'],
    alt_names: ['Wheat roti'],
    category: 'Rice and grains',
    food_state: 'prepared',
    prep_method: 'dry roasted on tawa',
    household_servings: [
      { unit: 'piece', label: '1 medium chapati (35 g)', grams: 35 },
      { unit: 'small', label: '1 small phulka (28 g)', grams: 28 },
      { unit: 'large', label: '1 large chapati (48 g)', grams: 48 }
    ],
    kcal: 297, protein_g: 9.8, carbs_g: 55.6, fat_g: 3.7, fibre_g: 8.6,
    sodium_mg: 290, calcium_mg: 30, iron_mg: 3.1,
    ingredients: ['whole wheat flour', 'water', 'oil'],
    allergens: ['wheat', 'gluten'],
    source: 'USDA / IFCT Reference (recipe estimate)',
    verification_status: 'estimated'
  }),

  // ---------------- LEGUMES AND PULSES ----------------
  item({
    slug: 'red-bobbarlu-cooked',
    name: 'Red bobbarlu / Cowpeas (cooked)',
    regional_names: ['Bobbarlu', 'Alasandalu', 'Lobia', 'Karamani'],
    alt_names: ['Red cowpeas', 'Black-eyed peas red', 'Alasandalu curry base'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'boiled without salt',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (170 g)', grams: 170 },
      { unit: 'cup', label: '1 cup cooked (171 g)', grams: 171 },
      { unit: 'small', label: 'Small bowl (120 g)', grams: 120 },
      { unit: 'large', label: 'Large bowl (240 g)', grams: 240 }
    ],
    kcal: 116, protein_g: 7.73, carbs_g: 20.76, fat_g: 0.53, fibre_g: 6.5,
    sugar_g: 3.3, added_sugar_g: 0, sat_fat_g: 0.14, sodium_mg: 4,
    calcium_mg: 24, iron_mg: 2.51, magnesium_mg: 53, potassium_mg: 278, zinc_mg: 1.29,
    vit_a_mcg: 1, vit_b12_mcg: 0, vit_c_mg: 0.4, vit_d_mcg: 0, folate_mcg: 208,
    ingredients: ['red cowpeas', 'water']
  }),
  item({
    slug: 'red-bobbarlu-raw',
    name: 'Red bobbarlu / Cowpeas (raw dry)',
    regional_names: ['Pachi bobbarlu', 'Alasandalu'],
    alt_names: ['Dry cowpeas'],
    category: 'Legumes and pulses',
    food_state: 'raw',
    prep_method: 'raw dry pulse',
    household_servings: [
      { unit: 'cup', label: '1 cup dry (167 g)', grams: 167 },
      { unit: 'tbsp', label: '1 tbsp dry (11 g)', grams: 11 }
    ],
    kcal: 336, protein_g: 23.52, carbs_g: 60.03, fat_g: 1.26, fibre_g: 10.6,
    calcium_mg: 110, iron_mg: 8.27, magnesium_mg: 184, potassium_mg: 1112, zinc_mg: 3.37, folate_mcg: 633,
    ingredients: ['red cowpeas']
  }),
  item({
    slug: 'rajma-cooked',
    name: 'Rajma / Red kidney beans (cooked)',
    regional_names: ['Rajma', 'Chikkudu ginjalu'],
    alt_names: ['Kidney beans boiled', 'Rajma masala base'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup cooked (177 g)', grams: 177 },
      { unit: 'small', label: 'Small bowl (125 g)', grams: 125 },
      { unit: 'large', label: 'Large bowl (250 g)', grams: 250 }
    ],
    kcal: 127, protein_g: 8.67, carbs_g: 22.8, fat_g: 0.5, fibre_g: 6.4,
    sugar_g: 0.32, added_sugar_g: 0, sat_fat_g: 0.07, sodium_mg: 2,
    calcium_mg: 28, iron_mg: 2.94, magnesium_mg: 45, potassium_mg: 403, zinc_mg: 1.07,
    vit_a_mcg: 0, vit_b12_mcg: 0, vit_c_mg: 1.2, vit_d_mcg: 0, folate_mcg: 130,
    ingredients: ['red kidney beans', 'water']
  }),
  item({
    slug: 'rajma-raw',
    name: 'Rajma / Red kidney beans (raw dry)',
    regional_names: ['Pachi rajma'],
    alt_names: ['Dry kidney beans'],
    category: 'Legumes and pulses',
    food_state: 'raw',
    prep_method: 'raw dry bean',
    household_servings: [
      { unit: 'cup', label: '1 cup dry (184 g)', grams: 184 }
    ],
    kcal: 333, protein_g: 23.58, carbs_g: 60.01, fat_g: 0.83, fibre_g: 24.9,
    calcium_mg: 143, iron_mg: 8.2, magnesium_mg: 140, potassium_mg: 1406, zinc_mg: 2.79, folate_mcg: 394,
    ingredients: ['red kidney beans']
  }),
  item({
    slug: 'green-gram-cooked',
    name: 'Green gram / Whole moong (cooked)',
    regional_names: ['Pesalu', 'Pachapesalu', 'Moong'],
    alt_names: ['Mung beans cooked', 'Boiled pesalu'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup cooked (202 g)', grams: 202 }
    ],
    kcal: 105, protein_g: 7.02, carbs_g: 19.15, fat_g: 0.38, fibre_g: 7.6,
    sugar_g: 2.0, added_sugar_g: 0, sat_fat_g: 0.12, sodium_mg: 2,
    calcium_mg: 27, iron_mg: 1.4, magnesium_mg: 48, potassium_mg: 266, zinc_mg: 0.84,
    vit_a_mcg: 1, vit_b12_mcg: 0, vit_c_mg: 1.0, vit_d_mcg: 0, folate_mcg: 159,
    ingredients: ['whole green gram', 'water']
  }),
  item({
    slug: 'green-gram-raw',
    name: 'Green gram / Whole moong (raw dry)',
    regional_names: ['Pachi pesalu'],
    alt_names: ['Dry mung beans'],
    category: 'Legumes and pulses',
    food_state: 'raw',
    prep_method: 'raw dry pulse',
    household_servings: [
      { unit: 'cup', label: '1 cup dry (207 g)', grams: 207 }
    ],
    kcal: 347, protein_g: 23.86, carbs_g: 62.62, fat_g: 1.15, fibre_g: 16.3,
    calcium_mg: 132, iron_mg: 6.74, magnesium_mg: 189, potassium_mg: 1246, zinc_mg: 2.68, folate_mcg: 625,
    ingredients: ['whole green gram']
  }),
  item({
    slug: 'nalla-senagalu-cooked',
    name: 'Nalla senagalu / Black chana (cooked)',
    regional_names: ['Nalla senagalu', 'Kala chana', 'Desi chana'],
    alt_names: ['Black chickpeas boiled', 'Kala chana sundal base'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (165 g)', grams: 165 },
      { unit: 'cup', label: '1 cup cooked (164 g)', grams: 164 }
    ],
    kcal: 164, protein_g: 8.86, carbs_g: 27.42, fat_g: 2.59, fibre_g: 7.6,
    sugar_g: 4.8, added_sugar_g: 0, sat_fat_g: 0.27, sodium_mg: 7,
    calcium_mg: 49, iron_mg: 2.89, magnesium_mg: 48, potassium_mg: 291, zinc_mg: 1.53,
    vit_a_mcg: 1, vit_b12_mcg: 0, vit_c_mg: 1.3, vit_d_mcg: 0, folate_mcg: 172,
    ingredients: ['black chickpeas', 'water']
  }),
  item({
    slug: 'nalla-senagalu-raw',
    name: 'Nalla senagalu / Black chana (raw dry)',
    regional_names: ['Pachi nalla senagalu'],
    alt_names: ['Dry kala chana'],
    category: 'Legumes and pulses',
    food_state: 'raw',
    prep_method: 'raw dry pulse',
    household_servings: [
      { unit: 'cup', label: '1 cup dry (200 g)', grams: 200 }
    ],
    kcal: 364, protein_g: 19.3, carbs_g: 60.65, fat_g: 6.04, fibre_g: 17.4,
    calcium_mg: 105, iron_mg: 6.24, magnesium_mg: 115, potassium_mg: 875, zinc_mg: 3.43, folate_mcg: 557,
    ingredients: ['black chickpeas']
  }),
  item({
    slug: 'toor-dal-cooked',
    name: 'Toor dal / Kandi pappu (cooked plain)',
    regional_names: ['Kandi pappu', 'Mudda pappu', 'Arhar dal'],
    alt_names: ['Pigeon peas cooked', 'Plain dal'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'pressure cooked',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup cooked (198 g)', grams: 198 }
    ],
    kcal: 121, protein_g: 6.76, carbs_g: 23.26, fat_g: 0.38, fibre_g: 6.7,
    calcium_mg: 43, iron_mg: 1.1, magnesium_mg: 46, potassium_mg: 384, zinc_mg: 0.89, folate_mcg: 111,
    ingredients: ['pigeon peas', 'water']
  }),
  item({
    slug: 'kabuli-chana-cooked',
    name: 'Kabuli chana / Chickpeas (cooked)',
    regional_names: ['Tella senagalu', 'Chole'],
    alt_names: ['Garbanzo beans cooked'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (165 g)', grams: 165 },
      { unit: 'cup', label: '1 cup cooked (164 g)', grams: 164 }
    ],
    kcal: 164, protein_g: 8.86, carbs_g: 27.42, fat_g: 2.59, fibre_g: 7.6,
    calcium_mg: 49, iron_mg: 2.89, magnesium_mg: 48, potassium_mg: 291, zinc_mg: 1.53, folate_mcg: 172,
    ingredients: ['chickpeas', 'water']
  }),
  item({
    slug: 'masoor-dal-cooked',
    name: 'Masoor dal / Red lentils (cooked)',
    regional_names: ['Erra kandi pappu', 'Masoor dal'],
    alt_names: ['Boiled lentils'],
    category: 'Legumes and pulses',
    food_state: 'cooked',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup cooked (198 g)', grams: 198 }
    ],
    kcal: 116, protein_g: 9.02, carbs_g: 20.13, fat_g: 0.38, fibre_g: 7.9,
    calcium_mg: 19, iron_mg: 3.33, magnesium_mg: 36, potassium_mg: 369, zinc_mg: 1.27, folate_mcg: 181,
    ingredients: ['red lentils', 'water']
  }),

  // ---------------- SOUTH INDIAN BREAKFAST ----------------
  item({
    slug: 'pesarattu-plain',
    name: 'Pesarattu (green gram dosa)',
    regional_names: ['Pesarattu', 'Pesara dosa'],
    alt_names: ['Moong dal dosa', 'Pesarattu plain'],
    category: 'South Indian breakfast',
    food_state: 'prepared',
    prep_method: 'griddle roasted with light oil',
    household_servings: [
      { unit: 'piece', label: '1 medium pesarattu (95 g)', grams: 95 },
      { unit: 'small', label: '1 small pesarattu (75 g)', grams: 75 },
      { unit: 'large', label: '1 large pesarattu (125 g)', grams: 125 }
    ],
    kcal: 168, protein_g: 7.9, carbs_g: 24.5, fat_g: 4.1, fibre_g: 4.8,
    sugar_g: 1.5, added_sugar_g: 0, sat_fat_g: 0.7, sodium_mg: 260,
    calcium_mg: 32, iron_mg: 1.9, magnesium_mg: 44, potassium_mg: 280, folate_mcg: 95,
    ingredients: ['whole green gram', 'ginger', 'green chilli', 'cumin', 'cooking oil'],
    source: 'Recipe-derived estimate (green gram batter + 1 tsp oil per 2 pieces)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'idli-steamed',
    name: 'Idli (steamed rice-urad cake)',
    regional_names: ['Idli'],
    alt_names: ['Steamed idli'],
    category: 'South Indian breakfast',
    food_state: 'prepared',
    prep_method: 'steamed',
    household_servings: [
      { unit: 'piece', label: '1 medium idli (45 g)', grams: 45 },
      { unit: 'small', label: '1 mini idli (20 g)', grams: 20 },
      { unit: 'large', label: '1 large idli (65 g)', grams: 65 }
    ],
    kcal: 146, protein_g: 4.6, carbs_g: 29.8, fat_g: 0.7, fibre_g: 1.4,
    sodium_mg: 210, calcium_mg: 14, iron_mg: 0.7,
    ingredients: ['parboiled rice', 'urad dal', 'water', 'salt'],
    source: 'Recipe-derived estimate (3:1 rice to urad batter)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'plain-dosa',
    name: 'Plain dosa',
    regional_names: ['Dosa', 'Sada dosa'],
    alt_names: ['Rice lentil crepe'],
    category: 'South Indian breakfast',
    food_state: 'prepared',
    prep_method: 'tawa roasted',
    household_servings: [
      { unit: 'piece', label: '1 medium dosa (90 g)', grams: 90 },
      { unit: 'large', label: '1 crispy restaurant dosa (130 g)', grams: 130 }
    ],
    kcal: 185, protein_g: 4.8, carbs_g: 32.0, fat_g: 4.1, fibre_g: 1.5,
    sodium_mg: 270, calcium_mg: 15, iron_mg: 0.8,
    ingredients: ['rice', 'urad dal', 'fenugreek', 'oil', 'salt'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'ragi-dosa',
    name: 'Ragi dosa',
    regional_names: ['Ragi attu', 'Ragi dosa'],
    alt_names: ['Finger millet crepe'],
    category: 'South Indian breakfast',
    food_state: 'prepared',
    prep_method: 'tawa roasted',
    household_servings: [
      { unit: 'piece', label: '1 medium ragi dosa (90 g)', grams: 90 }
    ],
    kcal: 175, protein_g: 4.4, carbs_g: 30.2, fat_g: 3.9, fibre_g: 3.1,
    calcium_mg: 88, iron_mg: 1.5,
    ingredients: ['ragi flour', 'rice flour', 'onion', 'cumin', 'oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'poha-atukulu',
    name: 'Vegetable poha / Atukulu upma',
    regional_names: ['Atukulu', 'Atukula upma', 'Kanda poha'],
    alt_names: ['Flattened rice upma'],
    category: 'South Indian breakfast',
    food_state: 'prepared',
    prep_method: 'sauteed and steamed',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (160 g)', grams: 160 },
      { unit: 'cup', label: '1 cup (150 g)', grams: 150 }
    ],
    kcal: 145, protein_g: 3.1, carbs_g: 24.5, fat_g: 3.8, fibre_g: 1.8,
    iron_mg: 1.9,
    ingredients: ['flattened rice', 'onion', 'peas', 'peanuts', 'mustard seeds', 'oil'],
    allergens: ['peanuts'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'sambar-vegetable',
    name: 'Vegetable sambar',
    regional_names: ['Sambar', 'Kooragayala pappu charu'],
    alt_names: ['South Indian lentil vegetable stew'],
    category: 'South Indian breakfast',
    food_state: 'cooked',
    prep_method: 'simmered',
    household_servings: [
      { unit: 'bowl', label: '1 katori / bowl (150 g)', grams: 150 },
      { unit: 'cup', label: '1 cup (220 g)', grams: 220 }
    ],
    kcal: 62, protein_g: 2.8, carbs_g: 9.2, fat_g: 1.5, fibre_g: 2.3,
    sodium_mg: 240, potassium_mg: 185,
    ingredients: ['toor dal', 'tamarind', 'drumstick', 'carrot', 'onion', 'sambar powder', 'oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'pongal-ven',
    name: 'Ven pongal / Katte pongali',
    regional_names: ['Katte pongali', 'Ven pongal'],
    alt_names: ['Savory rice moong khichdi'],
    category: 'South Indian breakfast',
    food_state: 'cooked',
    prep_method: 'pressure cooked with tempering',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 }
    ],
    kcal: 158, protein_g: 4.5, carbs_g: 22.8, fat_g: 5.4, fibre_g: 1.4,
    ingredients: ['rice', 'split moong dal', 'black pepper', 'cumin', 'ghee or oil', 'cashew'],
    allergens: ['milk', 'tree nuts'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),

  // ---------------- VEGETABLE CURRIES ----------------
  item({
    slug: 'mixed-vegetable-curry',
    name: 'Mixed vegetable curry (home-style)',
    regional_names: ['Kooragayala koora', 'Mix veg curry'],
    alt_names: ['Vegetable curry', 'Vegetable poriyal'],
    category: 'Vegetable curries',
    food_state: 'cooked',
    prep_method: 'sauteed and simmered',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (160 g)', grams: 160 },
      { unit: 'cup', label: '1 cup (170 g)', grams: 170 }
    ],
    kcal: 78, protein_g: 2.2, carbs_g: 9.8, fat_g: 3.4, fibre_g: 3.1,
    vit_a_mcg: 110, vit_c_mg: 18, potassium_mg: 230,
    ingredients: ['carrot', 'beans', 'peas', 'tomato', 'onion', 'spices', 'oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'bendakaya-fry',
    name: 'Bendakaya fry / Okra stir-fry',
    regional_names: ['Bendakaya vepudu', 'Bhindi fry'],
    alt_names: ['Okra poriyal', 'Ladies finger curry'],
    category: 'Vegetable curries',
    food_state: 'cooked',
    prep_method: 'pan stir-fried',
    household_servings: [
      { unit: 'bowl', label: '1 bowl (130 g)', grams: 130 },
      { unit: 'cup', label: '1 cup (140 g)', grams: 140 }
    ],
    kcal: 86, protein_g: 2.1, carbs_g: 8.6, fat_g: 4.9, fibre_g: 3.4,
    vit_c_mg: 19, folate_mcg: 48, calcium_mg: 74,
    ingredients: ['okra', 'onion', 'turmeric', 'chilli powder', 'cooking oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'palak-dal',
    name: 'Palak dal / Palakura pappu',
    regional_names: ['Palakura pappu', 'Palak dal'],
    alt_names: ['Spinach lentil curry'],
    category: 'Vegetable curries',
    food_state: 'cooked',
    prep_method: 'pressure cooked with tempering',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 },
      { unit: 'cup', label: '1 cup (200 g)', grams: 200 }
    ],
    kcal: 94, protein_g: 5.2, carbs_g: 13.4, fat_g: 2.2, fibre_g: 4.1,
    iron_mg: 1.9, folate_mcg: 92, vit_a_mcg: 185, calcium_mg: 56,
    ingredients: ['toor dal', 'spinach', 'garlic', 'cumin', 'turmeric', 'oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'tomato-pappu',
    name: 'Tomato pappu / Andhra tomato dal',
    regional_names: ['Tomato pappu'],
    alt_names: ['Tomato lentil curry'],
    category: 'Vegetable curries',
    food_state: 'cooked',
    prep_method: 'pressure cooked',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (180 g)', grams: 180 }
    ],
    kcal: 98, protein_g: 5.1, carbs_g: 14.5, fat_g: 2.2, fibre_g: 3.8,
    potassium_mg: 245, folate_mcg: 68,
    ingredients: ['toor dal', 'tomato', 'onion', 'green chilli', 'tamarind', 'oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'gutti-vankaya',
    name: 'Vankaya curry / Eggplant curry',
    regional_names: ['Vankaya koora', 'Gutti vankaya'],
    alt_names: ['Brinjal curry'],
    category: 'Vegetable curries',
    food_state: 'cooked',
    prep_method: 'pan braised',
    household_servings: [
      { unit: 'bowl', label: '1 bowl (150 g)', grams: 150 }
    ],
    kcal: 112, protein_g: 2.9, carbs_g: 9.5, fat_g: 7.2, fibre_g: 3.4,
    ingredients: ['eggplant', 'peanuts', 'sesame', 'onion', 'tamarind', 'oil'],
    allergens: ['peanuts', 'sesame'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'rasam-pepper',
    name: 'Tomato pepper rasam',
    regional_names: ['Charu', 'Miriyala charu', 'Rasam'],
    alt_names: ['Spiced tamarind tomato soup'],
    category: 'Vegetable curries',
    food_state: 'cooked',
    prep_method: 'simmered',
    household_servings: [
      { unit: 'bowl', label: '1 bowl (180 ml)', grams: 180 },
      { unit: 'cup', label: '1 cup (220 ml)', grams: 220 }
    ],
    kcal: 24, protein_g: 0.7, carbs_g: 3.8, fat_g: 0.7, fibre_g: 0.6,
    sodium_mg: 210, vit_c_mg: 6,
    ingredients: ['tomato', 'tamarind', 'black pepper', 'cumin', 'garlic', 'curry leaves'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),

  // ---------------- CHUTNEYS AND PODIS ----------------
  item({
    slug: 'peanut-chutney',
    name: 'Peanut chutney (Palli pachadi)',
    regional_names: ['Palli chutney', 'Verusenaga pachadi'],
    alt_names: ['Groundnut chutney'],
    category: 'Chutneys and podis',
    food_state: 'prepared',
    prep_method: 'roasted and ground',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp (18 g)', grams: 18 },
      { unit: 'bowl', label: '1 small katori (50 g)', grams: 50 }
    ],
    kcal: 245, protein_g: 9.8, carbs_g: 10.5, fat_g: 19.2, fibre_g: 3.2,
    magnesium_mg: 64, potassium_mg: 260,
    ingredients: ['peanuts', 'green chilli', 'garlic', 'tamarind', 'salt', 'oil'],
    allergens: ['peanuts'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'coconut-chutney',
    name: 'Fresh coconut chutney',
    regional_names: ['Kobbari pachadi'],
    alt_names: ['Nariyal chutney'],
    category: 'Chutneys and podis',
    food_state: 'prepared',
    prep_method: 'ground fresh',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp (18 g)', grams: 18 },
      { unit: 'bowl', label: '1 small katori (50 g)', grams: 50 }
    ],
    kcal: 198, protein_g: 3.1, carbs_g: 8.4, fat_g: 17.5, fibre_g: 4.5,
    sat_fat_g: 14.0,
    ingredients: ['fresh coconut', 'roasted gram dal', 'green chilli', 'ginger', 'salt'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'ginger-chutney',
    name: 'Allam pachadi (Ginger tamarind chutney)',
    regional_names: ['Allam pachadi', 'Allam chutney'],
    alt_names: ['Ginger chutney for pesarattu'],
    category: 'Chutneys and podis',
    food_state: 'prepared',
    prep_method: 'sauteed and ground',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp (18 g)', grams: 18 },
      { unit: 'tsp', label: '1 tsp (6 g)', grams: 6 }
    ],
    kcal: 162, protein_g: 2.1, carbs_g: 28.5, fat_g: 4.5, fibre_g: 2.2,
    ingredients: ['ginger', 'tamarind', 'jaggery', 'urad dal', 'red chilli', 'oil'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'kandi-podi',
    name: 'Kandi podi / Karivepaku spice powder',
    regional_names: ['Kandi podi', 'Nalla karam', 'Karivepaku podi'],
    alt_names: ['Andhra lentil gunpowder'],
    category: 'Chutneys and podis',
    food_state: 'prepared',
    prep_method: 'dry roasted and powdered',
    household_servings: [
      { unit: 'tsp', label: '1 tsp (5 g)', grams: 5 },
      { unit: 'tbsp', label: '1 tbsp (12 g)', grams: 12 }
    ],
    kcal: 365, protein_g: 18.5, carbs_g: 52.0, fat_g: 7.5, fibre_g: 11.0,
    ingredients: ['toor dal', 'chana dal', 'dried red chilli', 'garlic', 'cumin', 'curry leaves'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),

  // ---------------- VEGETARIAN PROTEIN SOURCES ----------------
  item({
    slug: 'peanuts-roasted',
    name: 'Peanuts (dry roasted)',
    regional_names: ['Palli', 'Verusenaga ginjalu', 'Mungfali'],
    alt_names: ['Roasted groundnuts'],
    category: 'Vegetarian protein sources',
    food_state: 'prepared',
    prep_method: 'dry roasted',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp (9 g)', grams: 9 },
      { unit: 'small', label: '1 small handful (28 g)', grams: 28 },
      { unit: 'cup', label: '1/4 cup (36 g)', grams: 36 }
    ],
    kcal: 587, protein_g: 24.35, carbs_g: 21.26, fat_g: 49.66, fibre_g: 8.4,
    sugar_g: 4.9, added_sugar_g: 0, sat_fat_g: 7.72, sodium_mg: 6,
    calcium_mg: 58, iron_mg: 1.58, magnesium_mg: 178, potassium_mg: 634, zinc_mg: 3.31,
    vit_a_mcg: 0, vit_b12_mcg: 0, vit_c_mg: 0, vit_d_mcg: 0, folate_mcg: 97,
    ingredients: ['peanuts'],
    allergens: ['peanuts']
  }),
  item({
    slug: 'sprouts-mung-raw',
    name: 'Sprouts (green gram / mung bean sprouts)',
    regional_names: ['Molakalu', 'Pesara molakalu'],
    alt_names: ['Sprouted moong', 'Sprouts'],
    category: 'Vegetarian protein sources',
    food_state: 'raw',
    prep_method: 'sprouted',
    household_servings: [
      { unit: 'cup', label: '1 cup sprouts (104 g)', grams: 104 },
      { unit: 'bowl', label: '1 medium bowl (100 g)', grams: 100 }
    ],
    kcal: 30, protein_g: 3.04, carbs_g: 5.94, fat_g: 0.18, fibre_g: 1.8,
    sugar_g: 4.13, added_sugar_g: 0, sat_fat_g: 0.05, sodium_mg: 6,
    calcium_mg: 13, iron_mg: 0.91, magnesium_mg: 21, potassium_mg: 149, zinc_mg: 0.41,
    vit_a_mcg: 1, vit_b12_mcg: 0, vit_c_mg: 13.2, vit_d_mcg: 0, folate_mcg: 61,
    ingredients: ['sprouted mung beans']
  }),
  item({
    slug: 'tofu-firm',
    name: 'Firm tofu',
    regional_names: ['Tofu', 'Soy paneer'],
    alt_names: ['Bean curd'],
    category: 'Vegetarian protein sources',
    food_state: 'raw',
    prep_method: 'pressed soy curd',
    household_servings: [
      { unit: 'bowl', label: '1 serving cubes (100 g)', grams: 100 },
      { unit: 'cup', label: '1/2 cup diced (126 g)', grams: 126 }
    ],
    kcal: 144, protein_g: 17.3, carbs_g: 2.78, fat_g: 8.72, fibre_g: 2.3,
    sat_fat_g: 1.26, sodium_mg: 14, calcium_mg: 683, iron_mg: 2.66, magnesium_mg: 58, zinc_mg: 1.57,
    ingredients: ['soybeans', 'water', 'calcium sulfate'],
    allergens: ['soy']
  }),
  item({
    slug: 'paneer-cottage-cheese',
    name: 'Paneer (Indian cottage cheese)',
    regional_names: ['Paneer'],
    alt_names: ['Cottage cheese'],
    category: 'Vegetarian protein sources',
    food_state: 'raw',
    prep_method: 'acid-coagulated milk',
    household_servings: [
      { unit: 'bowl', label: '1 serving cubes (80 g)', grams: 80 },
      { unit: 'piece', label: '1 cube (15 g)', grams: 15 }
    ],
    kcal: 265, protein_g: 18.3, carbs_g: 1.2, fat_g: 20.8, fibre_g: 0,
    sat_fat_g: 13.0, calcium_mg: 208,
    ingredients: ['cow or buffalo milk', 'citric acid'],
    allergens: ['milk'],
    source: 'IFCT 2017 / NIN Reference',
    verification_status: 'reference'
  }),
  item({
    slug: 'soya-chunks-boiled',
    name: 'Soya chunks / Meal maker (boiled & squeezed)',
    regional_names: ['Meal maker', 'Soya vadi'],
    alt_names: ['Textured soy protein cooked'],
    category: 'Vegetarian protein sources',
    food_state: 'cooked',
    prep_method: 'rehydrated and boiled',
    household_servings: [
      { unit: 'bowl', label: '1 bowl cooked (100 g)', grams: 100 },
      { unit: 'cup', label: '1 cup cooked (110 g)', grams: 110 }
    ],
    kcal: 115, protein_g: 17.5, carbs_g: 11.0, fat_g: 0.2, fibre_g: 4.3,
    iron_mg: 6.5, calcium_mg: 115,
    ingredients: ['defatted soy flour', 'water'],
    allergens: ['soy'],
    source: 'IFCT / USDA Soy TVP hydrated estimate (3x hydration)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'almonds-raw',
    name: 'Almonds',
    regional_names: ['Badam'],
    alt_names: ['Raw or soaked almonds'],
    category: 'Vegetarian protein sources',
    food_state: 'raw',
    prep_method: 'whole nut',
    household_servings: [
      { unit: 'piece', label: '10 almonds (12 g)', grams: 12 },
      { unit: 'small', label: '1 handful (28 g)', grams: 28 }
    ],
    kcal: 579, protein_g: 21.15, carbs_g: 21.55, fat_g: 49.93, fibre_g: 12.5,
    sugar_g: 4.35, sat_fat_g: 3.8, calcium_mg: 269, iron_mg: 3.71, magnesium_mg: 270, potassium_mg: 733, zinc_mg: 3.12,
    ingredients: ['almonds'],
    allergens: ['tree nuts']
  }),
  item({
    slug: 'pumpkin-seeds',
    name: 'Pumpkin seeds (roasted)',
    regional_names: ['Gummadi ginjalu'],
    alt_names: ['Pepitas'],
    category: 'Vegetarian protein sources',
    food_state: 'prepared',
    prep_method: 'dry roasted',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp (10 g)', grams: 10 }
    ],
    kcal: 574, protein_g: 29.84, carbs_g: 14.71, fat_g: 49.05, fibre_g: 6.5,
    iron_mg: 8.07, magnesium_mg: 550, zinc_mg: 7.64, potassium_mg: 788,
    ingredients: ['pumpkin seeds']
  }),
  item({
    slug: 'chia-seeds',
    name: 'Chia seeds',
    regional_names: ['Chia seeds'],
    alt_names: ['Dry chia'],
    category: 'Vegetarian protein sources',
    food_state: 'raw',
    prep_method: 'raw seed',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp (12 g)', grams: 12 },
      { unit: 'tsp', label: '1 tsp (4 g)', grams: 4 }
    ],
    kcal: 486, protein_g: 16.54, carbs_g: 42.12, fat_g: 30.74, fibre_g: 34.4,
    calcium_mg: 631, iron_mg: 7.72, magnesium_mg: 335,
    ingredients: ['chia seeds']
  }),

  // ---------------- SNACKS ----------------
  item({
    slug: 'roasted-chana-putnalu',
    name: 'Roasted Bengal gram (Putnalu / Dalia)',
    regional_names: ['Putnalu', 'Pappulu', 'Bhuna chana'],
    alt_names: ['Roasted chana'],
    category: 'Snacks',
    food_state: 'prepared',
    prep_method: 'dry roasted',
    household_servings: [
      { unit: 'small', label: '1 handful (30 g)', grams: 30 },
      { unit: 'tbsp', label: '1 tbsp (10 g)', grams: 10 }
    ],
    kcal: 369, protein_g: 22.5, carbs_g: 58.1, fat_g: 5.2, fibre_g: 14.8,
    iron_mg: 6.0, calcium_mg: 58,
    ingredients: ['bengal gram'],
    source: 'IFCT 2017 / NIN Reference',
    verification_status: 'reference'
  }),
  item({
    slug: 'makhana-roasted',
    name: 'Makhana / Fox nuts (lightly roasted)',
    regional_names: ['Taamara ginjalu', 'Phool makhana'],
    alt_names: ['Lotus seeds roasted'],
    category: 'Snacks',
    food_state: 'prepared',
    prep_method: 'dry roasted',
    household_servings: [
      { unit: 'bowl', label: '1 medium bowl (25 g)', grams: 25 },
      { unit: 'cup', label: '1 cup (18 g)', grams: 18 }
    ],
    kcal: 347, protein_g: 9.7, carbs_g: 76.9, fat_g: 0.1, fibre_g: 14.5,
    calcium_mg: 60, iron_mg: 1.4, potassium_mg: 500,
    ingredients: ['lotus seeds'],
    source: 'IFCT / USDA Lotus Seed dried reference',
    verification_status: 'reference'
  }),
  item({
    slug: 'murukku-janthikalu',
    name: 'Murukku / Janthikalu',
    regional_names: ['Janthikalu', 'Chakli', 'Murukku'],
    alt_names: ['Savory rice flour snack'],
    category: 'Snacks',
    food_state: 'prepared',
    prep_method: 'deep fried',
    household_servings: [
      { unit: 'piece', label: '1 medium ring (25 g)', grams: 25 },
      { unit: 'packet', label: '1 small snack pack (40 g)', grams: 40 }
    ],
    kcal: 495, protein_g: 8.2, carbs_g: 56.0, fat_g: 26.5, fibre_g: 3.0,
    sodium_mg: 580,
    ingredients: ['rice flour', 'besan or urad flour', 'sesame', 'oil', 'salt'],
    allergens: ['sesame'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'masala-corn-steamed',
    name: 'Steamed sweet corn cup',
    regional_names: ['Mokka jonna', 'Masala corn'],
    alt_names: ['Boiled sweet corn kernels'],
    category: 'Snacks',
    food_state: 'cooked',
    prep_method: 'steamed',
    household_servings: [
      { unit: 'cup', label: '1 snack cup (120 g)', grams: 120 },
      { unit: 'bowl', label: '1 bowl (150 g)', grams: 150 }
    ],
    kcal: 96, protein_g: 3.41, carbs_g: 21.0, fat_g: 1.5, fibre_g: 2.4,
    sugar_g: 4.54, potassium_mg: 218, vit_c_mg: 5.5, folate_mcg: 23,
    ingredients: ['sweet corn', 'lemon', 'spices']
  }),

  // ---------------- FRUITS ----------------
  item({
    slug: 'banana-raw',
    name: 'Banana',
    regional_names: ['Arati pandu', 'Kela'],
    alt_names: ['Chakkarakeli banana', 'Robusta banana'],
    category: 'Fruits',
    food_state: 'raw',
    prep_method: 'fresh fruit',
    household_servings: [
      { unit: 'piece', label: '1 medium banana (118 g)', grams: 118 },
      { unit: 'small', label: '1 small elaichi/chakkarakeli (75 g)', grams: 75 },
      { unit: 'large', label: '1 large banana (136 g)', grams: 136 }
    ],
    kcal: 89, protein_g: 1.09, carbs_g: 22.84, fat_g: 0.33, fibre_g: 2.6,
    sugar_g: 12.23, added_sugar_g: 0, sodium_mg: 1,
    calcium_mg: 5, iron_mg: 0.26, magnesium_mg: 27, potassium_mg: 358, zinc_mg: 0.15,
    vit_a_mcg: 3, vit_c_mg: 8.7, folate_mcg: 20,
    ingredients: ['banana']
  }),
  item({
    slug: 'guava-raw',
    name: 'Guava',
    regional_names: ['Jama pandu', 'Amrood'],
    alt_names: ['Fresh guava'],
    category: 'Fruits',
    food_state: 'raw',
    prep_method: 'fresh fruit',
    household_servings: [
      { unit: 'piece', label: '1 medium guava (110 g)', grams: 110 }
    ],
    kcal: 68, protein_g: 2.55, carbs_g: 14.32, fat_g: 0.95, fibre_g: 5.4,
    sugar_g: 8.92, added_sugar_g: 0, potassium_mg: 417, vit_c_mg: 228.3, folate_mcg: 49, vit_a_mcg: 31,
    ingredients: ['guava']
  }),
  item({
    slug: 'apple-raw',
    name: 'Apple (with skin)',
    regional_names: ['Seb', 'Apple'],
    alt_names: ['Fresh apple'],
    category: 'Fruits',
    food_state: 'raw',
    prep_method: 'fresh fruit',
    household_servings: [
      { unit: 'piece', label: '1 medium apple (182 g)', grams: 182 },
      { unit: 'slice', label: '1 slice (22 g)', grams: 22 }
    ],
    kcal: 52, protein_g: 0.26, carbs_g: 13.81, fat_g: 0.17, fibre_g: 2.4,
    sugar_g: 10.39, added_sugar_g: 0, potassium_mg: 107, vit_c_mg: 4.6,
    ingredients: ['apple']
  }),
  item({
    slug: 'papaya-raw',
    name: 'Papaya (ripe)',
    regional_names: ['Boppayi pandu', 'Papita'],
    alt_names: ['Ripe papaya cubes'],
    category: 'Fruits',
    food_state: 'raw',
    prep_method: 'fresh fruit',
    household_servings: [
      { unit: 'bowl', label: '1 bowl cubes (145 g)', grams: 145 },
      { unit: 'cup', label: '1 cup cubes (145 g)', grams: 145 }
    ],
    kcal: 43, protein_g: 0.47, carbs_g: 10.82, fat_g: 0.26, fibre_g: 1.7,
    sugar_g: 7.82, added_sugar_g: 0, potassium_mg: 182, vit_c_mg: 60.9, vit_a_mcg: 47, folate_mcg: 37,
    ingredients: ['papaya']
  }),
  item({
    slug: 'pomegranate-seeds',
    name: 'Pomegranate arils',
    regional_names: ['Danimma ginjalu', 'Anar'],
    alt_names: ['Pomegranate seeds'],
    category: 'Fruits',
    food_state: 'raw',
    prep_method: 'fresh fruit',
    household_servings: [
      { unit: 'bowl', label: '1 small bowl (100 g)', grams: 100 },
      { unit: 'cup', label: '1 cup (174 g)', grams: 174 }
    ],
    kcal: 83, protein_g: 1.67, carbs_g: 18.7, fat_g: 1.17, fibre_g: 4.0,
    sugar_g: 13.67, added_sugar_g: 0, potassium_mg: 236, vit_c_mg: 10.2, folate_mcg: 38,
    ingredients: ['pomegranate']
  }),

  // ---------------- DESSERTS ----------------
  item({
    slug: 'chocolate-brownie',
    name: 'Chocolate brownie',
    regional_names: ['Brownie'],
    alt_names: ['Fudge brownie', 'Baked brownie'],
    category: 'Desserts',
    food_state: 'prepared',
    prep_method: 'baked',
    household_servings: [
      { unit: 'piece', label: '1 medium square (60 g)', grams: 60 },
      { unit: 'small', label: '1 small brownie (40 g)', grams: 40 },
      { unit: 'medium', label: '1 medium brownie (60 g)', grams: 60 },
      { unit: 'large', label: '1 large bakery brownie (90 g)', grams: 90 }
    ],
    kcal: 466, protein_g: 6.2, carbs_g: 50.5, fat_g: 28.9, fibre_g: 2.8,
    sugar_g: 36.6, sat_fat_g: 14.5, sodium_mg: 312, calcium_mg: 38, iron_mg: 2.1,
    ingredients: ['refined wheat flour', 'sugar', 'cocoa', 'butter or oil', 'chocolate'],
    allergens: ['wheat', 'gluten', 'milk'],
    source: 'USDA FoodData Central (baked brownie reference)',
    verification_status: 'reference'
  }),
  item({
    slug: 'chocolate-sauce',
    name: 'Chocolate sauce / syrup',
    regional_names: ['Chocolate drizzle'],
    alt_names: ['Chocolate topping', 'Chocolate fudge sauce'],
    category: 'Desserts',
    food_state: 'prepared',
    prep_method: 'prepared topping',
    household_servings: [
      { unit: 'tbsp', label: '1 tbsp drizzle (19 g)', grams: 19 },
      { unit: 'tsp', label: '1 tsp drizzle (6 g)', grams: 6 }
    ],
    kcal: 279, protein_g: 2.1, carbs_g: 65.1, fat_g: 1.1, fibre_g: 1.8,
    sugar_g: 49.6, added_sugar_g: 48.0, sodium_mg: 72,
    ingredients: ['sugar', 'cocoa', 'water'],
    source: 'USDA FoodData Central (chocolate syrup)',
    verification_status: 'reference'
  }),
  item({
    slug: 'colorful-sprinkles',
    name: 'Colorful sugar sprinkles',
    regional_names: ['Rainbow sprinkles', 'Cake sprinkles'],
    alt_names: ['Sprinkles', 'Confetti sprinkles'],
    category: 'Desserts',
    food_state: 'prepared',
    prep_method: 'prepared confectionery',
    household_servings: [
      { unit: 'tsp', label: '1 tsp sprinkles (4 g)', grams: 4 },
      { unit: 'tbsp', label: '1 tbsp sprinkles (12 g)', grams: 12 }
    ],
    kcal: 410, protein_g: 0, carbs_g: 93.0, fat_g: 4.5, fibre_g: 0,
    sugar_g: 80.0, added_sugar_g: 80.0,
    ingredients: ['sugar', 'cornstarch', 'vegetable oil', 'food colors'],
    source: 'USDA / Packaged confectionery reference estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'gulab-jamun',
    name: 'Gulab jamun',
    regional_names: ['Gulab jamun'],
    alt_names: ['Milk solids sweet dumpling'],
    category: 'Desserts',
    food_state: 'prepared',
    prep_method: 'fried and soaked in syrup',
    household_servings: [
      { unit: 'piece', label: '1 piece with syrup (50 g)', grams: 50 }
    ],
    kcal: 302, protein_g: 3.8, carbs_g: 45.0, fat_g: 12.2, fibre_g: 0.4,
    sugar_g: 34.0,
    ingredients: ['khoya milk solids', 'maida', 'sugar syrup', 'ghee'],
    allergens: ['milk', 'wheat', 'gluten'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'besan-laddu',
    name: 'Besan laddu / Sunnunda',
    regional_names: ['Sunnunda', 'Besan laddu'],
    alt_names: ['Lentil sweet ball'],
    category: 'Desserts',
    food_state: 'prepared',
    prep_method: 'roasted and shaped',
    household_servings: [
      { unit: 'piece', label: '1 medium laddu (35 g)', grams: 35 }
    ],
    kcal: 458, protein_g: 9.8, carbs_g: 52.0, fat_g: 23.5, fibre_g: 3.8,
    ingredients: ['roasted gram or urad flour', 'jaggery or sugar', 'ghee'],
    allergens: ['milk'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),

  // ---------------- BEVERAGES ----------------
  item({
    slug: 'cow-milk-whole',
    name: 'Cow milk (whole / boiled)',
    regional_names: ['Paalu', 'Doodh'],
    alt_names: ['Milk'],
    category: 'Beverages',
    food_state: 'prepared',
    prep_method: 'boiled',
    household_servings: [
      { unit: 'ml', label: '100 ml', grams: 103 },
      { unit: 'cup', label: '1 cup (244 g)', grams: 244 },
      { unit: 'tbsp', label: '1 tbsp (15 g)', grams: 15 }
    ],
    kcal: 61, protein_g: 3.15, carbs_g: 4.8, fat_g: 3.25, fibre_g: 0,
    sugar_g: 5.05, added_sugar_g: 0, sat_fat_g: 1.87, sodium_mg: 43,
    calcium_mg: 113, magnesium_mg: 10, potassium_mg: 132, vit_a_mcg: 46, vit_b12_mcg: 0.45, vit_d_mcg: 1.3,
    ingredients: ['cow milk'],
    allergens: ['milk']
  }),
  item({
    slug: 'soy-milk-unsweetened',
    name: 'Soy milk (unsweetened fortified)',
    regional_names: ['Soy milk'],
    alt_names: ['Plant milk soy'],
    category: 'Beverages',
    food_state: 'prepared',
    prep_method: 'ready beverage',
    household_servings: [
      { unit: 'ml', label: '100 ml', grams: 101 },
      { unit: 'cup', label: '1 cup (243 g)', grams: 243 }
    ],
    kcal: 33, protein_g: 2.86, carbs_g: 1.74, fat_g: 1.61, fibre_g: 0.6,
    sugar_g: 0.6, added_sugar_g: 0, calcium_mg: 123, vit_b12_mcg: 1.2, vit_d_mcg: 1.1,
    ingredients: ['filtered water', 'soybeans', 'calcium carbonate', 'vitamins'],
    allergens: ['soy']
  }),
  item({
    slug: 'buttermilk-spiced',
    name: 'Buttermilk / Majjiga (spiced)',
    regional_names: ['Majjiga', 'Chaas'],
    alt_names: ['Diluted yogurt drink'],
    category: 'Beverages',
    food_state: 'prepared',
    prep_method: 'whisked',
    household_servings: [
      { unit: 'ml', label: '1 glass (250 ml)', grams: 250 },
      { unit: 'cup', label: '1 cup (200 g)', grams: 200 }
    ],
    kcal: 22, protein_g: 1.1, carbs_g: 1.6, fat_g: 1.2, fibre_g: 0,
    calcium_mg: 38, sodium_mg: 130,
    ingredients: ['curd', 'water', 'cumin', 'curry leaves', 'salt'],
    allergens: ['milk'],
    source: 'Recipe-derived estimate (1:2 curd to water)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'tender-coconut-water',
    name: 'Tender coconut water',
    regional_names: ['Kobbari neellu', 'Nariyal pani'],
    alt_names: ['Coconut water'],
    category: 'Beverages',
    food_state: 'raw',
    prep_method: 'natural beverage',
    household_servings: [
      { unit: 'ml', label: '1 glass (240 ml)', grams: 240 },
      { unit: 'cup', label: '1 cup (240 g)', grams: 240 }
    ],
    kcal: 19, protein_g: 0.72, carbs_g: 3.71, fat_g: 0.2, fibre_g: 1.1,
    sugar_g: 2.61, added_sugar_g: 0, sodium_mg: 105, potassium_mg: 250, magnesium_mg: 25,
    ingredients: ['coconut water']
  }),
  item({
    slug: 'filter-coffee-milk',
    name: 'South Indian filter coffee (with milk)',
    regional_names: ['Filter coffee', 'Kapi'],
    alt_names: ['Coffee with milk and 1 tsp sugar'],
    category: 'Beverages',
    food_state: 'prepared',
    prep_method: 'brewed decoction + boiled milk',
    household_servings: [
      { unit: 'cup', label: '1 cup (150 ml)', grams: 150 },
      { unit: 'ml', label: '100 ml', grams: 100 }
    ],
    kcal: 56, protein_g: 2.3, carbs_g: 6.2, fat_g: 2.4, fibre_g: 0,
    sugar_g: 6.0, added_sugar_g: 2.7, calcium_mg: 85,
    ingredients: ['coffee decoction', 'cow milk', 'sugar'],
    allergens: ['milk'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'black-coffee-unsweetened',
    name: 'Black coffee (unsweetened)',
    regional_names: ['Black coffee'],
    alt_names: ['Filter coffee decoction'],
    category: 'Beverages',
    food_state: 'prepared',
    prep_method: 'brewed',
    household_servings: [
      { unit: 'cup', label: '1 cup (200 ml)', grams: 200 },
      { unit: 'ml', label: '100 ml', grams: 100 }
    ],
    kcal: 1, protein_g: 0.12, carbs_g: 0, fat_g: 0.02, fibre_g: 0,
    potassium_mg: 49, magnesium_mg: 3,
    ingredients: ['coffee', 'water']
  }),

  // ---------------- RESTAURANT AND PACKAGED ----------------
  item({
    slug: 'masala-dosa-restaurant',
    name: 'Masala dosa (restaurant style)',
    regional_names: ['Masala dosa'],
    alt_names: ['Potato filled dosa'],
    category: 'Restaurant and packaged',
    food_state: 'prepared',
    prep_method: 'griddle fried with spiced potato filling',
    household_servings: [
      { unit: 'piece', label: '1 restaurant masala dosa (190 g)', grams: 190 }
    ],
    kcal: 198, protein_g: 4.1, carbs_g: 29.0, fat_g: 7.3, fibre_g: 2.1,
    sodium_mg: 340,
    ingredients: ['rice', 'urad dal', 'potato', 'onion', 'oil or ghee', 'spices'],
    source: 'Recipe-derived estimate (restaurant oil level varies)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'veg-biryani-restaurant',
    name: 'Vegetable biryani',
    regional_names: ['Veg biryani'],
    alt_names: ['Restaurant vegetable biryani'],
    category: 'Restaurant and packaged',
    food_state: 'prepared',
    prep_method: 'dum cooked',
    household_servings: [
      { unit: 'bowl', label: '1 bowl (250 g)', grams: 250 },
      { unit: 'cup', label: '1 plate serving (350 g)', grams: 350 }
    ],
    kcal: 168, protein_g: 3.4, carbs_g: 24.5, fat_g: 6.2, fibre_g: 2.2,
    sodium_mg: 360,
    ingredients: ['basmati rice', 'mixed vegetables', 'spices', 'oil or ghee', 'cashew'],
    allergens: ['milk', 'tree nuts'],
    source: 'Recipe-derived estimate (restaurant oil/ghee varies)',
    verification_status: 'estimated'
  }),
  item({
    slug: 'curd-plain',
    name: 'Plain curd / Dahi',
    regional_names: ['Perugu', 'Dahi', 'Thayir'],
    alt_names: ['Plain yogurt'],
    category: 'Vegetarian protein sources',
    food_state: 'prepared',
    prep_method: 'fermented milk',
    household_servings: [
      { unit: 'bowl', label: '1 katori / bowl (120 g)', grams: 120 },
      { unit: 'cup', label: '1 cup (245 g)', grams: 245 },
      { unit: 'tbsp', label: '1 tbsp (15 g)', grams: 15 }
    ],
    kcal: 61, protein_g: 3.47, carbs_g: 4.66, fat_g: 3.25, fibre_g: 0,
    sugar_g: 4.66, sat_fat_g: 2.1, sodium_mg: 46, calcium_mg: 121, potassium_mg: 155, vit_b12_mcg: 0.37,
    ingredients: ['milk', 'live cultures'],
    allergens: ['milk']
  }),
  item({
    slug: 'parotta-maida',
    name: 'Malabar parotta (maida flatbread)',
    regional_names: ['Parotta', 'Laccha paratha'],
    alt_names: ['Refined flour layered flatbread'],
    category: 'Restaurant and packaged',
    food_state: 'prepared',
    prep_method: 'pan fried layered dough',
    household_servings: [
      { unit: 'piece', label: '1 parotta (80 g)', grams: 80 }
    ],
    kcal: 326, protein_g: 6.8, carbs_g: 48.5, fat_g: 11.8, fibre_g: 1.9,
    sodium_mg: 410,
    ingredients: ['refined wheat flour (maida)', 'oil', 'salt', 'water'],
    allergens: ['wheat', 'gluten'],
    source: 'Recipe-derived estimate',
    verification_status: 'estimated'
  }),
  item({
    slug: 'dark-chocolate-70',
    name: 'Dark chocolate (70% cocoa)',
    regional_names: ['Dark chocolate'],
    alt_names: ['70% dark chocolate bar'],
    category: 'Desserts',
    food_state: 'prepared',
    prep_method: 'packaged confectionery',
    household_servings: [
      { unit: 'piece', label: '1 square (10 g)', grams: 10 },
      { unit: 'packet', label: '1 mini bar (35 g)', grams: 35 }
    ],
    kcal: 598, protein_g: 7.79, carbs_g: 45.9, fat_g: 42.63, fibre_g: 10.9,
    sugar_g: 23.99, sat_fat_g: 24.49, iron_mg: 11.9, magnesium_mg: 228, zinc_mg: 3.31,
    ingredients: ['cocoa mass', 'sugar', 'cocoa butter'],
    source: 'USDA FoodData Central (dark chocolate 70-85%)'
  })
];

/**
 * Search the combined catalogue + user custom foods with regional/Telugu aliases.
 */
export function searchFoods(query, catalogue = FOOD_CATALOGUE, customFoods = [], category = 'All', limit = 30) {
  const q = (query || '').trim().toLowerCase();
  const combined = [
    ...customFoods.map((f) => ({ ...f, _source: 'custom' })),
    ...catalogue.map((f) => ({ ...f, _source: 'catalogue' }))
  ];
  const filtered = combined.filter((f) => {
    if (category && category !== 'All' && f.category !== category) return false;
    if (!q) return true;
    const hay = [
      f.name,
      ...(f.regional_names || []),
      ...(f.alt_names || []),
      f.category,
      f.prep_method
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  if (q) {
    filtered.sort((a, b) => {
      const aExact = a.name.toLowerCase().startsWith(q) ? 0 : 1;
      const bExact = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      if (a._source !== b._source) return a._source === 'custom' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }
  return filtered.slice(0, limit);
}
