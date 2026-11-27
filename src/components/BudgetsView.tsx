import React from 'react';
import {
  BudgetSettings,
  CurrencyCode,
  Expense,
  ExpenseCategory,
} from '../types/expense';
import {
  CURRENCY_CONFIG,
  EXPENSE_CATEGORIES,
  formatCurrency,
  getLocalDateKey,
} from '../utils/promptParser';

interface BudgetsViewProps {
  expenses: Expense[];
  budgets: BudgetSettings;
  currency: CurrencyCode;
  onUpdateBudgets: (next: BudgetSettings) => void;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  expenses,
  budgets,
  currency,
  onUpdateBudgets,
}) => {
  const monthPrefix = getLocalDateKey(new Date()).slice(0, 7);
  const monthExpenses = expenses.filter((e) => e.date.startsWith(monthPrefix));
  const totalMonthSpend = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const monthlyRatio =
    budgets.monthlyLimit > 0 ? (totalMonthSpend / budgets.monthlyLimit) * 100 : 0;

  const getStatusMeta = (spent: number, limit: number) => {
    if (limit <= 0) {
      return {
        label: 'No limit set',
        textClass: 'text-slate-500 dark:text-slate-400',
        barClass: 'bg-slate-400',
      };
    }
    const pct = (spent / limit) * 100;
    if (pct > 100) {
      return {
        label: 'Over budget',
        textClass: 'text-red-600 dark:text-red-400',
        barClass: 'bg-red-600 dark:bg-red-500',
      };
    }
    if (pct >= 80) {
      return {
        label: 'Near limit',
        textClass: 'text-amber-600 dark:text-amber-400',
        barClass: 'bg-amber-500',
      };
    }
    return {
      label: 'Under budget',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
    };
  };

  const monthStatus = getStatusMeta(totalMonthSpend, budgets.monthlyLimit);

  return (
    <div className="space-y-6">
      {/* Primary Daily & Monthly Caps */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily & Monthly Targets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Changes save automatically and update pacing indicators across your ledger.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Daily Spending Target ({CURRENCY_CONFIG[currency].symbol})
            </label>
            <input
              type="number"
              min="0"
              step="50"
              value={budgets.dailyLimit}
              onChange={(e) =>
                onUpdateBudgets({
                  ...budgets,
                  dailyLimit: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Used as the benchmark line in your Daily Ledger and 14-Day Spend Rhythm chart.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Monthly Budget Cap ({CURRENCY_CONFIG[currency].symbol})
              </label>
              <span className={`text-xs font-medium ${monthStatus.textClass}`}>
                {monthStatus.label}
              </span>
            </div>
            <input
              type="number"
              min="1"
              step="50"
              value={budgets.monthlyLimit}
              onChange={(e) =>
                onUpdateBudgets({
                  ...budgets,
                  monthlyLimit: Math.max(1, Number(e.target.value) || 0),
                })
              }
              className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
            <div className="mt-2.5 space-y-1">
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${monthStatus.barClass}`}
                  style={{ width: `${Math.min(monthlyRatio, 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{formatCurrency(totalMonthSpend, currency)} spent this month</span>
                <span>{monthlyRatio.toFixed(0)}%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Per-Category Caps Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Monthly Category Allocations
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Adjust monthly caps per category and monitor current utilization.
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {EXPENSE_CATEGORIES.map((cat: ExpenseCategory) => {
            const spent = monthExpenses
              .filter((e) => e.category === cat)
              .reduce((s, e) => s + e.amount, 0);
            const cap = budgets.categoryLimits[cat] ?? 0;
            const pct = cap > 0 ? (spent / cap) * 100 : 0;
            const status = getStatusMeta(spent, cap);

            return (
              <div
                key={cat}
                className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 items-center gap-3"
              >
                <div className="md:col-span-3">
                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {cat}
                  </div>
                  <div className={`text-xs font-medium mt-0.5 ${status.textClass}`}>
                    {status.label}
                  </div>
                </div>

                <div className="md:col-span-5">
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${status.barClass}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{formatCurrency(spent, currency)} spent</span>
                    <span>{cap > 0 ? `${pct.toFixed(0)}%` : '—'}</span>
                  </div>
                </div>

                <div className="md:col-span-4 flex items-center md:justify-end gap-2">
                  <label className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    Monthly cap
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={cap}
                    onChange={(e) =>
                      onUpdateBudgets({
                        ...budgets,
                        categoryLimits: {
                          ...budgets.categoryLimits,
                          [cat]: Math.max(0, Number(e.target.value) || 0),
                        },
                      })
                    }
                    className="w-28 h-9 px-2.5 text-right text-xs font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
