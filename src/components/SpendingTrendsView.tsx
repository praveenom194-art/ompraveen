import React, { useMemo, useState } from 'react';
import {
  BudgetSettings,
  CurrencyCode,
  Expense,
  ExpenseCategory,
} from '../types/expense';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatShortMonthDay,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/promptParser';

interface SpendingTrendsViewProps {
  expenses: Expense[];
  budgets: BudgetSettings;
  currency: CurrencyCode;
  onSelectDateInLedger: (dateKey: string) => void;
}

export const SpendingTrendsView: React.FC<SpendingTrendsViewProps> = ({
  expenses,
  budgets,
  currency,
  onSelectDateInLedger,
}) => {
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const todayKey = getLocalDateKey(new Date());

  const dailySeries = useMemo(() => {
    const days: Array<{ dateKey: string; label: string; total: number; count: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const dk = shiftDateKey(todayKey, -i);
      const dayExpenses = expenses.filter((e) => e.date === dk);
      const total = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
      days.push({
        dateKey: dk,
        label: formatShortMonthDay(dk),
        total,
        count: dayExpenses.length,
      });
    }
    return days;
  }, [expenses, todayKey]);

  const maxDailyValue = useMemo(() => {
    const maxSpend = Math.max(...dailySeries.map((d) => d.total), 0);
    return Math.max(maxSpend, budgets.dailyLimit * 1.15, 50);
  }, [dailySeries, budgets.dailyLimit]);

  const fourteenDayTotal = useMemo(
    () => dailySeries.reduce((sum, d) => sum + d.total, 0),
    [dailySeries]
  );

  const fourteenDayAvg = fourteenDayTotal / 14;

  const activeDaysCount = useMemo(
    () => dailySeries.filter((d) => d.total > 0).length,
    [dailySeries]
  );

  const categoryTotals = useMemo(() => {
    const currentMonthPrefix = todayKey.slice(0, 7);
    const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthPrefix));
    const totalMonth = monthExpenses.reduce((s, e) => s + e.amount, 0);

    const rows = EXPENSE_CATEGORIES.map((cat: ExpenseCategory) => {
      const items = monthExpenses.filter((e) => e.category === cat);
      const total = items.reduce((s, e) => s + e.amount, 0);
      return {
        category: cat,
        total,
        count: items.length,
        share: totalMonth > 0 ? (total / totalMonth) * 100 : 0,
      };
    })
      .filter((r) => r.total > 0)
      .sort((a, b) => b.total - a.total);

    return { rows, totalMonth };
  }, [expenses, todayKey]);

  const paymentSplit = useMemo(() => {
    const currentMonthPrefix = todayKey.slice(0, 7);
    const monthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthPrefix));
    const totalMonth = monthExpenses.reduce((s, e) => s + e.amount, 0);

    return PAYMENT_METHODS.map((pm) => {
      const items = monthExpenses.filter((e) => e.paymentMethod === pm);
      const total = items.reduce((s, e) => s + e.amount, 0);
      return {
        method: pm,
        total,
        count: items.length,
        share: totalMonth > 0 ? (total / totalMonth) * 100 : 0,
      };
    }).sort((a, b) => b.total - a.total);
  }, [expenses, todayKey]);

  const hoveredItem = dailySeries.find((d) => d.dateKey === hoveredDay) ?? null;
  const limitLinePercent = Math.min((budgets.dailyLimit / maxDailyValue) * 100, 100);

  return (
    <div className="space-y-6">
      {/* Top 3-metric summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            14-Day Total Spend
          </p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(fourteenDayTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {activeDaysCount} active {activeDaysCount === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            14-Day Daily Average
          </p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(fourteenDayAvg, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Target {formatCurrency(budgets.dailyLimit, currency)} / day
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Top Category (This Month)
          </p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 dark:text-slate-100 truncate">
            {categoryTotals.rows[0]?.category ?? 'None'}
          </p>
          <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {categoryTotals.rows[0]
              ? `${formatCurrency(categoryTotals.rows[0].total, currency)} (${categoryTotals.rows[0].share.toFixed(0)}%)`
              : 'No monthly entries yet'}
          </p>
        </div>
      </div>

      {/* 14-Day Bar Chart */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              14-Day Daily Spend Rhythm
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click any bar to inspect that day in the ledger. Dashed line marks your{' '}
              <span className="font-mono tabular-nums">
                {formatCurrency(budgets.dailyLimit, currency)}
              </span>{' '}
              daily target.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums min-h-[20px]">
            {hoveredItem ? (
              <span>
                {hoveredItem.label} · {formatCurrency(hoveredItem.total, currency)} ·{' '}
                {hoveredItem.count} {hoveredItem.count === 1 ? 'entry' : 'entries'}
              </span>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">Hover a bar for detail</span>
            )}
          </div>
        </div>

        <div className="relative h-56 pt-4 pb-6 px-2">
          {/* Daily limit dashed line */}
          {budgets.dailyLimit > 0 && (
            <div
              className="absolute left-0 right-0 border-t border-dashed border-amber-500/70 pointer-events-none z-10"
              style={{ bottom: `calc(24px + ${limitLinePercent}% * 0.82)` }}
            >
              <span className="absolute right-1 -top-4 text-[10px] font-mono text-amber-600 dark:text-amber-400 tabular-nums bg-white dark:bg-slate-900 px-1">
                Target {formatCurrency(budgets.dailyLimit, currency)}
              </span>
            </div>
          )}

          <div className="h-full flex items-end justify-between gap-1.5 sm:gap-2.5">
            {dailySeries.map((day) => {
              const heightPct = maxDailyValue > 0 ? (day.total / maxDailyValue) * 100 : 0;
              const isOver = budgets.dailyLimit > 0 && day.total > budgets.dailyLimit;
              const isToday = day.dateKey === todayKey;

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onMouseEnter={() => setHoveredDay(day.dateKey)}
                  onMouseLeave={() => setHoveredDay(null)}
                  onClick={() => onSelectDateInLedger(day.dateKey)}
                  aria-label={`${day.label}: ${formatCurrency(day.total, currency)}`}
                  className="group flex-1 h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer focus:outline-none"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      style={{ height: `${Math.max(heightPct, day.total > 0 ? 4 : 1.5)}%` }}
                      className={`w-full max-w-[32px] rounded-t-md transition-colors ${
                        day.total === 0
                          ? 'bg-slate-100 dark:bg-slate-800'
                          : isOver
                          ? 'bg-red-500/85 group-hover:bg-red-600'
                          : isToday
                          ? 'bg-emerald-600 group-hover:bg-emerald-500'
                          : 'bg-slate-700 dark:bg-slate-400 group-hover:bg-emerald-600 dark:group-hover:bg-emerald-500'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-mono tabular-nums whitespace-nowrap ${
                      isToday
                        ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {day.dateKey.slice(8)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Category Breakdown + Payment Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Monthly Spending by Category
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {formatCurrency(categoryTotals.totalMonth, currency)} total
            </span>
          </div>

          {categoryTotals.rows.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              Log entries this month to view category distribution.
            </p>
          ) : (
            <div className="space-y-3.5">
              {categoryTotals.rows.map((row) => (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {row.category}
                      </span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {row.count} {row.count === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span className="text-slate-400 dark:text-slate-500">
                        {row.share.toFixed(1)}%
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 w-20 text-right">
                        {formatCurrency(row.total, currency)}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                      style={{ width: `${Math.max(row.share, 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Payment Methods (Month)
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {paymentSplit.map((item) => (
              <div
                key={item.method}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-medium text-slate-800 dark:text-slate-200">
                    {item.method}
                  </div>
                  <div className="text-slate-400 dark:text-slate-500 font-mono tabular-nums mt-0.5">
                    {item.count} {item.count === 1 ? 'tx' : 'txs'} · {item.share.toFixed(0)}%
                  </div>
                </div>
                <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(item.total, currency)}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
