import CategoryManager from './CategoryManager.jsx';
import ExpenseForm from './ExpenseForm.jsx';
import SalaryInput from './SalaryInput.jsx';

const tabs = [
  { id: 'salary', label: 'Salaire' },
  { id: 'expense', label: 'Dépense' },
  { id: 'categories', label: 'Répartition' },
];

export default function ControlTabs({
  salary,
  categories,
  rawCategories,
  expenseToEdit,
  activeTab,
  onTabChange,
  onSalaryChange,
  onAddExpense,
  onUpdateExpense,
  onCancelEditExpense,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  dataMessage,
  onExportBudget,
  onImportBudget,
}) {
  return (
    <section className="control-tabs">
      <div className="tab-list" role="tablist" aria-label="Contrôles du budget">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
            role="tab"
            aria-selected={activeTab === tab.id}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="tab-panel" role="tabpanel">
        {activeTab === 'salary' ? <SalaryInput salary={salary} onSalaryChange={onSalaryChange} /> : null}
        {activeTab === 'expense' ? (
          <ExpenseForm
            categories={categories}
            expenseToEdit={expenseToEdit}
            onAddExpense={onAddExpense}
            onUpdateExpense={onUpdateExpense}
            onCancelEditExpense={onCancelEditExpense}
          />
        ) : null}
        {activeTab === 'categories' ? (
          <CategoryManager
            categories={rawCategories}
            onAddCategory={onAddCategory}
            onUpdateCategory={onUpdateCategory}
            onDeleteCategory={onDeleteCategory}
            dataMessage={dataMessage}
            onExportBudget={onExportBudget}
            onImportBudget={onImportBudget}
          />
        ) : null}
      </div>
    </section>
  );
}
