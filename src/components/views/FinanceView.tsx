import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  NotebookPen,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../../store/PlannerContext';
import {
  FinanceBudget,
  FinanceCategory,
  FinanceSavingsGoal,
  FinanceTransaction,
  FinanceTxType,
} from '../../types/planner';
import { toLocalDateKey } from '../../utils/dates';
import { FinanceWallet } from '../illustrations/FinanceWallet';
import { SavingsJar } from '../illustrations/SavingsJar';
import { Modal } from '../shared/Modal';
import { financeTransactionsToCsv } from '../../lib/financeExport';

const CATEGORIES: FinanceCategory[] = [
  'Bills',
  'Food & Drink',
  'Shopping',
  'Subscriptions',
  'Transport',
  'Health',
  'Leisure',
  'Savings',
  'Salary',
  'Other',
];

const EXPENSE_CATEGORIES: FinanceCategory[] = CATEGORIES.filter((c) => c !== 'Salary');

const CATEGORY_COLORS: Record<FinanceCategory, string> = {
  Bills: '#4A89AA',
  'Food & Drink': '#D96B43',
  Shopping: '#A62435',
  Subscriptions: '#6E72B0',
  Transport: '#4E7A61',
  Health: '#B88435',
  Leisure: '#BA6583',
  Savings: '#5B7334',
  Salary: '#4E7A61',
  Other: '#8C6A6D',
};

const PALETTE_SWATCHES = [
  '#4A89AA',
  '#D96B43',
  '#A62435',
  '#6E72B0',
  '#4E7A61',
  '#B88435',
  '#BA6583',
  '#5B7334',
];

const CURRENCIES: { code: string; symbol: string; label: string }[] = [
  { code: 'INR', symbol: '₹', label: 'INR — Indian Rupee (₹)' },
  { code: 'USD', symbol: '$', label: 'USD — US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'EUR — Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'GBP — British Pound (£)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD — Australian Dollar (A$)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD — Canadian Dollar (C$)' },
  { code: 'JPY', symbol: '¥', label: 'JPY — Japanese Yen (¥)' },
];

function getCurrencySymbol(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? '₹';
}

function formatMoney(amount: number, currency: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    const locale = currency === 'INR' ? 'en-IN' : undefined;
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' || currency === 'JPY' ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${getCurrencySymbol(currency)}${safeAmount.toFixed(0)}`;
  }
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function parsePositiveNumber(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
}

