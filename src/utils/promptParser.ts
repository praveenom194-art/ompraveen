import {
  CurrencyCode,
  Expense,
  ExpenseCategory,
  ParsedPromptResult,
  PaymentMethod,
} from '../types/expense';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Dining',
  'Coffee & Snacks',
  'Groceries',
  'Transport',
  'Utilities',
  'Shopping',
  'Health',
  'Entertainment',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Card',
  'Cash',
  'Bank Transfer',
];

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; locale: string; decimals: number; label: string }
> = {
  INR: { symbol: '₹', locale: 'en-IN', decimals: 2, label: 'INR (₹)' },
  USD: { symbol: '$', locale: 'en-US', decimals: 2, label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'en-IE', decimals: 2, label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', decimals: 2, label: 'GBP (£)' },
  JPY: { symbol: '¥', locale: 'ja-JP', decimals: 0, label: 'JPY (¥)' },
};

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getLocalDateKey(dt);
}

export function getCurrentTimeString(date: Date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_CONFIG[currency];
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(amount);
}

export function formatReadableDate(dateKey: string): string {
  const todayKey = getLocalDateKey(new Date());
  const yesterdayKey = shiftDateKey(todayKey, -1);
  if (dateKey === todayKey) return 'Today';
  if (dateKey === yesterdayKey) return 'Yesterday';

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortMonthDay(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

export function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const CATEGORY_KEYWORDS: Array<{ category: ExpenseCategory; keywords: string[] }> = [
  {
    category: 'Coffee & Snacks',
    keywords: [
      'coffee',
      'filter coffee',
      'chai',
      'tea',
      'latte',
      'espresso',
      'matcha',
      'cafe',
      'bakery',
      'samosa',
      'pastry',
      'snack',
      'snacks',
      'biscuit',
      'starbucks',
      'third wave',
      'blue tokai',
    ],
  },
  {
    category: 'Dining',
    keywords: [
      'lunch',
      'dinner',
      'breakfast',
      'brunch',
      'thali',
      'dosa',
      'idli',
      'biryani',
      'restaurant',
      'canteen',
      'tiffin',
      'pizza',
      'burger',
      'salad',
      'swiggy',
      'zomato',
      'takeout',
      'delivery',
      'meal',
    ],
  },
  {
    category: 'Groceries',
    keywords: [
      'grocery',
      'groceries',
      'kirana',
      'supermarket',
      'sabzi',
      'vegetables',
      'fruit',
      'fruits',
      'milk',
      'curd',
      'paneer',
      'eggs',
      'bread',
      'rice',
      'atta',
      'blinkit',
      'zepto',
      'instamart',
      'bigbasket',
      'dmart',
      'market',
    ],
  },
  {
    category: 'Transport',
    keywords: [
      'uber',
      'ola',
      'rapido',
      'auto',
      'rickshaw',
      'taxi',
      'cab',
      'metro',
      'train',
      'irctc',
      'bus',
      'transit',
      'petrol',
      'diesel',
      'fuel',
      'parking',
      'fastag',
      'toll',
    ],
  },
  {
    category: 'Utilities',
    keywords: [
      'electric',
      'electricity',
      'bescom',
      'water',
      'internet',
      'wifi',
      'broadband',
      'jio',
      'airtel',
      'recharge',
      'mobile',
      'bill',
      'gas cylinder',
      'lpg',
      'utility',
      'utilities',
      'rent',
      'maintenance',
    ],
  },
  {
    category: 'Health',
    keywords: [
      'pharmacy',
      'medical',
      'chemist',
      'apollo',
      '1mg',
      'pharmeasy',
      'doctor',
      'dentist',
      'clinic',
      'medicine',
      'vitamin',
      'gym',
      'yoga',
      'health',
    ],
  },
  {
    category: 'Entertainment',
    keywords: [
      'movie',
      'cinema',
      'pvr',
      'inox',
      'bookmyshow',
      'ticket',
      'concert',
      'spotify',
      'netflix',
      'prime',
      'hotstar',
      'game',
      'museum',
    ],
  },
  {
    category: 'Shopping',
    keywords: [
      'amazon',
      'flipkart',
      'myntra',
      'ajio',
      'nykaa',
      'book',
      'books',
      'clothes',
      'shirt',
      'shoes',
      'electronics',
      'cable',
      'charger',
      'gift',
      'home',
      'ikea',
    ],
  },
];

function inferCategory(text: string): ExpenseCategory {
  const lower = text.toLowerCase();
  for (const entry of CATEGORY_KEYWORDS) {
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) {
        return entry.category;
      }
    }
  }
  return 'Other';
}

