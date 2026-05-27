import { Pencil, Plus, Repeat2, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const emptyForm = {
  name: '',
  amount: '',
  categoryId: '',
  active: true,
};

export default function RecurringExpensesPanel({
  recurringExpenses,
  categories,
  expenses,
  onApplyRecurringExpenses,
  onAddRecurringExpense,
  onUpdateRecurringExpense,
  onDeleteRecurringExpense,
  onToggleRecurringExpense,
}) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const appliedRecurringExpenseIds = new Set(
    expenses
      .map((expense) => expense.recurringExpenseId)
      .filter(Boolean),
  );

  const isEditing = Boolean(editingId);
  const selectedCategoryId = form.categoryId || categories[0]?.id || '';

  useEffect(() => {
    if (form.categoryId && !categories.some((category) => category.id === form.categoryId)) {
      setForm((currentForm) => ({
        ...currentForm,
        categoryId: categories[0]?.id || '',
      }));
    }
  }, [categories, form.categoryId]);

  function updateField(name, value) {
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  function startEdit(recurringExpense) {
    setError('');
    setEditingId(recurringExpense.id);
    setForm({
      name: recurringExpense.name,
      amount: String(recurringExpense.amount || 0),
      categoryId: recurringExpense.categoryId,
      active: recurringExpense.active,
    });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      const recurringExpenseData = {
        name: form.name,
        amount: Number(form.amount),
        categoryId: selectedCategoryId,
        active: form.active,
      };

      if (isEditing) {
        onUpdateRecurringExpense(editingId, recurringExpenseData);
      } else {
        onAddRecurringExpense(recurringExpenseData);
      }

      resetForm();
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  function handleAction(action) {
    setError('');

    try {
      action();
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  return (
    <section className="panel recurring-panel">
      <div className="panel-title">
        <Repeat2 size={18} aria-hidden="true" />
        <h2>Dépenses récurrentes</h2>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      <div className="recurring-list">
        {recurringExpenses.map((recurringExpense) => {
          const category = categories.find((item) => item.id === recurringExpense.categoryId);
          const isApplied = appliedRecurringExpenseIds.has(recurringExpense.id);

          return (
            <article className="recurring-item" key={recurringExpense.id}>
              <div>
                <strong>{recurringExpense.name}</strong>
                <span>{category?.name || 'Catégorie inconnue'} · {formatCurrency(recurringExpense.amount)}</span>
              </div>
              <div className="item-actions">
                <button
                  type="button"
                  className="icon-button"
                  onClick={() => handleAction(() => onToggleRecurringExpense(recurringExpense.id))}
                  aria-label={`${recurringExpense.active ? 'Désactiver' : 'Activer'} ${recurringExpense.name}`}
                >
                  <Repeat2 size={16} aria-hidden="true" />
                </button>
                <button type="button" className="icon-button" onClick={() => startEdit(recurringExpense)} aria-label={`Modifier ${recurringExpense.name}`}>
                  <Pencil size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button danger-button"
                  onClick={() => handleAction(() => onDeleteRecurringExpense(recurringExpense.id))}
                  aria-label={`Supprimer ${recurringExpense.name}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="recurring-badges">
                <span className={`status-pill ${recurringExpense.active ? 'active' : 'inactive'}`}>
                  {recurringExpense.active ? 'Actif' : 'Inactif'}
                </span>
                {isApplied ? <span className="applied-label">Appliquée</span> : null}
              </div>
            </article>
          );
        })}
      </div>

      <form className="recurring-form" onSubmit={handleSubmit}>
        <label>
          Nom
          <input value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Assurance habitation" />
        </label>

        <label>
          Montant
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(event) => updateField('amount', event.target.value)}
            placeholder="25"
          />
        </label>

        <label>
          Catégorie
          <select value={selectedCategoryId} onChange={(event) => updateField('categoryId', event.target.value)}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label className="checkbox-field">
          <input type="checkbox" checked={form.active} onChange={(event) => updateField('active', event.target.checked)} />
          Active
        </label>

        <div className="form-actions">
          <button type="submit">
            {isEditing ? <Pencil size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
            {isEditing ? 'Modifier' : 'Ajouter'}
          </button>
          {isEditing ? (
            <button type="button" className="secondary-button" onClick={resetForm}>
              <X size={17} aria-hidden="true" />
              Annuler
            </button>
          ) : null}
        </div>
      </form>

      <button type="button" onClick={() => handleAction(onApplyRecurringExpenses)}>
        <Repeat2 size={17} aria-hidden="true" />
        Appliquer les dépenses récurrentes du mois
      </button>
    </section>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}
