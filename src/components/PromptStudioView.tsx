import React, { useMemo, useState } from 'react';
import { Check, Copy, Play, Plus, Trash2 } from 'lucide-react';
import {
  BudgetSettings,
  CurrencyCode,
  Expense,
  ExpenseCategory,
  QuickPromptTemplate,
} from '../types/expense';
import {
  EXPENSE_CATEGORIES,
  formatCurrency,
  getLocalDateKey,
  shiftDateKey,
} from '../utils/promptParser';

interface PromptStudioViewProps {
  expenses: Expense[];
  budgets: BudgetSettings;
  currency: CurrencyCode;
  quickPrompts: QuickPromptTemplate[];
  onUpdateQuickPrompts: (next: QuickPromptTemplate[]) => void;
  onRunQuickPrompt: (promptText: string) => void;
}

export const PromptStudioView: React.FC<PromptStudioViewProps> = ({
  expenses,
  budgets,
  currency,
  quickPrompts,
  onUpdateQuickPrompts,
  onRunQuickPrompt,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newPromptText, setNewPromptText] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>('Coffee & Snacks');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const todayKey = getLocalDateKey(new Date());
  const weekStartKey = shiftDateKey(todayKey, -6);

  const todayExpenses = useMemo(
    () => expenses.filter((e) => e.date === todayKey),
    [expenses, todayKey]
  );
  const weekExpenses = useMemo(
    () => expenses.filter((e) => e.date >= weekStartKey && e.date <= todayKey),
    [expenses, weekStartKey, todayKey]
  );

  const todayTotal = todayExpenses.reduce((s, e) => s + e.amount, 0);
  const weekTotal = weekExpenses.reduce((s, e) => s + e.amount, 0);

  const copyReadyPrompts = useMemo(() => {
    const todayLines =
      todayExpenses.length > 0
        ? todayExpenses
            .map(
              (e) =>
                `- ${formatCurrency(e.amount, currency)} | ${e.title} (${e.category}, ${e.paymentMethod})`
            )
            .join('\n')
        : '- No entries logged today yet.';

    const weekTopCategory = (() => {
      const map = new Map<string, number>();
      weekExpenses.forEach((e) => map.set(e.category, (map.get(e.category) ?? 0) + e.amount));
      const sorted = [...map.entries()].sort((a, b) => b[1] - a[1]);
      return sorted[0]
        ? `${sorted[0][0]} (${formatCurrency(sorted[0][1], currency)})`
        : 'None';
    })();

    return [
      {
        id: 'daily-checkin',
        title: 'Daily Evening Check-In Prompt',
        subtitle: 'Pre-filled with your live spending figures for today.',
        text: `Review my daily expenses for ${todayKey}:
- Daily target: ${formatCurrency(budgets.dailyLimit, currency)}
- Total spent today: ${formatCurrency(todayTotal, currency)} (${todayExpenses.length} entries)

Transactions:
${todayLines}

Summarize where today's budget went, note any discretionary spikes, and suggest one practical adjustment for tomorrow.`,
      },
      {
        id: 'weekly-audit',
        title: '7-Day Expense Audit Prompt',
        subtitle: 'Spot recurring leaks and weekday vs. weekend patterns.',
        text: `Analyze my past 7 days of daily expenses (${weekStartKey} to ${todayKey}):
- 7-day total: ${formatCurrency(weekTotal, currency)}
- Daily average: ${formatCurrency(weekTotal / 7, currency)} vs. ${formatCurrency(budgets.dailyLimit, currency)} daily target
- Highest category: ${weekTopCategory}
- Total transactions: ${weekExpenses.length}

Identify the top 2 habits driving variance and propose realistic category limits for next week.`,
      },
      {
        id: 'receipt-parser',
        title: 'Receipt-to-Ledger Prompt',
        subtitle: 'Convert messy bank statements or receipts into 1-line Daybook quick prompts.',
        text: `Convert the following raw receipt lines or bank statement items into clean single-line daily expense entries using this exact format:
<amount> <merchant or short description> <category> <payment method>

Allowed categories: ${EXPENSE_CATEGORIES.join(', ')}
Allowed payment methods: UPI, Card, Cash, Bank Transfer

Raw items:
[Paste receipt or statement lines here]`,
      },
      {
        id: 'app-spec-prompt',
        title: 'Daily Expenses App Specification Prompt',
        subtitle: 'Reusable master prompt for designing or extending a daily expense workflow.',
        text: `Build a daily expense tracker in Indian Rupees (₹) with:
1. A natural-language quick-log prompt bar (e.g. "₹180 lunch thali upi yesterday") that extracts amount, merchant, category, payment method, and date.
2. Fresh ₹0.00 reset on every app reopen with an explicit option to save and restore previous session data.
3. Daily budget pacing comparing today's spend against a configurable daily target and monthly cap.
4. A searchable, filterable ledger table with tabular numbers and CSV export.`,
      },
    ];
  }, [todayKey, weekStartKey, todayExpenses, weekExpenses, todayTotal, weekTotal, budgets.dailyLimit, currency]);

  const handleAddTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newPromptText.trim()) return;
    const item: QuickPromptTemplate = {
      id: `qp-${Date.now()}`,
      label: newLabel.trim(),
      promptText: newPromptText.trim(),
      category: newCategory,
    };
    onUpdateQuickPrompts([...quickPrompts, item]);
    setNewLabel('');
    setNewPromptText('');
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick-Log Prompt Shortcuts Manager */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            1-Tap Quick-Log Prompts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Save frequent daily expenses as instant prompt shortcuts. Run any shortcut to log it directly into today&apos;s ledger.
          </p>
        </div>

        <form onSubmit={handleAddTemplate} className="grid grid-cols-1 md:grid-cols-12 gap-2.5 mb-5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Shortcut label (e.g. Evening chai)"
            className="md:col-span-3 h-10 px-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
          />
          <input
            type="text"
            value={newPromptText}
            onChange={(e) => setNewPromptText(e.target.value)}
            placeholder="Prompt text (e.g. ₹30 masala chai upi)"
            className="md:col-span-5 h-10 px-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
            className="md:col-span-2 h-10 px-2.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-600 cursor-pointer"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!newLabel.trim() || !newPromptText.trim()}
            className="md:col-span-2 h-10 px-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
            Save Prompt
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
          {quickPrompts.map((qp) => (
            <div
              key={qp.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  {qp.label}
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {qp.promptText} · {qp.category}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onRunQuickPrompt(qp.promptText)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Log Now
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuickPrompts(quickPrompts.filter((item) => item.id !== qp.id))
                  }
                  aria-label={`Remove ${qp.label}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Copy-Ready Expense Prompts */}
      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Copy-Ready Daily Expense Prompts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Structured prompts populated with your live Daybook figures for daily reviews, weekly audits, and receipt parsing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {copyReadyPrompts.map((prompt) => {
            const isCopied = copiedId === prompt.id;
            return (
              <div
                key={prompt.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {prompt.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {prompt.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(prompt.id, prompt.text)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Prompt
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="mt-3 p-3.5 text-xs font-mono leading-relaxed text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg whitespace-pre-wrap overflow-x-auto">
                    {prompt.text}
                  </pre>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
