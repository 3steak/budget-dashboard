import { createDefaultStore } from '../data/defaultStore.js';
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

function normalizeStore(stored) {
  const currentMonth = getCurrentMonthKey();

  if (!stored?.months) {
    return createDefaultStore();
  }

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
}

export async function loadBudgetStore() {
  if (window.budgetApi?.loadBudgetStore) {
    const stored = await window.budgetApi.loadBudgetStore();
    return normalizeStore(stored);
  }

  return normalizeStore(readStore());
}

export async function saveBudgetStore(store) {
  if (window.budgetApi?.saveBudgetStore) {
    await window.budgetApi.saveBudgetStore(store);
    return;
  }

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
