import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Sliders,
  Sun,
  TerminalSquare,
  X,
} from 'lucide-react';
import { BudgetsView } from './components/BudgetsView';
import { ExpenseModal } from './components/ExpenseModal';
import { ExpenseTable } from './components/ExpenseTable';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PromptEntryBar } from './components/PromptEntryBar';
import { PromptStudioView } from './components/PromptStudioView';
import { SavedDataView } from './components/SavedDataView';
import { SpendingTrendsView } from './components/SpendingTrendsView';
import { DEFAULT_BUDGET_SETTINGS, DEFAULT_QUICK_PROMPTS } from './data/seedData';
import {
  BudgetSettings,
  CurrencyCode,
  DateRangeFilter,
  Expense,
  ExpenseCategory,
  NavTab,
  PaymentMethod,
  QuickPromptTemplate,
  SavedSessionRecord,
} from './types/expense';
import {
  CURRENCY_CONFIG,
  exportExpensesToCsv,
  formatCurrency,
  formatReadableDate,
  formatTimestamp,
  getCurrentTimeString,
  getLocalDateKey,
  parseExpensePrompt,
  shiftDateKey,
} from './utils/promptParser';

const STORAGE_KEYS = {
  previousSession: 'daybook.previousSession.v2',
  savedArchives: 'daybook.savedArchives.v2',
  budgets: 'daybook.budgets.v3',
  prompts: 'daybook.quickPrompts.v2',
  currency: 'daybook.currency.v2',
  theme: 'daybook.theme.v2',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Always start fresh at ₹0.00 (zero entries) every time the application opens
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Previous session snapshot captured from prior visit (so user can save or restore it after reopening at ₹0)
  const [previousSession, setPreviousSession] = useState<SavedSessionRecord | null>(() =>
    readStorage<SavedSessionRecord | null>(STORAGE_KEYS.previousSession, null)
  );

  // Permanently saved session records
  const [savedRecords, setSavedRecords] = useState<SavedSessionRecord[]>(() =>
    readStorage<SavedSessionRecord[]>(STORAGE_KEYS.savedArchives, [])
  );

  const [budgets, setBudgets] = useState<BudgetSettings>(() =>
    readStorage<BudgetSettings>(STORAGE_KEYS.budgets, DEFAULT_BUDGET_SETTINGS)
  );
  const [quickPrompts, setQuickPrompts] = useState<QuickPromptTemplate[]>(() =>
    readStorage<QuickPromptTemplate[]>(STORAGE_KEYS.prompts, DEFAULT_QUICK_PROMPTS)
  );
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    readStorage<CurrencyCode>(STORAGE_KEYS.currency, 'INR')
  );
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.theme, false)
  );

  const [activeTab, setActiveTab] = useState<NavTab>('ledger');
  const [now, setNow] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => getLocalDateKey(new Date()));
  const [dateRange, setDateRange] = useState<DateRangeFilter>('7d');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'All'>('All');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Real-time 1-second clock & online/offline listener
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = new Date();
      setNow(current);
    }, 1000);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Persist current non-empty session as previousSession for next reopen without hydrating active expenses on load
  useEffect(() => {
    if (expenses.length === 0) return;
    const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
    const snapshot: SavedSessionRecord = {
      id: 'prev-session',
      label: 'Previous Session',
      savedAt: Date.now(),
      totalAmount,
      entryCount: expenses.length,
      expenses,
    };
    try {
      localStorage.setItem(STORAGE_KEYS.previousSession, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }, [expenses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.savedArchives, JSON.stringify(savedRecords));
    } catch {
      // Ignore
    }
  }, [savedRecords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
    } catch {
      // Ignore
    }
  }, [budgets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.prompts, JSON.stringify(quickPrompts));
    } catch {
      // Ignore
    }
  }, [quickPrompts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.currency, JSON.stringify(currency));
    } catch {
      // Ignore
    }
  }, [currency]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(darkMode));
    } catch {
      // Ignore
    }
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const todayKey = getLocalDateKey(now);
  const monthPrefix = todayKey.slice(0, 7);
  const liveTimeLabel = useMemo(
    () =>
      now.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }),
    [now]
  );
  const liveDateLabel = useMemo(
    () =>
      now.toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    [now]
  );

  const selectedDayTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date === selectedDate)
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, selectedDate]
  );

  const selectedDayCount = useMemo(
    () => expenses.filter((e) => e.date === selectedDate).length,
    [expenses, selectedDate]
  );

  const monthTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.date.startsWith(monthPrefix))
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, monthPrefix]
  );

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const min7d = shiftDateKey(todayKey, -6);
    const min30d = shiftDateKey(todayKey, -29);

    return expenses
      .filter((e) => {
        if (dateRange === 'selected' && e.date !== selectedDate) return false;
        if (dateRange === '7d' && (e.date < min7d || e.date > todayKey)) return false;
        if (dateRange === '30d' && (e.date < min30d || e.date > todayKey)) return false;
        if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
        if (q) {
          const hay = `${e.title} ${e.category} ${e.paymentMethod} ${e.note ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        if (a.time !== b.time) return b.time.localeCompare(a.time);
        return b.createdAt - a.createdAt;
      });
  }, [expenses, dateRange, selectedDate, todayKey, categoryFilter, searchQuery]);

  const handleQuickAdd = (data: {
    title: string;
    amount: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    date: string;
  }) => {
    const next: Expense = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: data.title,
      amount: data.amount,
      category: data.category,
      date: data.date,
      time: getCurrentTimeString(),
      paymentMethod: data.paymentMethod,
      createdAt: Date.now(),
    };
    setExpenses((prev) => [next, ...prev]);
    setSelectedDate(data.date);
    showToast(`Logged ${data.title} (${formatCurrency(data.amount, currency)})`);
  };

  const handleSaveModalExpense = (data: {
    id?: string;
    title: string;
    amount: number;
    category: ExpenseCategory;
    date: string;
    time: string;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => {
    if (data.id) {
      setExpenses((prev) =>
        prev.map((item) =>
          item.id === data.id
            ? {
                ...item,
                title: data.title,
                amount: data.amount,
                category: data.category,
                date: data.date,
                time: data.time,
                paymentMethod: data.paymentMethod,
                note: data.note,
              }
            : item
        )
      );
      showToast(`Updated ${data.title}`);
    } else {
      const next: Expense = {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: data.title,
        amount: data.amount,
        category: data.category,
        date: data.date,
        time: data.time,
        paymentMethod: data.paymentMethod,
        note: data.note,
        createdAt: Date.now(),
      };
      setExpenses((prev) => [next, ...prev]);
      setSelectedDate(data.date);
      showToast(`Logged ${data.title} (${formatCurrency(data.amount, currency)})`);
    }
  };

  const handleDeleteExpense = (id: string) => {
    const target = expenses.find((e) => e.id === id);
    setExpenses((prev) => {
      const next = prev.filter((e) => e.id !== id);
      if (next.length === 0) {
        try {
          localStorage.removeItem(STORAGE_KEYS.previousSession);
        } catch {
          // Ignore
        }
      }
      return next;
    });
    if (target) {
      showToast(`Removed ${target.title}`);
    }
  };

  const handleSaveCurrentSession = (customLabel?: string) => {
    if (expenses.length === 0) return;
    const totalAmount = expenses.reduce((s, e) => s + e.amount, 0);
    const now = Date.now();
    const record: SavedSessionRecord = {
      id: `save-${now}`,
      label: customLabel || `Session · ${formatTimestamp(now)}`,
      savedAt: now,
      totalAmount,
      entryCount: expenses.length,
      expenses: [...expenses],
    };
    setSavedRecords((prev) => [record, ...prev]);
    showToast(`Saved ${expenses.length} entries (${formatCurrency(totalAmount, currency)})`);
  };

  const handleSavePreviousSession = () => {
    if (!previousSession || previousSession.entryCount === 0) return;
    const now = Date.now();
    const record: SavedSessionRecord = {
      id: `save-${now}`,
      label: `Previous Session · ${formatTimestamp(previousSession.savedAt)}`,
      savedAt: now,
      totalAmount: previousSession.totalAmount,
      entryCount: previousSession.entryCount,
      expenses: [...previousSession.expenses],
    };
    setSavedRecords((prev) => [record, ...prev]);
    setPreviousSession(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.previousSession);
    } catch {
      // Ignore
    }
    showToast(
      `Saved previous data (${formatCurrency(record.totalAmount, currency)})`
    );
  };

  const handleDismissPreviousSession = () => {
    setPreviousSession(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.previousSession);
    } catch {
      // Ignore
    }
  };

  const handleRestoreExpenses = (
    expensesToLoad: Expense[],
    mode: 'replace' | 'merge' = 'merge'
  ) => {
    if (mode === 'replace') {
      setExpenses([...expensesToLoad]);
    } else {
      setExpenses((prev) => {
        const existingIds = new Set(prev.map((e) => e.id));
        const additions = expensesToLoad.filter((e) => !existingIds.has(e.id));
        return [...additions, ...prev];
      });
    }
    setPreviousSession(null);
    setActiveTab('ledger');
    showToast(`Loaded ${expensesToLoad.length} entries into ledger`);
  };

  const handleRunQuickPromptFromStudio = (promptText: string) => {
    const parsed = parseExpensePrompt(promptText, todayKey);
    if (parsed.isValid && parsed.amount !== null) {
      handleQuickAdd({
        title: parsed.title,
        amount: parsed.amount,
        category: parsed.category,
        paymentMethod: parsed.paymentMethod,
        date: parsed.date,
      });
      setActiveTab('ledger');
    }
  };

  const hasDailyLimit = budgets.dailyLimit > 0;
  const dailyRemaining = hasDailyLimit ? budgets.dailyLimit - selectedDayTotal : 0;
  const dailyRatio = hasDailyLimit ? (selectedDayTotal / budgets.dailyLimit) * 100 : 0;
  const dailyStatus = !hasDailyLimit
    ? { label: 'Real-time', cls: 'text-emerald-700 dark:text-emerald-400' }
    : dailyRatio > 100
    ? { label: 'Over budget', cls: 'text-red-600 dark:text-red-400' }
    : dailyRatio >= 80
    ? { label: 'Near limit', cls: 'text-amber-600 dark:text-amber-400' }
    : { label: 'Under budget', cls: 'text-emerald-700 dark:text-emerald-400' };

  const monthlyPct =
    budgets.monthlyLimit > 0 ? Math.min((monthTotal / budgets.monthlyLimit) * 100, 100) : 0;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'ledger', label: 'Daily Ledger', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'saved', label: 'Saved Data', icon: <Archive className="w-4 h-4" /> },
    { id: 'trends', label: 'Spending Trends', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'budgets', label: 'Budgets & Limits', icon: <Sliders className="w-4 h-4" /> },
    { id: 'prompts', label: 'Prompt Studio', icon: <TerminalSquare className="w-4 h-4" /> },
  ];

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Daily Ledger';

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-4">
      <div>
        <div className="px-2.5 py-2 mb-6 flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Daybook
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.id === 'saved' && savedRecords.length > 0 && (
                  <span className="text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                    {savedRecords.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Session Summary */}
        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 px-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Session Total</span>
            <span className="font-mono tabular-nums">
              {((monthTotal / Math.max(budgets.monthlyLimit, 1)) * 100).toFixed(0)}%
            </span>
          </div>
          <div className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(monthTotal, currency)}
          </div>
          <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                monthTotal > budgets.monthlyLimit
                  ? 'bg-red-600'
                  : monthTotal >= budgets.monthlyLimit * 0.8
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
              }`}
              style={{ width: `${monthlyPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            Cap {formatCurrency(budgets.monthlyLimit, currency)}
          </div>
        </div>
      </div>

      {/* Bottom Workspace Controls */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <label
            htmlFor="currency-select"
            className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            Currency
          </label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="h-8 px-2 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-600 cursor-pointer"
          >
            {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_CONFIG[code].label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">Appearance</span>
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 px-1">
          {!confirmReset ? (
            <div className="flex items-center justify-between text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setExpenses([]);
                  showToast('Reset current session to ₹0.00');
                }}
                className="text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
              >
                Reset to {CURRENCY_CONFIG[currency].symbol}0
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
              >
                Clear Saved
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-red-600 dark:text-red-400 font-medium">Clear saved?</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSavedRecords([]);
                    setPreviousSession(null);
                    try {
                      localStorage.removeItem(STORAGE_KEYS.previousSession);
                    } catch {
                      // Ignore
                    }
                    setConfirmReset(false);
                    showToast('Cleared saved records');
                  }}
                  className="font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-62 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, max 2 single-line actions on right */}
        <header className="h-14 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 -ml-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">Daybook</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 hidden sm:inline">
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSaveCurrentSession()}
              disabled={expenses.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Save Data</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Expense
            </button>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1180px] w-full mx-auto space-y-6">
          {activeTab === 'ledger' && (
            <>
              {/* Day Switcher + Real-Time Clock + Download App */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
                    aria-label="Previous day"
                    className="h-9 w-9 inline-flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    aria-label="Selected day"
                    className="h-9 px-3 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />

                  <button
                    type="button"
                    onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
                    aria-label="Next day"
                    className="h-9 w-9 inline-flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {selectedDate !== todayKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(todayKey)}
                      className="h-9 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                    >
                      Jump to Today
                    </button>
                  )}

                  <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                    {formatReadableDate(selectedDate)}{' '}
                    <span aria-hidden="true">·</span>{' '}
                    <span className="font-mono tabular-nums">{selectedDayCount}</span>{' '}
                    {selectedDayCount === 1 ? 'entry' : 'entries'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                    <span>{liveDateLabel}</span>
                    <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-slate-600">
                      ·
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {liveTimeLabel}
                    </span>
                  </div>
                  <PWAInstallButton />
                </div>
              </div>

              {/* 3-Metric Pacing Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {formatReadableDate(selectedDate)} Spend
                    </span>
                    <span className={`text-xs font-medium ${dailyStatus.cls}`}>
                      {dailyStatus.label}
                    </span>
                  </div>
                  <div className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(selectedDayTotal, currency)}
                  </div>
                  <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {hasDailyLimit
                      ? `Target ${formatCurrency(budgets.dailyLimit, currency)}`
                      : `Target ${formatCurrency(0, currency)}`}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Daily Remaining
                  </span>
                  <div
                    className={`mt-1.5 text-2xl font-semibold font-mono tabular-nums ${
                      hasDailyLimit && dailyRemaining < 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {hasDailyLimit && dailyRemaining < 0 ? '-' : ''}
                    {formatCurrency(Math.abs(dailyRemaining), currency)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {!hasDailyLimit
                      ? 'Set a daily target in Budgets if needed'
                      : dailyRemaining >= 0
                      ? 'Left within daily cap'
                      : 'Above daily target'}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Session Total
                  </span>
                  <div className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(monthTotal, currency)}
                  </div>
                  <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {monthlyPct.toFixed(0)}% of {formatCurrency(budgets.monthlyLimit, currency)}
                  </div>
                </div>
              </div>

              {/* Hero Focal Anchor: Quick-Log Expense Prompt */}
              <PromptEntryBar
                selectedDate={selectedDate}
                currency={currency}
                quickPrompts={quickPrompts}
                onAddExpense={handleQuickAdd}
                onOpenManualModal={() => {
                  setEditingExpense(null);
                  setIsModalOpen(true);
                }}
              />

              {/* Ledger Table */}
              <ExpenseTable
                expenses={filteredExpenses}
                totalCount={expenses.length}
                currency={currency}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                categoryFilter={categoryFilter}
                onCategoryFilterChange={setCategoryFilter}
                dateRange={dateRange}
                onDateRangeChange={setDateRange}
                onEditExpense={(expense) => {
                  setEditingExpense(expense);
                  setIsModalOpen(true);
                }}
                onDeleteExpense={handleDeleteExpense}
                onOpenNewExpense={() => {
                  setEditingExpense(null);
                  setIsModalOpen(true);
                }}
                onExportCsv={() => {
                  exportExpensesToCsv(expenses);
                  showToast('Exported CSV');
                }}
                previousSession={previousSession}
                onSavePreviousSession={handleSavePreviousSession}
                onRestorePreviousSession={() => {
                  if (previousSession) {
                    handleRestoreExpenses(previousSession.expenses, 'replace');
                  }
                }}
                onDismissPreviousSession={handleDismissPreviousSession}
              />
            </>
          )}

          {activeTab === 'saved' && (
            <SavedDataView
              currentExpenses={expenses}
              previousSession={previousSession}
              savedRecords={savedRecords}
              currency={currency}
              onSaveCurrentSession={handleSaveCurrentSession}
              onSavePreviousSession={handleSavePreviousSession}
              onRestoreRecord={handleRestoreExpenses}
              onDeleteRecord={(id) => {
                setSavedRecords((prev) => prev.filter((r) => r.id !== id));
                showToast('Deleted saved record');
              }}
              onDismissPreviousSession={handleDismissPreviousSession}
            />
          )}

          {activeTab === 'trends' && (
            <SpendingTrendsView
              expenses={expenses}
              budgets={budgets}
              currency={currency}
              onSelectDateInLedger={(dateKey) => {
                setSelectedDate(dateKey);
                setDateRange('selected');
                setActiveTab('ledger');
              }}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              expenses={expenses}
              budgets={budgets}
              currency={currency}
              onUpdateBudgets={setBudgets}
            />
          )}

          {activeTab === 'prompts' && (
            <PromptStudioView
              expenses={expenses}
              budgets={budgets}
              currency={currency}
              quickPrompts={quickPrompts}
              onUpdateQuickPrompts={setQuickPrompts}
              onRunQuickPrompt={handleRunQuickPromptFromStudio}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Modal */}
      <ExpenseModal
        isOpen={isModalOpen}
        editingExpense={editingExpense}
        defaultDate={selectedDate}
        currency={currency}
        onClose={() => {
          setIsModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveModalExpense}
      />

      {/* Offline Status Indicator */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 px-3.5 py-2 text-xs font-medium bg-amber-600 text-white rounded-lg shadow-lg"
        >
          Offline Mode — Entries save locally
        </div>
      )}

      {/* Non-intrusive Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
