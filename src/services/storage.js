import { createMonthBudget, getCurrentMonthKey } from './budgetEngine.js';

const STORAGE_KEY = 'personal-budget-v1';

function readStore() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

function writeStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function loadBudgetStore() {
  const currentMonth = getCurrentMonthKey();
  const stored = readStore();

  if (stored?.months) {
    const months = Object.fromEntries(
      Object.entries(stored.months).map(([monthKey, monthBudget]) => [monthKey, sanitizeMonthBudget(monthBudget)]),
    );

    return {
      selectedMonth: stored.selectedMonth || currentMonth,
      months: {
        ...months,
        [currentMonth]: months[currentMonth] || createMonthBudget(currentMonth),
      },
    };
  }

  return {
    selectedMonth: currentMonth,
    months: {
      [currentMonth]: createMonthBudget(currentMonth),
    },
  };
}

export function saveBudgetStore(store) {
  writeStore(store);
}

function sanitizeMonthBudget(monthBudget) {
  const categories = (monthBudget.categories || []).map((category) => {
    if (category.id === 'savings' && category.type === 'percentage') {
      return {
        ...category,
        type: 'reserve',
      };
    }

    return category;
  });
  const envelopeIds = new Set(
    categories
      .filter((category) => category.type === 'percentage' || category.type === 'remainder')
      .map((category) => category.id),
  );

  return {
    ...monthBudget,
    categories,
    recurringExpenses: (monthBudget.recurringExpenses || []).filter((recurringExpense) => envelopeIds.has(recurringExpense.categoryId)),
  };
}
