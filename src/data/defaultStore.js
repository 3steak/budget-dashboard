import { createMonthBudget, getCurrentMonthKey } from '../services/budgetEngine.js';

export function createDefaultStore() {
  const currentMonth = getCurrentMonthKey();

  return {
    selectedMonth: currentMonth,
    months: {
      [currentMonth]: createMonthBudget(currentMonth),
    },
  };
}