function inferPaymentMethod(text: string): { method: PaymentMethod; cleaned: string } {
  let cleaned = text;
  const rules: Array<{ pattern: RegExp; method: PaymentMethod }> = [
    {
      pattern: /\b(upi|gpay|google pay|phonepe|paytm|bhim|cred|wallet|apple pay|tap)\b/i,
      method: 'UPI',
    },
    { pattern: /\b(cash|coins)\b/i, method: 'Cash' },
    { pattern: /\b(bank|neft|imps|rtgs|transfer|ach|wire|autopay)\b/i, method: 'Bank Transfer' },
    { pattern: /\b(card|credit|debit|visa|mastercard|rupay|amex)\b/i, method: 'Card' },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(cleaned)) {
      cleaned = cleaned.replace(rule.pattern, ' ').replace(/\s+/g, ' ').trim();
      return { method: rule.method, cleaned };
    }
  }
  return { method: 'UPI', cleaned };
}

function inferDate(text: string, fallbackDate: string): { date: string; cleaned: string } {
  let cleaned = text;
  const todayKey = getLocalDateKey(new Date());

  const isoMatch = cleaned.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    cleaned = cleaned.replace(isoMatch[0], ' ').replace(/\s+/g, ' ').trim();
    return { date: isoMatch[1], cleaned };
  }

  if (/\byesterday\b/i.test(cleaned)) {
    cleaned = cleaned.replace(/\byesterday\b/i, ' ').replace(/\s+/g, ' ').trim();
    return { date: shiftDateKey(todayKey, -1), cleaned };
  }

  if (/\btoday\b/i.test(cleaned)) {
    cleaned = cleaned.replace(/\btoday\b/i, ' ').replace(/\s+/g, ' ').trim();
    return { date: todayKey, cleaned };
  }

  return { date: fallbackDate, cleaned };
}

function toTitleCase(input: string): string {
  const minor = new Set(['at', 'for', 'to', 'on', 'in', 'of', 'the', 'and', 'with', 'from']);
  return input
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && minor.has(lower)) return lower;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

export function parseExpensePrompt(
  rawInput: string,
  defaultDate: string = getLocalDateKey(new Date())
): ParsedPromptResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      amount: null,
      title: '',
      category: 'Other',
      paymentMethod: 'UPI',
      date: defaultDate,
      isValid: false,
    };
  }

  const { date, cleaned: afterDate } = inferDate(trimmed, defaultDate);
  const { method: paymentMethod, cleaned: afterPayment } = inferPaymentMethod(afterDate);

  // Extract first monetary amount: e.g. "₹180", "Rs. 250", "180.50", "1,250"
  const amountRegex =
    /(?:(?:rs\.?|inr|[$€£₹¥])\s*)?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:\s*(?:rs\.?|inr|rupees?|usd|eur|gbp|jpy))?/i;
  const amountMatch = afterPayment.match(amountRegex);

  let amount: number | null = null;
  let remainingText = afterPayment;

  if (amountMatch && amountMatch[1]) {
    const parsedNum = Number(amountMatch[1].replace(/,/g, ''));
    if (!Number.isNaN(parsedNum) && parsedNum > 0 && parsedNum < 10_000_000) {
      amount = Math.round(parsedNum * 100) / 100;
      remainingText = afterPayment
        .replace(amountMatch[0], ' ')
        .replace(/^[-–—:,.\s]+|[-–—:,.\s]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }
  }

  remainingText = remainingText
    .replace(/^(spent|paid|bought|for)\s+/i, '')
    .replace(/\s+(for|on)$/i, '')
    .trim();

  const category = inferCategory(trimmed);
  const title = remainingText ? toTitleCase(remainingText) : category;

  return {
    amount,
    title,
    category,
    paymentMethod,
    date,
    isValid: amount !== null && amount > 0 && title.length > 0,
  };
}

export function exportExpensesToCsv(expenses: Expense[], filenamePrefix = 'daybook-expenses'): void {
  const header = ['Date', 'Time', 'Description', 'Category', 'Payment Method', 'Amount (INR)', 'Note'];
  const rows = expenses.map((e) => [
    e.date,
    e.time,
    `"${(e.title || '').replace(/"/g, '""')}"`,
    `"${e.category}"`,
    `"${e.paymentMethod}"`,
    e.amount.toFixed(2),
    `"${(e.note || '').replace(/"/g, '""')}"`,
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenamePrefix}-${getLocalDateKey()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
