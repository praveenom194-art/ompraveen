import React from 'react';
import { Bookmark, Download, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  DateRangeFilter,
  Expense,
  ExpenseCategory,
  SavedSessionRecord,
} from '../types/expense';
import {
  EXPENSE_CATEGORIES,
  formatCurrency,
  formatReadableDate,
  formatTimestamp,
} from '../utils/promptParser';

interface ExpenseTableProps {
  expenses: Expense[];
  totalCount: number;
  currency: CurrencyCode;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categoryFilter: ExpenseCategory | 'All';
  onCategoryFilterChange: (cat: ExpenseCategory | 'All') => void;
  dateRange: DateRangeFilter;
  onDateRangeChange: (range: DateRangeFilter) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onOpenNewExpense: () => void;
  onExportCsv: () => void;
  previousSession: SavedSessionRecord | null;
  onSavePreviousSession: () => void;
  onRestorePreviousSession: () => void;
  onDismissPreviousSession: () => void;
}

const RANGE_OPTIONS: Array<{ value: DateRangeFilter; label: string }> = [
  { value: 'selected', label: 'Selected Day' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'all', label: 'All Time' },
];

export const ExpenseTable: React.FC<ExpenseTableProps> = ({
  expenses,
  totalCount,
  currency,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  dateRange,
  onDateRangeChange,
  onEditExpense,
  onDeleteExpense,
  onOpenNewExpense,
  onExportCsv,
  previousSession,
  onSavePreviousSession,
  onRestorePreviousSession,
  onDismissPreviousSession,
}) => {
  const filteredTotal = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <section
      aria-label="Expense ledger"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Date range filter"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
          >
            {RANGE_OPTIONS.map((opt) => {
              const active = dateRange === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onDateRangeChange(opt.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-52 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search merchant or note..."
              aria-label="Search expenses"
              className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value as ExpenseCategory | 'All')}
            aria-label="Filter by category"
            className="h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:border-emerald-600 cursor-pointer"
          >
            <option value="All">All Categories</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={totalCount === 0}
            className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Empty states */}
      {totalCount === 0 ? (
        <div className="py-12 px-6">
          <div className="text-center max-w-md mx-auto">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Current session starts fresh at {formatCurrency(0, currency)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Use the quick-log prompt above or add an entry manually to start tracking expenses for this session.
            </p>
            <button
              type="button"
              onClick={onOpenNewExpense}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log First Entry
            </button>
          </div>

          {previousSession && previousSession.entryCount > 0 && (
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800/80 max-w-xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Previous session data found
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                  {previousSession.entryCount}{' '}
                  {previousSession.entryCount === 1 ? 'entry' : 'entries'} ·{' '}
                  {formatCurrency(previousSession.totalAmount, currency)} ·{' '}
                  {formatTimestamp(previousSession.savedAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onSavePreviousSession}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Save Previous Data
                </button>
                <button
                  type="button"
                  onClick={onRestorePreviousSession}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore
                </button>
                <button
                  type="button"
                  onClick={onDismissPreviousSession}
                  className="px-2 py-1.5 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>
      ) : expenses.length === 0 ? (
        <div className="py-12 px-6 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No entries match this filter
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Try switching to a wider date range or clearing your search terms.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onCategoryFilterChange('All');
              onDateRangeChange('30d');
            }}
            className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">Date</th>
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-3 whitespace-nowrap hidden sm:table-cell">Method</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Amount</th>
                  <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap w-20">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {expenses.map((expense) => (
                  <tr
                    key={expense.id}
                    className="group hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 pl-4 pr-3 whitespace-nowrap">
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {formatReadableDate(expense.date)}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                        {expense.time}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 min-w-[180px]">
                      <div className="font-medium text-slate-900 dark:text-slate-100 leading-snug">
                        {expense.title}
                      </div>
                      {expense.note && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs mt-0.5">
                          {expense.note}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                      {expense.category}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                      {expense.paymentMethod}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap font-mono text-sm font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(expense.amount, currency)}
                    </td>
                    <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEditExpense(expense)}
                          aria-label={`Edit ${expense.title}`}
                          className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(expense.id)}
                          aria-label={`Delete ${expense.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing{' '}
              <span className="font-mono font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                {expenses.length}
              </span>{' '}
              {expenses.length === 1 ? 'entry' : 'entries'}
            </span>
            <div className="flex items-center gap-2">
              <span>Filtered subtotal</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(filteredTotal, currency)}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