export const FinanceView: React.FC = () => {
  const {
    state,
    saveTransaction,
    deleteTransaction,
    saveBudget,
    deleteBudget,
    saveSavingsGoal,
    contributeSavingsGoal,
    deleteSavingsGoal,
    updateFinanceSettings,
  } = usePlanner();

  const today = toLocalDateKey();
  const currentMonthKey = today.slice(0, 7);

  const transactions = state.financeTransactions ?? [];
  const budgets = state.financeBudgets ?? [];
  const savingsGoals = state.financeSavingsGoals ?? [];
  const settings = state.financeSettings ?? { currency: 'INR', monthlyBudget: 0, notes: '' };
  const currency = settings.currency || 'INR';
  const symbol = getCurrencySymbol(currency);
  const monthlyBudget = Math.max(0, settings.monthlyBudget || 0);
  const quickSaveSmall = currency === 'INR' ? 500 : currency === 'JPY' ? 1000 : 25;
  const quickSaveLarge = currency === 'INR' ? 2000 : currency === 'JPY' ? 5000 : 100;

  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | FinanceTxType>('all');
  const [txCategoryFilter, setTxCategoryFilter] = useState<'all' | FinanceCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Live SVG animation triggers
  const [walletAnim, setWalletAnim] = useState<{ key: number; direction: 'idle' | 'in' | 'out'; label: string }>({
    key: 0,
    direction: 'idle',
    label: '',
  });
  const [jarAnim, setJarAnim] = useState<{ key: number; label: string }>({
    key: 0,
    label: '',
  });

  // Persistent Finance Notes scratchpad
  const [notesDraft, setNotesDraft] = useState(settings.notes ?? '');
  const [notesSavedAt, setNotesSavedAt] = useState<string | null>(null);

  useEffect(() => {
    setNotesDraft(settings.notes ?? '');
  }, [settings.notes]);

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<FinanceTxType>('expense');
  const [txCategory, setTxCategory] = useState<FinanceCategory>('Food & Drink');
  const [txDate, setTxDate] = useState(today);
  const [txNotes, setTxNotes] = useState('');
  const [txRecurring, setTxRecurring] = useState<'none' | 'monthly'>('none');

  // Budget modal state
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<FinanceBudget | null>(null);
  const [budgetCategory, setBudgetCategory] = useState<FinanceCategory>('Leisure');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [budgetColor, setBudgetColor] = useState(PALETTE_SWATCHES[0]);

  // Savings goal modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<FinanceSavingsGoal | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalColor, setGoalColor] = useState('#4E7A61');

  // Settings modal state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftCurrency, setDraftCurrency] = useState(currency);
  const [draftMonthlyBudget, setDraftMonthlyBudget] = useState(String(monthlyBudget));

  const monthTransactions = useMemo(
    () =>
      transactions
        .filter((tx) => tx.date.startsWith(monthKey))
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [transactions, monthKey],
  );

  const monthSpendings = useMemo(
    () =>
      monthTransactions
        .filter((tx) => tx.type === 'expense')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions],
  );

  const monthEarnings = useMemo(
    () =>
      monthTransactions
        .filter((tx) => tx.type === 'income')
        .reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions],
  );

  const totalSaved = useMemo(
    () => savingsGoals.reduce((sum, g) => sum + g.savedAmount, 0),
    [savingsGoals],
  );

  const totalSavingsTarget = useMemo(
    () => savingsGoals.reduce((sum, g) => sum + g.targetAmount, 0),
    [savingsGoals],
  );

  const savingsRatio = totalSavingsTarget > 0 ? Math.min(1, totalSaved / totalSavingsTarget) : 0;

  const netInWallet = monthEarnings - monthSpendings;
  const savingsRate =
    monthEarnings > 0
      ? Math.max(0, Math.round(((monthEarnings - monthSpendings) / monthEarnings) * 100))
      : 0;
  const budgetPct = monthlyBudget > 0 ? (monthSpendings / monthlyBudget) * 100 : 0;
  const isOverBudget = monthlyBudget > 0 && monthSpendings > monthlyBudget;

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthTransactions) {
      if (tx.type === 'expense') {
        map[tx.category] = (map[tx.category] ?? 0) + tx.amount;
      }
    }
    return map;
  }, [monthTransactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthTransactions.filter((tx) => {
      if (txTypeFilter !== 'all' && tx.type !== txTypeFilter) return false;
      if (txCategoryFilter !== 'all' && tx.category !== txCategoryFilter) return false;
      if (
        q &&
        !tx.title.toLowerCase().includes(q) &&
        !tx.notes.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [monthTransactions, txTypeFilter, txCategoryFilter, searchQuery]);

  const budgetColorFor = (cat: FinanceCategory) =>
    budgets.find((b) => b.category === cat)?.color ?? CATEGORY_COLORS[cat] ?? '#8C6A6D';

  const triggerWalletAnim = (direction: 'in' | 'out', label: string) => {
    setWalletAnim((prev) => ({ key: prev.key + 1, direction, label }));
  };

  const triggerJarAnim = (label: string) => {
    setJarAnim((prev) => ({ key: prev.key + 1, label }));
  };

  const handleSaveNotes = () => {
    updateFinanceSettings({ notes: notesDraft });
    setNotesSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  const openNewTx = (presetType: FinanceTxType = 'expense') => {
    setEditingTx(null);
    setTxTitle('');
    setTxAmount('');
    setTxType(presetType);
    setTxCategory(presetType === 'income' ? 'Salary' : 'Food & Drink');
    setTxDate(monthKey === currentMonthKey ? today : `${monthKey}-01`);
    setTxNotes('');
    setTxRecurring('none');
    setTxModalOpen(true);
  };

  const openEditTx = (tx: FinanceTransaction) => {
    setEditingTx(tx);
    setTxTitle(tx.title);
    setTxAmount(String(tx.amount));
    setTxType(tx.type);
    setTxCategory(tx.category);
    setTxDate(tx.date);
    setTxNotes(tx.notes);
    setTxRecurring(tx.recurring ?? 'none');
    setTxModalOpen(true);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parsePositiveNumber(txAmount);
    if (!txTitle.trim() || amount <= 0) return;
    saveTransaction({
      id: editingTx?.id,
      title: txTitle.trim(),
      amount,
      type: txType,
      category: txCategory,
      date: txDate || today,
      notes: txNotes.trim(),
      recurring: txRecurring,
    });
    setTxModalOpen(false);
    if (txType === 'income') {
      triggerWalletAnim('in', `+${formatMoney(amount, currency)} into wallet`);
    } else {
      triggerWalletAnim('out', `−${formatMoney(amount, currency)} from wallet`);
    }
  };

  const handleContributeGoal = (goalId: string, amount: number) => {
    contributeSavingsGoal(goalId, amount);
    triggerJarAnim(`+${formatMoney(amount, currency)} added to jar`);
  };

  const openNewBudget = () => {
    const used = new Set(budgets.map((b) => b.category));
    const nextCat = EXPENSE_CATEGORIES.find((c) => !used.has(c)) ?? 'Other';
    setEditingBudget(null);
    setBudgetCategory(nextCat);
    setBudgetLimit('');
    setBudgetColor(CATEGORY_COLORS[nextCat] ?? '#A62435');
    setBudgetModalOpen(true);
  };

  const openEditBudget = (budget: FinanceBudget) => {
    setEditingBudget(budget);
    setBudgetCategory(budget.category);
    setBudgetLimit(String(budget.limit));
    setBudgetColor(budget.color);
    setBudgetModalOpen(true);
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parsePositiveNumber(budgetLimit);
    if (limit <= 0) return;
    saveBudget({
      id: editingBudget?.id,
      category: budgetCategory,
      limit,
      color: budgetColor,
    });
    setBudgetModalOpen(false);
  };

  const openNewGoal = () => {
    setEditingGoal(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalSaved('0');
    setGoalDeadline('');
    setGoalColor('#4E7A61');
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: FinanceSavingsGoal) => {
    setEditingGoal(goal);
    setGoalTitle(goal.title);
    setGoalTarget(String(goal.targetAmount));
    setGoalSaved(String(goal.savedAmount));
    setGoalDeadline(goal.deadline ?? '');
    setGoalColor(goal.color);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parsePositiveNumber(goalTarget);
    const savedParsed = Number.parseFloat(goalSaved);
    const savedAmount =
      Number.isFinite(savedParsed) && savedParsed >= 0 ? Math.round(savedParsed * 100) / 100 : 0;
    if (!goalTitle.trim() || targetAmount <= 0) return;
    const prevSaved = editingGoal?.savedAmount ?? 0;
    saveSavingsGoal({
      id: editingGoal?.id,
      title: goalTitle.trim(),
      targetAmount,
      savedAmount,
      color: goalColor,
      deadline: goalDeadline || undefined,
    });
    setGoalModalOpen(false);
    if (savedAmount > prevSaved) {
      triggerJarAnim(`+${formatMoney(savedAmount - prevSaved, currency)} saved into jar`);
    }
  };

  const openSettings = () => {
    setDraftCurrency(currency);
    setDraftMonthlyBudget(String(monthlyBudget));
    setSettingsOpen(true);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const nextBudget = parsePositiveNumber(draftMonthlyBudget);
    updateFinanceSettings({
      currency: draftCurrency,
      monthlyBudget: nextBudget > 0 ? nextBudget : 0,
    });
    setSettingsOpen(false);
  };

  const exportTransactions = () => {
    const monthTransactions = transactions.filter((transaction) => transaction.date.startsWith(monthKey));
    const csv = financeTransactionsToCsv(monthTransactions);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `dear-life-finance-${monthKey}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  return (
    <div className="dl-village-finance space-y-5 anim-fade-up">
      {/* Page Header & Month Switcher */}
      <div className="dl-finance-header flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Finance
          </h1>
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMonthKey((k) => shiftMonth(k, -1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-ruled)] hover:border-[#A62435]"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[136px] text-center text-sm font-medium text-[var(--text-muted)]">
              {formatMonthLabel(monthKey)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((k) => shiftMonth(k, 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-ruled)] hover:border-[#A62435]"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportTransactions}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-muted)] hover:border-[#493951]"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={openSettings}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-muted)] hover:border-[#A62435] hover:text-[var(--text-primary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {symbol} {currency}
            </span>
          </button>
          <button
            type="button"
            onClick={() => openNewTx('income')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#C6DDD0] bg-[#EEF5F0] px-3.5 text-xs font-medium text-[#2E523D] transition-colors hover:bg-[#E1EFE6] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add earning
          </button>
          <button
            type="button"
            onClick={() => openNewTx('expense')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#A62435] px-4 text-xs font-medium text-white transition-colors hover:bg-[#8B1C2B] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add spending
          </button>
        </div>
      </div>

      {/* Animated Wallet & Savings Jar Stage */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-1">
        {/* Wallet Card: Earnings In / Spendings Out */}
        <section className="dl-finance-balance sheet-card flex flex-col justify-between gap-4 p-4 sm:p-6 lg:col-span-7">
          <div className="flex flex-col-reverse items-center justify-between gap-4 sm:flex-row sm:items-center">
            <div className="w-full flex-1 space-y-3">
              <div>
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  Wallet balance · {formatMonthLabel(monthKey)}
                </p>
                <p
                  className={`mt-1 font-display text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl ${
                    netInWallet < 0 ? 'text-[#C8323B]' : ''
                  }`}
                >
                  {netInWallet < 0
                    ? `−${formatMoney(Math.abs(netInWallet), currency)}`
                    : formatMoney(netInWallet, currency)}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                  {walletAnim.label ? (
                    <span
                      key={walletAnim.key}
                      className={`font-medium ${
                        walletAnim.direction === 'in' ? 'text-[#4E7A61]' : 'text-[#C8323B]'
                      }`}
                    >
                      {walletAnim.label}
                    </span>
                  ) : monthlyBudget > 0 ? (
                    isOverBudget ? (
                      <span className="font-medium text-[#C8323B]">
                        {formatMoney(monthSpendings - monthlyBudget, currency)} over{' '}
                        {formatMoney(monthlyBudget, currency)} spending budget
                      </span>
                    ) : (
                      <>
                        {formatMoney(monthSpendings, currency)} spent of{' '}
                        {formatMoney(monthlyBudget, currency)} budget ({Math.round(budgetPct)}%)
                      </>
                    )
                  ) : (
                    `Savings rate ${savingsRate}% this month`
                  )}
                </p>
              </div>

              {monthlyBudget > 0 && (
                <div className="h-2.5 w-full max-w-md overflow-hidden rounded-full bg-[var(--bg-tint)]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(0, budgetPct))}%`,
                      backgroundColor: isOverBudget ? '#C8323B' : '#A62435',
                    }}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1 sm:max-w-sm">
                <div className="rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/35 px-3 py-2.5">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#4E7A61]" />
                    Earnings
                  </p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-[#4E7A61] tabular-nums">
                    {formatMoney(monthEarnings, currency)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/35 px-3 py-2.5">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                    <ArrowDownRight className="h-3.5 w-3.5 text-[#A62435]" />
                    Spendings
                  </p>
                  <p className="mt-0.5 font-display text-lg font-semibold tabular-nums">
                    {formatMoney(monthSpendings, currency)}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => triggerWalletAnim('in', 'Preview: earnings flowing into wallet')}
              className="shrink-0 rounded-2xl p-1 transition-transform hover:scale-[1.03] active:scale-[0.98]"
              title="Tap to see money go into your wallet"
              aria-label="Animate wallet"
            >
              <FinanceWallet
                animationKey={walletAnim.key}
                direction={walletAnim.direction}
                symbol={symbol}
                size="md"
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-ruled)] pt-3">
            <button
              type="button"
              onClick={() => openNewTx('income')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#C6DDD0] bg-[#EEF5F0] px-3 text-xs font-medium text-[#2E523D] hover:bg-[#E1EFE6]"
            >
              <ArrowUpRight className="h-3.5 w-3.5" />
              Money in (Earning)
            </button>
            <button
              type="button"
              onClick={() => openNewTx('expense')}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/55 px-3 text-xs font-medium text-[#A62435] hover:border-[#A62435]"
            >
              <ArrowDownRight className="h-3.5 w-3.5" />
              Money out (Spending)
            </button>
          </div>
        </section>

        {/* Savings Jar Card */}
        <section className="dl-finance-savings sheet-card flex flex-col justify-between gap-4 p-4 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <PiggyBank className="h-3.5 w-3.5 text-[#4E7A61]" />
                <span>Savings jar</span>
              </div>
              <p className="font-display text-3xl font-semibold tracking-tight text-[#4E7A61] tabular-nums sm:text-4xl">
                {formatMoney(totalSaved, currency)}
              </p>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                {jarAnim.label ? (
                  <span key={jarAnim.key} className="font-medium text-[#4E7A61]">
                    {jarAnim.label}
                  </span>
                ) : totalSavingsTarget > 0 ? (
                  <>
                    of {formatMoney(totalSavingsTarget, currency)} goal ({Math.round(savingsRatio * 100)}%)
                  </>
                ) : (
                  'Add a savings goal to fill your jar.'
                )}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                Monthly savings rate: <strong className="text-[var(--text-primary)]">{savingsRate}%</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (savingsGoals.length > 0) {
                  handleContributeGoal(savingsGoals[0].id, quickSaveSmall);
                } else {
                  triggerJarAnim('Preview: money dropping into jar');
                }
              }}
              className="shrink-0 rounded-2xl p-1 transition-transform hover:scale-[1.03] active:scale-[0.98]"
              title={
                savingsGoals.length > 0
                  ? `Tap to drop ${formatMoney(quickSaveSmall, currency)} into ${savingsGoals[0].title}`
                  : 'Tap to preview saving drop'
              }
              aria-label="Drop money into savings jar"
            >
              <SavingsJar ratio={savingsRatio} animationKey={jarAnim.key} symbol={symbol} size="md" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-ruled)] pt-3">
            {savingsGoals.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => handleContributeGoal(savingsGoals[0].id, quickSaveSmall)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#C6DDD0] bg-[#EEF5F0] px-3 text-xs font-medium text-[#2E523D] hover:bg-[#E1EFE6] tabular-nums"
                >
                  <Plus className="h-3 w-3" />
                  Save {formatMoney(quickSaveSmall, currency)}
                </button>
                <button
                  type="button"
                  onClick={() => handleContributeGoal(savingsGoals[0].id, quickSaveLarge)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/55 px-3 text-xs font-medium hover:border-[#4E7A61] tabular-nums"
                >
                  <Plus className="h-3 w-3" />
                  {formatMoney(quickSaveLarge, currency)}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={openNewGoal}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#C6DDD0] bg-[#EEF5F0] px-3 text-xs font-medium text-[#2E523D] hover:bg-[#E1EFE6]"
              >
                <Plus className="h-3 w-3" />
                Create savings goal
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Main Two-Column Grid: Budgets + Earnings & Spendings Ledger */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-2">
        {/* Category Budgets */}
        <section className="sheet-card flex flex-col p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Spending budgets</h2>
              <p className="text-xs text-[var(--text-muted)]">Monthly category limits</p>
            </div>
            <button
              type="button"
              onClick={openNewBudget}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-ruled)] px-2.5 py-1.5 text-xs font-medium text-[#A62435] hover:border-[#A62435]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add budget
            </button>
          </div>

          {budgets.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-ruled)] py-10 text-center">
              <p className="text-sm font-medium">No category budgets yet</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Add a limit to keep spending calm and clear.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {budgets.map((budget) => {
                const spent = spentByCategory[budget.category] ?? 0;
                const pct = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
                const over = spent > budget.limit;
                return (
                  <li key={budget.id}>
                    <button
                      type="button"
                      onClick={() => openEditBudget(budget)}
                      className="w-full rounded-xl border border-transparent px-2.5 py-2 text-left transition-colors hover:border-[var(--border-ruled)] hover:bg-[var(--bg-tint)]/55"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: budget.color }}
                          />
                          <span>{budget.category}</span>
                        </span>
                        <span className="tabular-nums text-[var(--text-muted)]">
                          <strong className={over ? 'text-[#C8323B]' : 'text-[var(--text-primary)]'}>
                            {formatMoney(spent, currency)}
                          </strong>{' '}
                          / {formatMoney(budget.limit, currency)}
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tint)]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(100, Math.max(0, pct))}%`,
                            backgroundColor: over ? '#C8323B' : budget.color,
                          }}
                        />
                      </div>
                      {over && (
                        <p className="mt-1 text-[11px] font-medium text-[#C8323B] tabular-nums">
                          {formatMoney(spent - budget.limit, currency)} over limit
                        </p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Earnings & Spendings Ledger */}
        <section className="sheet-card flex flex-col p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Earnings &amp; spendings</h2>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                {filteredTransactions.length} {filteredTransactions.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/60 p-0.5 text-xs font-medium">
              {(['all', 'expense', 'income'] as const).map((tab) => {
                const active = txTypeFilter === tab;
                const label = tab === 'all' ? 'All' : tab === 'expense' ? 'Spendings' : 'Earnings';
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTxTypeFilter(tab)}
                    className={`rounded-lg px-3 py-1 transition-colors ${
                      active
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Category Filters */}
          <div className="mb-3 flex flex-wrap gap-2">
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, category, or notes..."
                className="w-full rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-card)] py-2 pl-8 pr-3 text-xs focus:border-[#A62435] focus:outline-none"
              />
            </div>
            <select
              value={txCategoryFilter}
              onChange={(e) => setTxCategoryFilter(e.target.value as 'all' | FinanceCategory)}
              aria-label="Filter by category"
              className="rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-card)] px-3 py-2 text-xs focus:border-[#A62435] focus:outline-none"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {filteredTransactions.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-ruled)] py-12 text-center">
              <p className="text-sm font-medium">No entries found</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Log an earning or spending for {formatMonthLabel(monthKey)}.
              </p>
              <button
                type="button"
                onClick={() => openNewTx(txTypeFilter === 'income' ? 'income' : 'expense')}
                className="mt-3 inline-flex items-center gap-1 rounded-xl bg-[#A62435] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add entry
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border-ruled)]">
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                const dotColor = budgetColorFor(tx.category);
                return (
                  <li key={tx.id} className="group flex items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${dotColor}20`, color: dotColor }}
                      >
                        {isIncome ? (
                          <ArrowUpRight className="h-4 w-4" />
                        ) : (
                          <ArrowDownRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{tx.title}</p>
                        <p className="truncate text-[11px] text-[var(--text-muted)]">
                          {tx.category} · {formatShortDate(tx.date)}
                          {tx.recurring === 'monthly' ? ' · Monthly' : ''}
                          {tx.notes ? ` · ${tx.notes}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          isIncome ? 'text-[#4E7A61]' : ''
                        }`}
                      >
                        {isIncome ? '+' : '−'}
                        {formatMoney(tx.amount, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditTx(tx)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] opacity-70 hover:bg-[var(--bg-tint)] hover:text-[var(--text-primary)] hover:opacity-100"
                        aria-label={`Edit ${tx.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] opacity-70 hover:bg-[#FDF4F5] hover:text-[#C8323B] hover:opacity-100"
                        aria-label={`Delete ${tx.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Savings Goals + Money Notes Row */}
      <div className="grid gap-4 lg:grid-cols-12 anim-card-rise anim-stagger-3">
        {/* Savings Goals */}
        <section className="sheet-card p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PiggyBank className="h-4.5 w-4.5 text-[#4E7A61]" />
              <div>
                <h2 className="font-display text-lg font-semibold">Savings goals</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Tap save to drop rupees into the jar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openNewGoal}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-ruled)] px-3 py-1.5 text-xs font-medium text-[#A62435] hover:border-[#A62435]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add goal
            </button>
          </div>

          {savingsGoals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-ruled)] py-8 text-center">
              <p className="text-sm font-medium">No savings goals yet</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Create an emergency cushion or travel jar and watch it fill up.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {savingsGoals.map((goal) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
                    : 0;
                const r = 24;
                const circ = 2 * Math.PI * r;
                const dashOffset = circ * (1 - pct / 100);
                return (
                  <div
                    key={goal.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-ruled)] bg-[var(--bg-card)] p-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <svg
                        viewBox="0 0 60 60"
                        className="h-14 w-14 shrink-0"
                        aria-label={`${pct}% saved`}
                      >
                        <circle
                          cx="30"
                          cy="30"
                          r={r}
                          fill="none"
                          stroke="currentColor"
                          strokeOpacity="0.12"
                          strokeWidth="5"
                        />
                        <circle
                          cx="30"
                          cy="30"
                          r={r}
                          fill="none"
                          stroke={goal.color}
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray={circ}
                          strokeDashoffset={dashOffset}
                          transform="rotate(-90 30 30)"
                          className="transition-all duration-500"
                        />
                        <text
                          x="30"
                          y="34"
                          textAnchor="middle"
                          fontSize="12"
                          fontWeight="600"
                          fill="currentColor"
                          className="tabular-nums"
                        >
                          {pct}%
                        </text>
                      </svg>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{goal.title}</p>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)] tabular-nums">
                          {formatMoney(goal.savedAmount, currency)} of{' '}
                          {formatMoney(goal.targetAmount, currency)}
                        </p>
                        {goal.deadline && (
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            Target {formatShortDate(goal.deadline)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleContributeGoal(goal.id, quickSaveSmall)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#C6DDD0] bg-[#EEF5F0] px-2.5 text-xs font-medium text-[#2E523D] hover:bg-[#E1EFE6] tabular-nums"
                        >
                          <Plus className="h-3 w-3" />
                          {formatMoney(quickSaveSmall, currency)}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleContributeGoal(goal.id, quickSaveLarge)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/55 px-2.5 text-xs font-medium hover:border-[#4E7A61] tabular-nums"
                        >
                          <Plus className="h-3 w-3" />
                          {formatMoney(quickSaveLarge, currency)}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditGoal(goal)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Money Notes Pad */}
        <section className="sheet-card flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <NotebookPen className="h-4.5 w-4.5 text-[#A62435]" />
                <div>
                  <h2 className="font-display text-lg font-semibold">Money notes</h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Reminders, bill due dates, UPI notes &amp; plans
                  </p>
                </div>
              </div>
              {notesSavedAt && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4E7A61]">
                  <Check className="h-3 w-3" />
                  Saved {notesSavedAt}
                </span>
              )}
            </div>

            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              onBlur={handleSaveNotes}
              rows={6}
              placeholder="Write down upcoming bills, money owed, shopping lists, or monthly rupee plans..."
              className="w-full resize-none rounded-2xl border border-[var(--border-ruled)] bg-[var(--bg-tint)]/35 p-3.5 text-sm leading-relaxed focus:border-[#A62435] focus:bg-[var(--bg-card)] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--text-muted)]">
              Also saved automatically on every transaction.
            </span>
            <button
              type="button"
              onClick={handleSaveNotes}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-[#A62435] px-3.5 text-xs font-medium text-white hover:bg-[#8B1C2B] whitespace-nowrap"
            >
              Save note
            </button>
          </div>
        </section>
      </div>

      {/* Add / Edit Earning or Spending Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={
          editingTx
            ? `Edit ${txType === 'income' ? 'earning' : 'spending'}`
            : txType === 'income'
              ? 'Add earning (into wallet)'
              : 'Add spending (out of wallet)'
        }
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="flex gap-1 rounded-xl bg-[#F9ECEB] p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTxType(t);
                  if (t === 'income' && txCategory !== 'Salary' && txCategory !== 'Other') {
                    setTxCategory('Salary');
                  } else if (t === 'expense' && txCategory === 'Salary') {
                    setTxCategory('Food & Drink');
                  }
                }}
                className={`flex-1 rounded-lg py-1.5 text-xs font-medium ${
                  txType === t ? 'bg-white text-[#3A1518] shadow-xs' : 'text-[#8C6A6D]'
                }`}
              >
                {t === 'income' ? 'Earning (in)' : 'Spending (out)'}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Title</label>
            <input
              type="text"
              value={txTitle}
              onChange={(e) => setTxTitle(e.target.value)}
              placeholder={txType === 'income' ? 'e.g. Monthly salary' : 'e.g. Groceries & veggies'}
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
              autoFocus
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">
                Amount ({symbol} {currency})
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518] tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Date</label>
              <input
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Category</label>
              <select
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value as FinanceCategory)}
                className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Frequency</label>
              <select
                value={txRecurring}
                onChange={(e) => setTxRecurring(e.target.value as 'none' | 'monthly')}
                className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
              >
                <option value="none">One-time</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Notes</label>
            <input
              type="text"
              value={txNotes}
              onChange={(e) => setTxNotes(e.target.value)}
              placeholder="Paid via UPI, receipt note, reminder..."
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingTx ? (
              <button
                type="button"
                onClick={() => {
                  deleteTransaction(editingTx.id);
                  setTxModalOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C8323B] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className={`rounded-xl px-5 py-2 text-sm font-medium text-white ${
                txType === 'income'
                  ? 'bg-[#4E7A61] hover:bg-[#3F654F]'
                  : 'bg-[#A62435] hover:bg-[#8B1C2B]'
              }`}
            >
              {editingTx
                ? 'Save changes'
                : txType === 'income'
                  ? 'Add to wallet'
                  : 'Spend from wallet'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Budget Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title={editingBudget ? 'Edit category budget' : 'Add category budget'}
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Category</label>
            <select
              value={budgetCategory}
              onChange={(e) => setBudgetCategory(e.target.value as FinanceCategory)}
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">
              Monthly limit ({symbol} {currency})
            </label>
            <input
              type="number"
              step="1"
              min="1"
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(e.target.value)}
              placeholder="5000"
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518] tabular-nums"
              autoFocus
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6C4B4F]">Color</label>
            <div className="flex flex-wrap gap-2">
              {PALETTE_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setBudgetColor(hex)}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    budgetColor === hex ? 'scale-110 border-[#3A1518]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingBudget ? (
              <button
                type="button"
                onClick={() => {
                  deleteBudget(editingBudget.id);
                  setBudgetModalOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C8323B] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove budget
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="rounded-xl bg-[#A62435] px-5 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
            >
              {editingBudget ? 'Save budget' : 'Add budget'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Savings Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit savings goal' : 'New savings goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Goal name</label>
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Emergency cushion"
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
              autoFocus
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">
                Target ({symbol} {currency})
              </label>
              <input
                type="number"
                step="1"
                min="1"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="50000"
                className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518] tabular-nums"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">
                Saved so far ({symbol} {currency})
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={goalSaved}
                onChange={(e) => setGoalSaved(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">
              Target date (optional)
            </label>
            <input
              type="date"
              value={goalDeadline}
              onChange={(e) => setGoalDeadline(e.target.value)}
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6C4B4F]">Ring color</label>
            <div className="flex flex-wrap gap-2">
              {PALETTE_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setGoalColor(hex)}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    goalColor === hex ? 'scale-110 border-[#3A1518]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {editingGoal ? (
              <button
                type="button"
                onClick={() => {
                  deleteSavingsGoal(editingGoal.id);
                  setGoalModalOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#C8323B] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete goal
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="rounded-xl bg-[#4E7A61] px-5 py-2 text-sm font-medium text-white hover:bg-[#3F654F]"
            >
              {editingGoal ? 'Save goal' : 'Add to jar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Finance Settings Modal */}
      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Finance settings"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">Currency</label>
            <select
              value={draftCurrency}
              onChange={(e) => setDraftCurrency(e.target.value)}
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#6C4B4F]">
              Monthly spending budget ({getCurrencySymbol(draftCurrency)} {draftCurrency})
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={draftMonthlyBudget}
              onChange={(e) => setDraftMonthlyBudget(e.target.value)}
              placeholder="Set a monthly budget"
              className="w-full rounded-xl border border-[#DFB8BA] px-3 py-2 text-sm text-[#3A1518] tabular-nums"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="rounded-xl bg-[#A62435] px-5 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]"
            >
              Save settings
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
