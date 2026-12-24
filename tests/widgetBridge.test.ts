import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_GROUP_ID,
  fitnessWidgetMetrics,
  WIDGET_DEEP_LINKS,
  type DearLifeWidgetSnapshot,
} from '../src/platform/widgets/widgetBridge';

test('WIDGET_DEEP_LINKS provides stable routes for all domains', () => {
  assert.equal(WIDGET_DEEP_LINKS.nutrition, 'dearlife://nutrition');
  assert.equal(WIDGET_DEEP_LINKS.hydration, 'dearlife://wellness?tab=hydration');
  assert.equal(WIDGET_DEEP_LINKS.fasting, 'dearlife://nutrition?tab=fasting');
  assert.equal(WIDGET_DEEP_LINKS.reading, 'dearlife://chapters');
  assert.equal(WIDGET_DEEP_LINKS.fitness, 'dearlife://fitness');
  assert.equal(APP_GROUP_ID, 'group.app.dearlife.unified');
});

test('DearLifeWidgetSnapshot schema v1 serializes cleanly without secrets', () => {
  const snapshot: DearLifeWidgetSnapshot = {
    schemaVersion: 1,
    generatedAt: '2026-12-22T08:00:00.000Z',
    theme: 'day',
    privacy: { hideNutrition: false, hideFinance: false, hideWellness: false },
    nutrition: { calories: 1450, calorieGoal: 2000, proteinG: 85, carbsG: 160, fatG: 48 },
    hydration: { amountMl: 1500, goalMl: 2000 },
    fasting: { isActive: true, protocol: '16:8', startedAt: '2026-12-22T00:00:00.000Z', targetHours: 16 },
    habits: { completedToday: 3, totalToday: 5, topStreak: 7 },
    fitness: { activeMinutes: 30, activeGoal: 45, steps: 5000, stepsGoal: 8000, weeklyWorkouts: 2, weeklyGoal: 5 },
    reading: { currentBookTitle: 'The Creative Act', progressPct: 42, dailyMinutes: 25 },
  };
  const json = JSON.stringify(snapshot);
  assert.ok(!json.includes('GEMINI_API_KEY'));
  assert.ok(!json.includes('journal'));
  const parsed = JSON.parse(json) as DearLifeWidgetSnapshot;
  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.nutrition?.calories, 1450);
  assert.equal(parsed.fitness?.activeMinutes, 30);
});

test('fitness metrics use recorded workouts and Monday-based week', () => {
  const workout = (id: string, date: string, durationMinutes: number) => ({
    id, date, durationMinutes, title: 'Walk', type: 'walk' as const, effort: 3 as const,
    notes: '', exercises: [], createdAt: date + 'T12:00:00Z',
  });
  const result = fitnessWidgetMetrics({
    workouts: [workout('a','2026-12-24',30), workout('b','2026-12-21',20),
      workout('c','2026-12-20',60), workout('d','2026-12-24',-5), workout('e','2026-12-24',NaN)],
    stepLogs: {'2026-12-24': 5000},
    fitnessSettings: {dailyActiveMinutesGoal:45,dailyStepsGoal:8000,weeklyWorkoutsGoal:5,weightUnit:'kg',distanceUnit:'km'},
  }, '2026-12-24');
  assert.deepEqual(result,{activeMinutes:30,activeGoal:45,steps:5000,stepsGoal:8000,weeklyWorkouts:2,weeklyGoal:5});
});

test('fitness-only snapshot excludes unrelated personal domains', () => {
  const snapshot: DearLifeWidgetSnapshot = {
    schemaVersion:1, generatedAt:'2026-12-24T08:00:00Z', theme:'day',
    privacy:{hideNutrition:true,hideFinance:true,hideWellness:false},
    fitness:{activeMinutes:30,activeGoal:45,steps:5000,stepsGoal:8000,weeklyWorkouts:2,weeklyGoal:5},
  };
  const parsed = JSON.parse(JSON.stringify(snapshot));
  for (const key of ['nutrition','hydration','fasting','habits','reading']) assert.equal(key in parsed,false);
});
