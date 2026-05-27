import { DEFAULT_CATEGORIES, DEFAULT_RECURRING_EXPENSES } from '../data/defaultBudget.js';

export function getCurrentMonthKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
}

export function createMonthBudget(monthKey = getCurrentMonthKey()) {
  return {
    month: monthKey,
    salary: 0,
    categories: cloneBudgetItems(DEFAULT_CATEGORIES),
    expenses: [],
    recurringExpenses: cloneBudgetItems(DEFAULT_RECURRING_EXPENSES),
  };
}

export function cloneMonthBudget(sourceMonthBudget, targetMonthKey) {
  return {
    month: targetMonthKey,
    salary: Number(sourceMonthBudget.salary) || 0,
    categories: cloneBudgetItems(sourceMonthBudget.categories || DEFAULT_CATEGORIES),
    expenses: [],
    recurringExpenses: cloneBudgetItems(sourceMonthBudget.recurringExpenses || DEFAULT_RECURRING_EXPENSES),
  };
}

function cloneBudgetItems(items) {
  return JSON.parse(JSON.stringify(items));
}

export function calculateCategoryBudgets(monthBudget) {
  const salary = Number(monthBudget.salary) || 0;
  const categories = monthBudget.categories || DEFAULT_CATEGORIES;
  const fixedChargeTotal = categories
    .filter((category) => category.type === 'fixed')
    .reduce((total, category) => total + Number(category.amount || 0), 0);
  const reserveTotal = categories
    .filter((category) => category.type === 'reserve')
    .reduce((total, category) => total + salary * Number(category.percentage || 0), 0);
  const percentageEnvelopeTotal = categories
    .filter((category) => category.type === 'percentage')
    .reduce((total, category) => total + salary * Number(category.percentage || 0), 0);

  const availableAfterCharges = Math.max(salary - fixedChargeTotal, 0);
  const remainder = Math.max(availableAfterCharges - reserveTotal - percentageEnvelopeTotal, 0);

  return categories.map((category) => {
    if (category.type === 'fixed') {
      return {
        ...category,
        allocated: category.amount,
      };
    }

    if (category.type === 'percentage' || category.type === 'reserve') {
      return {
        ...category,
        allocated: salary * Number(category.percentage || 0),
      };
    }

    return {
      ...category,
      allocated: remainder,
    };
  });
}

export function calculateDashboard(monthBudget) {
  const categoryBudgets = calculateCategoryBudgets(monthBudget);
  const expenses = monthBudget.expenses || [];

  const fixedCharges = categoryBudgets
    .filter((category) => category.type === 'fixed')
    .map((category) => ({
      ...category,
      amount: Number(category.allocated) || 0,
    }));

  const reserves = categoryBudgets
    .filter((category) => category.type === 'reserve')
    .map((category) => ({
      ...category,
      amount: Number(category.allocated) || 0,
    }));

  const envelopes = categoryBudgets.filter(isEnvelopeCategory).map((category) => {
    const spent = expenses
      .filter((expense) => expense.categoryId === category.id)
      .reduce((total, expense) => total + Number(expense.amount), 0);
    const remaining = category.allocated - spent;
    const progress = category.allocated > 0 ? Math.min((spent / category.allocated) * 100, 100) : 0;

    return {
      ...category,
      spent,
      remaining,
      progress,
    };
  });

  const fixedChargesTotal = fixedCharges.reduce((total, charge) => total + charge.amount, 0);
  const availableAfterCharges = Math.max((Number(monthBudget.salary) || 0) - fixedChargesTotal, 0);
  const reservedTotal = reserves.reduce((total, reserve) => total + reserve.amount, 0);
  const percentageReserved = envelopes
    .filter((envelope) => envelope.type === 'percentage')
    .reduce((total, envelope) => total + envelope.allocated, 0);
  const remainderReserved = envelopes
    .filter((envelope) => envelope.type === 'remainder')
    .reduce((total, envelope) => total + envelope.allocated, 0);
  const variableBudget = envelopes.reduce((total, envelope) => total + envelope.allocated, 0);
  const totalSpent = envelopes.reduce((total, envelope) => total + envelope.spent, 0);

  return {
    fixedCharges,
    reserves,
    envelopes,
    categories: envelopes,
    totals: {
      salary: Number(monthBudget.salary) || 0,
      fixedCharges: fixedChargesTotal,
      availableAfterCharges,
      reserved: reservedTotal,
      percentageReserved,
      remainderReserved,
      percentagesExceedAvailable: reservedTotal + percentageReserved > availableAfterCharges,
      variableBudget,
      allocated: variableBudget,
      spent: totalSpent,
      remaining: variableBudget - totalSpent,
    },
  };
}

export function updateSalary(monthBudget, salary) {
  return {
    ...monthBudget,
    salary: Math.max(Number(salary) || 0, 0),
  };
}

