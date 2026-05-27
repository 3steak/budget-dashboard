import { Plus, Save, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

const emptyForm = {
  amount: '',
  categoryId: '',
  date: today,
  note: '',
};

export default function ExpenseForm({ categories, expenseToEdit, onAddExpense, onUpdateExpense, onCancelEditExpense }) {
  const [form, setForm] = useState({
    ...emptyForm,
    categoryId: categories[0]?.id || '',
  });
  const isEditing = Boolean(expenseToEdit);

  useEffect(() => {
    if (expenseToEdit) {
      setForm({
        amount: String(expenseToEdit.amount || ''),
        categoryId: expenseToEdit.categoryId,
        date: expenseToEdit.date || today,
        note: expenseToEdit.note || '',
      });
    }
  }, [expenseToEdit]);

  useEffect(() => {
    if (!categories.some((category) => category.id === form.categoryId)) {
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

  function resetForm() {
    setForm({
      ...emptyForm,
      categoryId: categories[0]?.id || '',
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!form.amount || Number(form.amount) <= 0 || !form.categoryId) {
      return;
    }

    if (isEditing) {
      onUpdateExpense(expenseToEdit.id, form);
    } else {
      onAddExpense(form);
    }

    resetForm();
  }

  function handleCancel() {
    resetForm();
    onCancelEditExpense();
  }

  return (
    <section className="panel">
      <div className="panel-title">
        {isEditing ? <Save size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
        <h2>{isEditing ? 'Modifier une dépense' : 'Ajouter une dépense'}</h2>
      </div>
      <form className="expense-form" onSubmit={handleSubmit}>
        <label>
          Montant
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(event) => updateField('amount', event.target.value)}
            placeholder="24.90"
          />
        </label>

        <label>
          Catégorie
          <select value={form.categoryId} onChange={(event) => updateField('categoryId', event.target.value)}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date
          <input type="date" value={form.date} onChange={(event) => updateField('date', event.target.value)} />
        </label>

        <label>
          Note
          <input value={form.note} onChange={(event) => updateField('note', event.target.value)} placeholder="Optionnel" />
        </label>

        <div className="form-actions">
          <button type="submit">
            {isEditing ? <Save size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
            {isEditing ? 'Enregistrer' : 'Ajouter'}
          </button>
          {isEditing ? (
            <button type="button" className="secondary-button" onClick={handleCancel}>
              <X size={17} aria-hidden="true" />
              Annuler
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
