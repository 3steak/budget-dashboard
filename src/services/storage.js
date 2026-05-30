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

export async function exportBudgetStore() {
  if (window.budgetApi?.exportBudgetStore) {
    return window.budgetApi.exportBudgetStore();
  }

  const store = normalizeStore(readStore());
  const file = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'budget-dashboard-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);

  return { ok: true };
}

export async function importBudgetStore() {
  if (window.budgetApi?.importBudgetStore) {
    return window.budgetApi.importBudgetStore();
  }

  return selectBudgetStoreFile();
}

function sanitizeMonthBudget(monthBudget) {
  const categories = (monthBudget.categories || []).map((category) => {
    const sanitizedCategory = {
      ...category,
      name: fixMojibakeText(category.name),
    };

    if (category.id === 'savings' && category.type === 'percentage') {
      return {
        ...sanitizedCategory,
        type: 'reserve',
      };
    }

    return sanitizedCategory;
  });
  const envelopeIds = new Set(
    categories
      .filter((category) => category.type === 'percentage' || category.type === 'remainder')
      .map((category) => category.id),
  );

  return {
    ...monthBudget,
    categories,
    expenses: (monthBudget.expenses || []).map((expense) => ({
      ...expense,
      note: fixMojibakeText(expense.note),
    })),
    recurringExpenses: (monthBudget.recurringExpenses || [])
      .filter((recurringExpense) => envelopeIds.has(recurringExpense.categoryId))
      .map((recurringExpense) => ({
        ...recurringExpense,
        name: fixMojibakeText(recurringExpense.name),
      })),
  };
}

function selectBudgetStoreFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    let isSettled = false;

    function finish(result) {
      if (!isSettled) {
        isSettled = true;
        window.removeEventListener('focus', handleWindowFocus);
        resolve(result);
      }
    }

    function handleWindowFocus() {
      setTimeout(() => {
        if (!input.files?.length) {
          finish({ ok: false, cancelled: true });
        }
      }, 0);
    }

    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const file = input.files?.[0];

      if (!file) {
        finish({ ok: false, cancelled: true });
        return;
      }

      try {
        const store = JSON.parse(await file.text());

        if (!isValidBudgetStore(store)) {
          finish({ ok: false, error: 'Fichier de sauvegarde invalide.' });
          return;
        }

        writeStore(normalizeStore(store));
        finish({ ok: true });
      } catch {
        finish({ ok: false, error: 'Fichier de sauvegarde invalide.' });
      }
    });
    window.addEventListener('focus', handleWindowFocus);
    input.click();
  });
}

function isValidBudgetStore(store) {
  return Boolean(
    store
      && typeof store === 'object'
      && !Array.isArray(store)
      && typeof store.selectedMonth === 'string'
      && store.months
      && typeof store.months === 'object'
      && !Array.isArray(store.months),
  );
}

export function fixMojibakeText(value) {
  if (typeof value !== 'string') {
    return value;
  }

  return value
    .replaceAll('Ã©', 'é')
    .replaceAll('Ã¨', 'è')
    .replaceAll('Ãª', 'ê')
    .replaceAll('Ã ', 'à')
    .replaceAll('Ã‰', 'É')
    .replaceAll('Ã§', 'ç')
    .replaceAll('Ã´', 'ô')
    .replaceAll('Ã»', 'û');
}
