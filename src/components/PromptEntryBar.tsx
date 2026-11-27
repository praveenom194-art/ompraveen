import React, { useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Plus, SlidersHorizontal } from 'lucide-react';
import {
  CurrencyCode,
  ExpenseCategory,
  PaymentMethod,
  QuickPromptTemplate,
} from '../types/expense';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatReadableDate,
  parseExpensePrompt,
} from '../utils/promptParser';

interface PromptEntryBarProps {
  selectedDate: string;
  currency: CurrencyCode;
  quickPrompts: QuickPromptTemplate[];
  onAddExpense: (data: {
    title: string;
    amount: number;
    category: ExpenseCategory;
    paymentMethod: PaymentMethod;
    date: string;
  }) => void;
  onOpenManualModal: () => void;
}

export const PromptEntryBar: React.FC<PromptEntryBarProps> = ({
  selectedDate,
  currency,
  quickPrompts,
  onAddExpense,
  onOpenManualModal,
}) => {
  const [input, setInput] = useState('');
  const [overrideCategory, setOverrideCategory] = useState<ExpenseCategory | null>(null);
  const [overridePayment, setOverridePayment] = useState<PaymentMethod | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseExpensePrompt(input, selectedDate), [input, selectedDate]);

  const effectiveCategory = overrideCategory ?? parsed.category;
  const effectivePayment = overridePayment ?? parsed.paymentMethod;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.isValid || parsed.amount === null) return;

    onAddExpense({
      title: parsed.title,
      amount: parsed.amount,
      category: effectiveCategory,
      paymentMethod: effectivePayment,
      date: parsed.date,
    });
    setInput('');
    setOverrideCategory(null);
    setOverridePayment(null);
  };

  const handleApplyQuickPrompt = (promptText: string) => {
    setInput(promptText);
    setOverrideCategory(null);
    setOverridePayment(null);
    inputRef.current?.focus();
  };

  return (
    <section
      aria-label="Quick-log expense prompt"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Quick-Log Expense Prompt
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Type an amount, item, and optional payment or date — e.g.{' '}
            <span className="font-mono text-slate-700 dark:text-slate-300">
              ₹180 lunch thali upi
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenManualModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Full Form
        </button>
      </div>

      <form onSubmit={handleSubmit} className="relative flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (!e.target.value.trim()) {
                setOverrideCategory(null);
                setOverridePayment(null);
              }
            }}
            placeholder="e.g. ₹45 filter coffee gpay or ₹320 auto ride yesterday"
            aria-label="Expense prompt input"
            className="w-full h-11 pl-3.5 pr-10 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
          />
          {input && (
            <button
              type="button"
              onClick={() => {
                setInput('');
                setOverrideCategory(null);
                setOverridePayment(null);
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={!parsed.isValid}
          className="h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          Log Entry
          <CornerDownLeft className="w-3.5 h-3.5 opacity-75 hidden sm:inline" />
        </button>
      </form>

      {/* Live Parsed Preview Row (clean inline text, zero-pill) */}
      {input.trim().length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
            <span className="font-medium text-slate-500 dark:text-slate-400">Parsed:</span>
            {parsed.amount !== null ? (
              <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatCurrency(parsed.amount, currency)}
              </span>
            ) : (
              <span className="text-amber-600 dark:text-amber-400 font-medium">
                Enter an amount
              </span>
            )}
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {parsed.title || 'Description'}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
              ·
            </span>
            <span>{formatReadableDate(parsed.date)}</span>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span>Category</span>
              <select
                value={effectiveCategory}
                onChange={(e) => setOverrideCategory(e.target.value as ExpenseCategory)}
                className="bg-transparent text-slate-800 dark:text-slate-200 font-medium border-b border-slate-200 dark:border-slate-700 py-0.5 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-white dark:bg-slate-900">
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span>Method</span>
              <select
                value={effectivePayment}
                onChange={(e) => setOverridePayment(e.target.value as PaymentMethod)}
                className="bg-transparent text-slate-800 dark:text-slate-200 font-medium border-b border-slate-200 dark:border-slate-700 py-0.5 focus:outline-none focus:border-emerald-600 cursor-pointer"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm} className="bg-white dark:bg-slate-900">
                    {pm}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      {/* 1-Tap Quick-Prompt Templates */}
      {quickPrompts.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="text-slate-400 dark:text-slate-500 font-medium whitespace-nowrap">
            Quick prompts:
          </span>
          {quickPrompts.map((qp) => (
            <button
              key={qp.id}
              type="button"
              onClick={() => handleApplyQuickPrompt(qp.promptText)}
              className="text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {qp.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
