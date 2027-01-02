import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createEmptyState } from '../src/store/defaults';
import { mergeWithDefaults } from '../src/store/PlannerContext';
import type {
  FinanceBudget,
  FinanceSavingsGoal,
  FinanceTransaction,
  PlannerState,
} from '../src/types/planner';

describe('planner defaults', () => {
  it('starts without fictional activity or financial records', () => {
    const state = createEmptyState();

    assert.deepEqual(
      {
        habits: state.habits,
        habitLogs: state.habitLogs,
        waterLogs: state.waterLogs,
        sleepLogs: state.sleepLogs,
        books: state.books,
        focusSessions: state.focusSessions,
        moodLogs: state.moodLogs,
        journalEntries: state.journalEntries,
        tasks: state.tasks,
        events: state.events,
        goals: state.goals,
        visionItems: state.visionItems,
        lifeCategories: state.lifeCategories,
        lifeSnapshots: state.lifeSnapshots,
        achievementsUnlocked: state.achievementsUnlocked,
        workouts: state.workouts,
        stepLogs: state.stepLogs,
        fitnessPlan: state.fitnessPlan,
        financeTransactions: state.financeTransactions,
        financeBudgets: state.financeBudgets,
        financeSavingsGoals: state.financeSavingsGoals,
      },
      {
        habits: [],
        habitLogs: {},
        waterLogs: {},
        sleepLogs: {},
        books: [],
        focusSessions: [],
        moodLogs: {},
        journalEntries: [],
        tasks: [],
        events: [],
        goals: [],
        visionItems: [],
        lifeCategories: [],
        lifeSnapshots: [],
        achievementsUnlocked: {},
        workouts: [],
        stepLogs: {},
        fitnessPlan: [],
        financeTransactions: [],
        financeBudgets: [],
        financeSavingsGoals: [],
      },
    );
    assert.equal(state.financeSettings?.monthlyBudget, 0);
    assert.deepEqual(state.sanctuaryState, { devotionalDates: [], medication: [] });
    assert.deepEqual(state.personalLifeState, { amDates: [], pmDates: [], bucket: [], memories: [] });
    assert.equal(state.worldState?.selectedRoom, 'bedroom');
    assert.equal(state.worldState?.legacyMigrated, false);
  });

  it('uses empty records for missing snapshot fields without replacing saved records', () => {
    const settings = createEmptyState().settings;
    const mergedMissingFields = mergeWithDefaults({ habits: [], settings });
    assert.deepEqual(mergedMissingFields.workouts, []);
    assert.deepEqual(mergedMissingFields.books, []);
    assert.deepEqual(mergedMissingFields.financeTransactions, []);

    const financeTransactions: FinanceTransaction[] = Array.from({ length: 8 }, (_, index) => ({
      id: `ftx_${index + 1}`,
      title: `Saved transaction ${index + 1}`,
      amount: 100,
      type: 'expense',
      category: 'Other',
      date: '2026-01-01',
      notes: '',
      createdAt: '2026-01-01T10:00:00.000Z',
    }));
    const financeBudgets: FinanceBudget[] = Array.from({ length: 6 }, (_, index) => ({
      id: `fbg_${index + 1}`,
      category: 'Other',
      limit: 100,
      color: '#493951',
    }));
    const financeSavingsGoals: FinanceSavingsGoal[] = Array.from({ length: 2 }, (_, index) => ({
      id: `fsg_${index + 1}`,
      title: `Saved goal ${index + 1}`,
      targetAmount: 1000,
      savedAmount: 100,
      color: '#493951',
    }));

    const mergedSavedRecords = mergeWithDefaults({
      ...createEmptyState(),
      financeSettings: { currency: 'USD', monthlyBudget: 2100 },
      financeTransactions,
      financeBudgets,
      financeSavingsGoals,
    } satisfies Partial<PlannerState>);

    assert.deepEqual(mergedSavedRecords.financeTransactions, financeTransactions);
    assert.deepEqual(mergedSavedRecords.financeBudgets, financeBudgets);
    assert.deepEqual(mergedSavedRecords.financeSavingsGoals, financeSavingsGoals);
    assert.equal(mergedSavedRecords.financeSettings?.monthlyBudget, 2100);
  });

  it('preserves and normalizes world customization in planner snapshots', () => {
    const saved = createEmptyState();
    const worldState = {
      ...saved.worldState!,
      selectedRoom: 'garden' as const,
      lampOn: false,
      characterPositions: { ...saved.worldState!.characterPositions, garden: { x: 41, y: 29 } },
    };
    const merged = mergeWithDefaults({ ...saved, worldState });

    assert.equal(merged.worldState?.selectedRoom, 'garden');
    assert.equal(merged.worldState?.lampOn, false);
    assert.deepEqual(merged.worldState?.characterPositions.garden, { x: 41, y: 29 });
    assert.equal(merged.worldState?.furnitureByRoom.bedroom?.length, 3);
  });
});
