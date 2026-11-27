import React, { useState } from 'react';
import { Bookmark, Download, RotateCcw, Trash2 } from 'lucide-react';
import { CurrencyCode, Expense, SavedSessionRecord } from '../types/expense';
import {
  exportExpensesToCsv,
  formatCurrency,
  formatTimestamp,
} from '../utils/promptParser';

interface SavedDataViewProps {
  currentExpenses: Expense[];
  previousSession: SavedSessionRecord | null;
  savedRecords: SavedSessionRecord[];
  currency: CurrencyCode;
  onSaveCurrentSession: (label?: string) => void;
  onSavePreviousSession: () => void;
  onRestoreRecord: (expensesToLoad: Expense[], mode: 'replace' | 'merge') => void;
  onDeleteRecord: (id: string) => void;
  onDismissPreviousSession: () => void;
}

export const SavedDataView: React.FC<SavedDataViewProps> = ({
  currentExpenses,
  previousSession,
  savedRecords,
  currency,
  onSaveCurrentSession,
  onSavePreviousSession,
  onRestoreRecord,
  onDeleteRecord,
  onDismissPreviousSession,
}) => {
  const [customLabel, setCustomLabel] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const currentTotal = currentExpenses.reduce((s, e) => s + e.amount, 0);

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentExpenses.length === 0) return;
    onSaveCurrentSession(customLabel.trim() || undefined);
    setCustomLabel('');
  };

  return (
    <div className="space-y-6">
      {/* Save Current Session */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Save Current Session Data
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Because the active ledger resets to {formatCurrency(0, currency)} whenever the app reopens, save any session you want to keep before closing.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
            Active: {currentExpenses.length}{' '}
            {currentExpenses.length === 1 ? 'entry' : 'entries'} ·{' '}
            {formatCurrency(currentTotal, currency)}
          </div>
        </div>

        <form onSubmit={handleSaveCurrent} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={customLabel}
            onChange={(e) => setCustomLabel(e.target.value)}
            placeholder="Optional label (e.g. Thursday Evening Expenses)"
            className="flex-1 h-10 px-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
          />
          <button
            type="submit"
            disabled={currentExpenses.length === 0}
            className="h-10 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Save Current Data
          </button>
        </form>
      </section>

      {/* Unarchived Previous Session (captured before reopen) */}
      {previousSession && previousSession.entryCount > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Previous Session (Unarchived)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                {previousSession.entryCount}{' '}
                {previousSession.entryCount === 1 ? 'entry' : 'entries'} ·{' '}
                {formatCurrency(previousSession.totalAmount, currency)} · Last active{' '}
                {formatTimestamp(previousSession.savedAt)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onSavePreviousSession}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                Save Previous Data
              </button>
              <button
                type="button"
                onClick={() => onRestoreRecord(previousSession.expenses, 'merge')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Load into Ledger
              </button>
              <button
                type="button"
                onClick={() =>
                  exportExpensesToCsv(previousSession.expenses, 'daybook-previous-session')
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={onDismissPreviousSession}
                className="px-2.5 py-2 text-xs text-slate-400 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Saved Archives List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Saved Expense Records
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Saved snapshots stay available across sessions so you can review, export, or reload them anytime.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {savedRecords.length} {savedRecords.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {savedRecords.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No saved records yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Log expenses in your ledger and click Save Data to keep a permanent snapshot here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {savedRecords.map((record) => {
              const isExpanded = expandedId === record.id;
              return (
                <div key={record.id} className="p-5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : record.id)}
                        className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-400 text-left cursor-pointer"
                      >
                        {record.label}
                      </button>
                      <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        {formatCurrency(record.totalAmount, currency)} · {record.entryCount}{' '}
                        {record.entryCount === 1 ? 'entry' : 'entries'} · Saved{' '}
                        {formatTimestamp(record.savedAt)}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : record.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white whitespace-nowrap cursor-pointer"
                      >
                        {isExpanded ? 'Hide Items' : 'View Items'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRestoreRecord(record.expenses, 'merge')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore to Ledger
                      </button>
                      <button
                        type="button"
                        onClick={() => exportExpensesToCsv(record.expenses, 'daybook-saved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(record.id)}
                        aria-label={`Delete ${record.label}`}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
                      {record.expenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {exp.title}
                            </span>
                            <span className="text-slate-400 dark:text-slate-500 ml-2">
                              {exp.date} · {exp.category} · {exp.paymentMethod}
                            </span>
                          </div>
                          <span className="font-mono font-medium text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                            {formatCurrency(exp.amount, currency)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
