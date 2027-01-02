import { nutritionKey } from '../src/modules/nutrition/storage';
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOOD_CATALOGUE, searchFoodCatalogue } from '../src/modules/nutrition/foodCatalogue';
import { portionEstimate, parseMealLocally, readEstimate } from '../src/modules/nutrition/kittyAssistant';
import { getFastingElapsedMs, scaleFoodItem, summarizeDailyNutrition, summarizeNutritionPeriod } from '../src/modules/nutrition/nutritionEngine';
import type { FastingSession, FoodLog } from '../src/types/nutrition';

test('FOOD_CATALOGUE loads the Nourishment catalogue', () => {
  assert.ok(FOOD_CATALOGUE.length >= 20, `Expected >= 20 foods, got ${FOOD_CATALOGUE.length}`);
  const idli = searchFoodCatalogue('idli');
  assert.ok(idli.length > 0, 'Should find Idli in catalogue');
});

test('scaleFoodItem and summarizeDailyNutrition preserve null micronutrients', () => {
  const item = FOOD_CATALOGUE[0];
  const scaled = scaleFoodItem(item, 2);
  assert.equal(scaled.calories, Math.round(item.calories * 2));

  const logWithNullMicros: FoodLog = {
    id: '1',
    loggedDate: '2026-12-22',
    mealSlot: 'breakfast',
    foodName: 'Test Food',
    quantity: 1,
    unit: 'serving',
    calories: 100,
    proteinG: 5,
    carbsG: 10,
    fatG: 2,
    fiberG: null,
    sugarG: null,
    sodiumMg: null,
    sourceType: 'measured',
    loggedAt: new Date().toISOString(),
  };
  const summary = summarizeDailyNutrition([logWithNullMicros]);
  assert.equal(summary.calories, 100);
  assert.equal(summary.fiberG, null);
  assert.equal(summary.micros.ironMg, null);
});

test('summarizeNutritionPeriod ignores outside dates and averages only logged days', () => {
  const base = (id: string, date: string, calories: number): FoodLog => ({
    id,
    loggedDate: date,
    mealSlot: 'lunch',
    foodName: 'Test meal',
    quantity: 1,
    unit: 'serving',
    calories,
    proteinG: 10,
    carbsG: 20,
    fatG: 5,
    fiberG: null,
    sugarG: null,
    sodiumMg: null,
    sourceType: 'measured',
    loggedAt: `${date}T12:00:00Z`,
  });
  const result = summarizeNutritionPeriod([
    base('a', '2026-12-21', 500),
    base('b', '2026-12-22', 700),
    base('c', '2026-12-20', 900),
  ], ['2026-12-21', '2026-12-22', '2026-12-23']);
  assert.equal(result.datesWithLogs, 2);
  assert.equal(result.calories, 1200);
  assert.equal(result.averageCalories, 600);
  assert.equal(result.averageProteinG, 10);
  assert.equal(result.averageCarbsG, 20);
  assert.equal(result.averageFatG, 5);
});

test('getFastingElapsedMs computes accurate elapsed time across pause and resume', () => {
  const start = 1_700_000_000_000;
  const session: FastingSession = {
    id: 'f1',
    protocol: '16:8',
    targetHours: 16,
    startedAt: new Date(start).toISOString(),
    accumulatedPausedMs: 10_000,
    status: 'active',
  };
  const elapsed = getFastingElapsedMs(session, start + 70_000);
  assert.equal(elapsed, 60_000);
});

test('parseMealLocally matches natural-language meals from catalogue', () => {
  const res = parseMealLocally('2 idli');
  assert.ok(res.suggestedFoods && res.suggestedFoods.length > 0);
  assert.equal(res.suggestedFoods[0].quantity, 2);
});

test('catalogue foods have distinct stable IDs and valid energy and macros', () => {
  assert.equal(new Set(FOOD_CATALOGUE.map(food => food.id)).size, FOOD_CATALOGUE.length);
  for (const food of FOOD_CATALOGUE) {
    assert.ok(food.id && food.calories > 0, food.name);
    assert.ok([food.proteinG, food.carbsG, food.fatG].every(Number.isFinite), food.name);
  }
});

test('brown rice maps raw values and contributes scaled nutrients to the diary', () => {
  const rice = searchFoodCatalogue('Dampudu biyyam').find(food => food.id === 'brown-rice-cooked');
  assert.ok(rice);
  assert.deepEqual([rice.servingSizeG, rice.calories, rice.proteinG, rice.carbsG, rice.fatG],
    [100, 123, 2.74, 25.58, 0.97]);
  const entry = scaleFoodItem(rice, 2);
  const total = summarizeDailyNutrition([{
    ...entry, id: 'rice', loggedDate: '2026-12-22', mealSlot: 'lunch', loggedAt: '2026-12-22T12:00:00Z',
  }]);
  assert.deepEqual([total.calories, total.proteinG, total.carbsG, total.fatG], [246, 5.5, 51.2, 1.9]);
  assert.equal(total.micros.potassiumMg, 172);
  assert.equal(total.micros.vitaminDMcg, 0);
});

test('ending a paused fast excludes the final pause and earlier pauses', () => {
  for (const status of ['completed', 'cancelled'] as const) {
    assert.equal(getFastingElapsedMs({
      id: 'paused', protocol: '16:8', targetHours: 16, status,
      startedAt: new Date(0).toISOString(),
      pausedAt: new Date(70000).toISOString(),
      endedAt: new Date(120000).toISOString(),
      accumulatedPausedMs: 10000,
    }), 60000);
  }
});

test('local meal matching rejects empty quantities and scales grams', () => {
  for (const text of ['2', '0 idli', '100 g']) assert.equal(parseMealLocally(text).suggestedFoods, undefined);
  const match = parseMealLocally('150 g brown rice and 1 plain dosa').suggestedFoods;
  assert.equal(match?.length, 2);
  assert.equal(match?.[0].quantity, 1.5);
  assert.equal(match?.[1].item.name, 'Plain dosa');
});

test('signed-in nutrition keys never share anonymous or other account records', () => {
  assert.equal(nutritionKey('local-preview'), 'dear_life_nutrition_v1');
  assert.equal(new Set(['local-preview', 'a', 'b'].map(nutritionKey)).size, 3);
});

test('AI estimates require a name and finite nonnegative values and exclude extra fields', () => {
  const meal = {name: 'Rice', calories: 123, proteinG: 2, carbsG: 26, fatG: 1};
  assert.deepEqual(readEstimate({...meal, id:'unused'}), meal);
  for (const bad of [{name:''},{calories:-1},{fatG:null},{carbsG:Infinity},{proteinG:'2'}]) {
    assert.equal(readEstimate({...meal, ...bad}), undefined);
  }
});

test('unidentified image responses never become diary estimates', () => {
  const values = {name:'Unknown', calories:0, proteinG:0, carbsG:0, fatG:0};
  assert.equal(readEstimate({...values, identified:false}), undefined);
  assert.equal(readEstimate({...values, identified:'true'}), undefined);
  assert.deepEqual(readEstimate({...values, identified:true}), values);
});

test('estimated meal portions scale energy and all macros once and reject invalid shares', () => {
  const pizza = { name:'Pizza', calories:1750, proteinG:60, carbsG:200, fatG:75 };
  assert.deepEqual(portionEstimate(pizza, 0.25), {name:'Pizza', calories:438, proteinG:15, carbsG:50, fatG:18.8});
  for (const share of [NaN, Infinity, -1, 0, 1.1]) assert.equal(portionEstimate(pizza, share), undefined);
});
