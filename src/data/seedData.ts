import { BudgetSettings, QuickPromptTemplate } from '../types/expense';

export const DEFAULT_BUDGET_SETTINGS: BudgetSettings = {
  dailyLimit: 0,
  monthlyLimit: 40000,
  categoryLimits: {
    Dining: 10000,
    'Coffee & Snacks': 3000,
    Groceries: 12000,
    Transport: 4500,
    Utilities: 5000,
    Shopping: 4000,
    Health: 2500,
    Entertainment: 2000,
    Other: 2000,
  },
};

export const DEFAULT_QUICK_PROMPTS: QuickPromptTemplate[] = [
  {
    id: 'qp-1',
    label: 'Filter coffee',
    promptText: '₹45 filter coffee upi',
    category: 'Coffee & Snacks',
  },
  {
    id: 'qp-2',
    label: 'Lunch thali',
    promptText: '₹180 lunch thali upi',
    category: 'Dining',
  },
  {
    id: 'qp-3',
    label: 'Auto / Metro',
    promptText: '₹60 metro ride upi',
    category: 'Transport',
  },
  {
    id: 'qp-4',
    label: 'Kirana groceries',
    promptText: '₹450 kirana groceries upi',
    category: 'Groceries',
  },
];
