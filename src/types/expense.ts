export type ExpenseCategory =
  | 'Dining'
  | 'Coffee & Snacks'
  | 'Groceries'
  | 'Transport'
  | 'Utilities'
  | 'Shopping'
  | 'Health'
  | 'Entertainment'
  | 'Other';

export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Bank Transfer';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export type NavTab = 'ledger' | 'saved' | 'trends' | 'budgets' | 'prompts';

export type DateRangeFilter = 'selected' | '7d' | '30d' | 'all';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD local date
  time: string; // HH:mm 24h
  paymentMethod: PaymentMethod;
  note?: string;
  createdAt: number;
}

export interface BudgetSettings {
  dailyLimit: number;
  monthlyLimit: number;
  categoryLimits: Record<ExpenseCategory, number>;
}

export interface QuickPromptTemplate {
  id: string;
  label: string;
  promptText: string;
  category: ExpenseCategory;
}

export interface ParsedPromptResult {
  amount: number | null;
  title: string;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  date: string;
  isValid: boolean;
}

export interface SavedSessionRecord {
  id: string;
  label: string;
  savedAt: number;
  totalAmount: number;
  entryCount: number;
  expenses: Expense[];
}
