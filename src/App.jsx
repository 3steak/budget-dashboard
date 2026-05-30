import { useEffect, useMemo, useState } from 'react';
import ControlTabs from './components/ControlTabs.jsx';
import Dashboard from './components/Dashboard.jsx';
import MonthSwitcher from './components/MonthSwitcher.jsx';
import { Moon, Sun } from 'lucide-react';
import {
  addCategory,
  addExpense,
  calculateDashboard,
  cloneMonthBudget,
  createMonthBudget,
  deleteCategory,
  deleteExpense,
  updateCategory,
  updateExpense,
  updateSalary,
} from './services/budgetEngine.js';
import { exportBudgetStore, importBudgetStore, loadBudgetStore, saveBudgetStore } from './services/storage.js';

export default function App() {
  const [store, setStore] = useState(null);
  const [monthMessage, setMonthMessage] = useState('');
  const [selectedExpenseToEdit, setSelectedExpenseToEdit] = useState(null);
  const [activeTab, setActiveTab] = useState('salary');
  const [theme, setTheme] = useState(() => localStorage.getItem('budget-theme') || 'light');
  const [dataMessage, setDataMessage] = useState('');

  const currentBudget = store ? store.months[store.selectedMonth] || createMonthBudget(store.selectedMonth) : null;
  const dashboard = useMemo(() => (currentBudget ? calculateDashboard(currentBudget) : null), [currentBudget]);

  useEffect(() => {
    let isMounted = true;

    loadBudgetStore().then((loadedStore) => {
      if (isMounted) {
        setStore(loadedStore);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (store) {
      saveBudgetStore(store);
    }
  }, [store]);

  useEffect(() => {
    document.body.classList.remove('light', 'dark');
    document.body.classList.add(theme);
    localStorage.setItem('budget-theme', theme);
  }, [theme]);

  function updateCurrentMonth(nextBudget) {
    setStore((previousStore) => ({
      ...previousStore,
      months: {
        ...previousStore.months,
        [previousStore.selectedMonth]: nextBudget,
      },
    }));
  }

  if (!store || !currentBudget || !dashboard) {
    return (
      <main className="app-shell">
        <section className="panel">
          <p>Chargement du budget...</p>
        </section>
      </main>
    );
  }

  function handleAddExpense(expense) {
    updateCurrentMonth(addExpense(currentBudget, expense));
  }

  function handleUpdateExpense(expenseId, updates) {
    updateCurrentMonth(updateExpense(currentBudget, expenseId, updates));
    setSelectedExpenseToEdit(null);
    setActiveTab('expense');
  }

  function handleEditExpense(expense) {
    setSelectedExpenseToEdit(expense);
    setActiveTab('expense');
  }

  function handleDeleteExpense(expenseId) {
    if (!window.confirm('Supprimer cette dépense ?')) {
      return;
    }

    updateCurrentMonth(deleteExpense(currentBudget, expenseId));

    if (selectedExpenseToEdit?.id === expenseId) {
      setSelectedExpenseToEdit(null);
    }
  }

  function handleMonthChange(monthKey) {
    setMonthMessage('');

    if (!store.months[monthKey]) {
      return;
    }

    setStore({
      ...store,
      selectedMonth: monthKey,
    });
  }

  function createMonth(monthKey, mode) {
    if (!monthKey) {
      return;
    }

    if (store.months[monthKey]) {
      setMonthMessage(`Mois ${monthKey} déjà existant.`);
      setStore({
        ...store,
        selectedMonth: monthKey,
      });

      return;
    }

    const sourceBudget = store.months[store.selectedMonth] || createMonthBudget(store.selectedMonth);
    const nextBudget = mode === 'clone' ? cloneMonthBudget(sourceBudget, monthKey) : createMonthBudget(monthKey);

    setMonthMessage(mode === 'clone' ? `Mois ${monthKey} créé depuis le mois actuel.` : `Mois ${monthKey} créé vide.`);
    setStore({
      selectedMonth: monthKey,
      months: {
        ...store.months,
        [monthKey]: nextBudget,
      },
    });
  }

  async function handleExportBudget() {
    setDataMessage('');
    const result = await exportBudgetStore();

    if (result.ok) {
      setDataMessage('Export terminé.');
    } else if (!result.cancelled) {
      setDataMessage(result.error || 'Impossible d’exporter les données.');
    }
  }

  async function handleImportBudget() {
    setDataMessage('');
    const result = await importBudgetStore();

    if (result.ok) {
      setStore(await loadBudgetStore());
      setDataMessage('Import terminé.');
    } else if (!result.cancelled) {
      setDataMessage(result.error || 'Impossible d’importer les données.');
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Budget personnel</p>
          <h1>Tableau de bord mensuel</h1>
        </div>
        <button
          type="button"
          className="theme-toggle"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          aria-label={theme === 'light' ? 'Activer le mode sombre' : 'Activer le mode clair'}
        >
            {theme === 'light' ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
        </button>
        <div className="header-tools">
          <MonthSwitcher
            selectedMonth={store.selectedMonth}
            availableMonths={Object.keys(store.months)}
            creationMessage={monthMessage}
            onMonthChange={handleMonthChange}
            onCreateEmptyMonth={(monthKey) => createMonth(monthKey, 'empty')}
            onCreateFromCurrentMonth={(monthKey) => createMonth(monthKey, 'clone')}
          />
        </div>
      </header>

      <section className="summary-grid" aria-label="Résumé du mois">
        <div className="metric">
          <span>Salaire net</span>
          <strong>{formatCurrency(dashboard.totals.salary)}</strong>
        </div>
        <div className="metric">
          <span>Charges fixes</span>
          <strong>{formatCurrency(dashboard.totals.fixedCharges)}</strong>
        </div>
        <div className="metric">
          <span>Épargne réservée</span>
          <strong>{formatCurrency(dashboard.totals.reserved)}</strong>
        </div>
        <div className="metric">
          <span>Dépensé ce mois</span>
          <strong>{formatCurrency(dashboard.totals.spent)}</strong>
        </div>
        <div className="metric">
          <span>Restant à utiliser</span>
          <strong>{formatCurrency(dashboard.totals.remaining)}</strong>
          <small>Disponible après charges - épargne - dépenses du mois</small>
        </div>
      </section>

      <section className="workspace">
        <aside className="control-panel">
          <ControlTabs
            salary={currentBudget.salary}
            categories={dashboard.envelopes}
            rawCategories={currentBudget.categories || []}
            expenseToEdit={selectedExpenseToEdit}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onSalaryChange={(salary) => updateCurrentMonth(updateSalary(currentBudget, salary))}
            onAddExpense={handleAddExpense}
            onUpdateExpense={handleUpdateExpense}
            onCancelEditExpense={() => setSelectedExpenseToEdit(null)}
            onAddCategory={(categoryData) => updateCurrentMonth(addCategory(currentBudget, categoryData))}
            onUpdateCategory={(categoryId, updates) => updateCurrentMonth(updateCategory(currentBudget, categoryId, updates))}
            onDeleteCategory={(categoryId) => updateCurrentMonth(deleteCategory(currentBudget, categoryId))}
            dataMessage={dataMessage}
            onExportBudget={handleExportBudget}
            onImportBudget={handleImportBudget}
          />
        </aside>
        <Dashboard
          fixedCharges={dashboard.fixedCharges}
          reserves={dashboard.reserves}
          envelopes={dashboard.envelopes}
          totals={dashboard.totals}
          expenses={currentBudget.expenses || []}
          onEditExpense={handleEditExpense}
          onDeleteExpense={handleDeleteExpense}
        />
      </section>
    </main>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}