export function addExpense(monthBudget, expenseData) {
  ensureEnvelopeCategory(monthBudget, expenseData.categoryId);

  const expense = {
    id: crypto.randomUUID(),
    amount: Math.max(Number(expenseData.amount) || 0, 0),
    categoryId: expenseData.categoryId,
    date: expenseData.date,
    note: expenseData.note?.trim() || '',
  };

  return {
    ...monthBudget,
    expenses: [expense, ...(monthBudget.expenses || [])],
  };
}

export function updateExpense(monthBudget, expenseId, updates) {
  const expenses = monthBudget.expenses || [];
  const currentExpense = expenses.find((expense) => expense.id === expenseId);

  if (!currentExpense) {
    throw new Error('Dépense introuvable.');
  }

  const nextCategoryId = updates.categoryId || currentExpense.categoryId;
  ensureEnvelopeCategory(monthBudget, nextCategoryId);

  const updatedExpense = {
    ...currentExpense,
    amount: Math.max(Number(updates.amount ?? currentExpense.amount) || 0, 0),
    categoryId: nextCategoryId,
    date: updates.date || currentExpense.date,
    note: updates.note?.trim() ?? currentExpense.note ?? '',
  };

  return {
    ...monthBudget,
    expenses: expenses.map((expense) => (expense.id === expenseId ? updatedExpense : expense)),
  };
}

export function deleteExpense(monthBudget, expenseId) {
  return {
    ...monthBudget,
    expenses: (monthBudget.expenses || []).filter((expense) => expense.id !== expenseId),
  };
}

export function resetMonthExpenses(monthBudget) {
  return {
    ...monthBudget,
    expenses: [],
  };
}

export function addCategory(monthBudget, categoryData) {
  const categories = monthBudget.categories || [];
  const nextCategory = normalizeCategory({
    ...categoryData,
    id: crypto.randomUUID(),
  });

  validateRemainderRule(categories, nextCategory);

  return {
    ...monthBudget,
    categories: [...categories, nextCategory],
  };
}

export function updateCategory(monthBudget, categoryId, updates) {
  const categories = monthBudget.categories || [];
  const currentCategory = categories.find((category) => category.id === categoryId);

  if (!currentCategory) {
    throw new Error('Catégorie introuvable.');
  }

  const updatedCategory = normalizeCategory({
    ...currentCategory,
    ...updates,
    id: categoryId,
  });
  const otherCategories = categories.filter((category) => category.id !== categoryId);

  if (currentCategory.type === 'remainder' && updatedCategory.type !== 'remainder') {
    const hasOtherRemainder = otherCategories.some((category) => category.type === 'remainder');

    if (!hasOtherRemainder) {
      throw new Error('Impossible de modifier la dernière catégorie de type remainder vers un autre type.');
    }
  }

  validateRemainderRule(otherCategories, updatedCategory);

  return {
    ...monthBudget,
    categories: categories.map((category) => (category.id === categoryId ? updatedCategory : category)),
  };
}

export function deleteCategory(monthBudget, categoryId) {
  const categories = monthBudget.categories || [];
  const categoryToDelete = categories.find((category) => category.id === categoryId);

  if (!categoryToDelete) {
    throw new Error('Catégorie introuvable.');
  }

  if (categoryToDelete.id === 'savings' || categoryToDelete.id === 'food') {
    throw new Error('Cette catégorie est nécessaire au fonctionnement du budget');
  }

  const isUsedByExpense = (monthBudget.expenses || []).some((expense) => expense.categoryId === categoryId);
  const isUsedByRecurringExpense = (monthBudget.recurringExpenses || []).some(
    (recurringExpense) => recurringExpense.categoryId === categoryId,
  );

  if (isUsedByExpense) {
    throw new Error('Impossible de supprimer une catégorie déjà utilisée par une dépense.');
  }

  if (isUsedByRecurringExpense) {
    throw new Error('Impossible de supprimer une catégorie utilisée par une dépense récurrente.');
  }

  const remainderCount = categories.filter((category) => category.type === 'remainder').length;

  if (categoryToDelete.type === 'remainder' && remainderCount <= 1) {
    throw new Error('Impossible de supprimer la dernière catégorie de type remainder.');
  }

  return {
    ...monthBudget,
    categories: categories.filter((category) => category.id !== categoryId),
  };
}

function normalizeCategory(categoryData) {
  const type = categoryData.type || 'fixed';
  const category = {
    id: categoryData.id,
    name: categoryData.name?.trim() || 'Nouvelle catégorie',
    type,
  };

  if (type === 'fixed') {
    return {
      ...category,
      amount: Math.max(Number(categoryData.amount) || 0, 0),
    };
  }

  if (type === 'percentage' || type === 'reserve') {
    return {
      ...category,
      percentage: Math.max(Number(categoryData.percentage) || 0, 0),
    };
  }

  return category;
}

function validateRemainderRule(existingCategories, categoryToSave) {
  const hasRemainder = existingCategories.some((category) => category.type === 'remainder');

  if (categoryToSave.type === 'remainder' && hasRemainder) {
    throw new Error('Une seule catégorie peut être de type remainder.');
  }
}

export function applyRecurringExpenses(monthBudget) {
  const expenses = monthBudget.expenses || [];
  const recurringExpenses = monthBudget.recurringExpenses || [];
  const alreadyAppliedIds = new Set(
    expenses
      .map((expense) => expense.recurringExpenseId)
      .filter(Boolean),
  );

  const expensesToApply = recurringExpenses
    .filter((recurringExpense) => {
      const category = (monthBudget.categories || DEFAULT_CATEGORIES).find((item) => item.id === recurringExpense.categoryId);

      return recurringExpense.active && !alreadyAppliedIds.has(recurringExpense.id) && isEnvelopeCategory(category);
    })
    .map((recurringExpense) => ({
      id: crypto.randomUUID(),
      amount: Math.max(Number(recurringExpense.amount) || 0, 0),
      categoryId: recurringExpense.categoryId,
      date: getTodayKey(),
      note: 'Dépense récurrente',
      recurringExpenseId: recurringExpense.id,
    }));

  if (expensesToApply.length === 0) {
    return monthBudget;
  }

  return {
    ...monthBudget,
    expenses: [...expensesToApply, ...expenses],
  };
}

export function addRecurringExpense(monthBudget, recurringExpenseData) {
  ensureEnvelopeCategory(monthBudget, recurringExpenseData.categoryId);

  const recurringExpenses = monthBudget.recurringExpenses || [];
  const recurringExpense = normalizeRecurringExpense({
    ...recurringExpenseData,
    id: crypto.randomUUID(),
  });

  return {
    ...monthBudget,
    recurringExpenses: [...recurringExpenses, recurringExpense],
  };
}

export function updateRecurringExpense(monthBudget, recurringExpenseId, updates) {
  const recurringExpenses = monthBudget.recurringExpenses || [];
  const currentRecurringExpense = recurringExpenses.find((recurringExpense) => recurringExpense.id === recurringExpenseId);

  if (!currentRecurringExpense) {
    throw new Error('Dépense récurrente introuvable.');
  }

  ensureEnvelopeCategory(monthBudget, updates.categoryId || currentRecurringExpense.categoryId);

  const updatedRecurringExpense = normalizeRecurringExpense({
    ...currentRecurringExpense,
    ...updates,
    id: recurringExpenseId,
  });

  return {
    ...monthBudget,
    recurringExpenses: recurringExpenses.map((recurringExpense) =>
      recurringExpense.id === recurringExpenseId ? updatedRecurringExpense : recurringExpense,
    ),
  };
}

export function deleteRecurringExpense(monthBudget, recurringExpenseId) {
  const isAppliedThisMonth = (monthBudget.expenses || []).some((expense) => expense.recurringExpenseId === recurringExpenseId);

  if (isAppliedThisMonth) {
    throw new Error('Impossible de supprimer une dépense récurrente déjà appliquée ce mois-ci.');
  }

  return {
    ...monthBudget,
    recurringExpenses: (monthBudget.recurringExpenses || []).filter((recurringExpense) => recurringExpense.id !== recurringExpenseId),
  };
}

export function toggleRecurringExpense(monthBudget, recurringExpenseId) {
  const recurringExpense = (monthBudget.recurringExpenses || []).find((item) => item.id === recurringExpenseId);

  if (!recurringExpense) {
    throw new Error('Dépense récurrente introuvable.');
  }

  return updateRecurringExpense(monthBudget, recurringExpenseId, {
    active: !recurringExpense.active,
  });
}

function normalizeRecurringExpense(recurringExpenseData) {
  if (!recurringExpenseData.categoryId) {
    throw new Error('La catégorie est obligatoire.');
  }

  return {
    id: recurringExpenseData.id,
    name: recurringExpenseData.name?.trim() || 'Dépense récurrente',
    amount: Math.max(Number(recurringExpenseData.amount) || 0, 0),
    categoryId: recurringExpenseData.categoryId,
    active: recurringExpenseData.active ?? true,
  };
}

function isEnvelopeCategory(category) {
  return category?.type === 'percentage' || category?.type === 'remainder';
}

function ensureEnvelopeCategory(monthBudget, categoryId) {
  const category = (monthBudget.categories || DEFAULT_CATEGORIES).find((item) => item.id === categoryId);

  if (!isEnvelopeCategory(category)) {
    throw new Error('Les dépenses doivent cibler une enveloppe variable.');
  }
}

function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
