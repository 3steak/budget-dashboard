import { Download, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { useState } from 'react';

const emptyForm = {
  name: '',
  type: 'fixed',
  amount: '',
  percentage: '',
};

const categoryTypeLabels = {
  fixed: 'Charge fixe',
  reserve: 'Réserve automatique',
  percentage: 'Enveloppe dépensable',
  remainder: 'Reste disponible',
};

const categoryTypeHelp = {
  fixed: 'Déduite automatiquement du salaire.',
  reserve: 'Mise de côté automatiquement, non disponible pour les dépenses.',
  percentage: 'Budget utilisable calculé en pourcentage du salaire.',
  remainder: 'Reçoit ce qu’il reste après charges, réserves et enveloppes en pourcentage.',
};

const categoryGroups = [
  {
    id: 'fixed',
    title: 'Charges fixes',
    description: 'Montants déduits automatiquement du salaire.',
    types: ['fixed'],
  },
  {
    id: 'reserve',
    title: 'Réserves automatiques',
    description: 'Montants mis de côté automatiquement. Ils ne sont pas proposés comme dépenses.',
    types: ['reserve'],
  },
  {
    id: 'spendable',
    title: 'Enveloppes dépensables',
    description: 'Budgets sur lesquels tu peux ajouter des dépenses pendant le mois.',
    types: ['percentage', 'remainder'],
  },
];

export default function CategoryManager({
  categories,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  dataMessage,
  onExportBudget,
  onImportBudget,
}) {
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const isEditing = Boolean(editingId);
  const editingCategory = categories.find((category) => category.id === editingId);

  function updateField(name, value) {
    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));
  }

  function startEdit(category) {
    setError('');
    setEditingId(category.id);
    setForm({
      name: category.name,
      type: category.type,
      amount: category.type === 'fixed' ? String(category.amount || 0) : '',
      percentage: category.type === 'percentage' || category.type === 'reserve' ? String((category.percentage || 0) * 100) : '',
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
      const categoryData = buildCategoryData(form);

      if (isEditing) {
        onUpdateCategory(editingId, categoryData);
      } else {
        onAddCategory(categoryData);
      }

      resetForm();
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  function handleDelete(categoryId) {
    setError('');

    try {
      onDeleteCategory(categoryId);

      if (editingId === categoryId) {
        resetForm();
      }
    } catch (nextError) {
      setError(nextError.message);
    }
  }

  return (
    <section className="panel category-manager">
      <div className="panel-title">
        <Pencil size={18} aria-hidden="true" />
        <h2>Répartition</h2>
      </div>

      {error ? <p className="form-error">{error}</p> : null}
      {isEditing ? <p className="edit-state">Modification de : {editingCategory?.name || form.name}</p> : null}

      <div className="managed-category-list">
        {categoryGroups.map((group) => {
          const groupCategories = categories.filter((category) => group.types.includes(category.type));

          return (
            <section className="category-settings-group" key={group.id}>
              <div className="settings-group-heading">
                <h3>{group.title}</h3>
                <p>{group.description}</p>
              </div>

              {groupCategories.map((category) => {
                return (
                  <article className="managed-category-item" key={category.id}>
                    <div>
                      <strong>{category.name}</strong>
                      <span>{getCategoryDetail(category)}</span>
                    </div>
                    <div className="item-actions">
                      <button type="button" className="icon-button" onClick={() => startEdit(category)} aria-label={`Modifier ${category.name}`}>
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button danger-button"
                        onClick={() => handleDelete(category.id)}
                        aria-label={`Supprimer ${category.name}`}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          );
        })}
      </div>

      <form className="category-form" onSubmit={handleSubmit}>
        <label>
          Nom
          <input value={form.name} onChange={(event) => updateField('name', event.target.value)} placeholder="Transport" />
        </label>

        <label>
          Rôle budgétaire
          <select value={form.type} onChange={(event) => updateField('type', event.target.value)}>
            <option value="fixed">Charge fixe</option>
            <option value="reserve">Réserve automatique</option>
            <option value="percentage">Enveloppe dépensable en pourcentage</option>
            <option value="remainder">Enveloppe dépensable reste disponible</option>
          </select>
          <span className="field-help">{categoryTypeHelp[form.type]}</span>
        </label>

        {form.type === 'fixed' ? (
          <label>
            Montant fixe
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(event) => updateField('amount', event.target.value)}
              placeholder="120"
            />
          </label>
        ) : null}

        {form.type === 'percentage' || form.type === 'reserve' ? (
          <label>
            Pourcentage
            <div className="input-with-suffix">
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.percentage}
                onChange={(event) => updateField('percentage', event.target.value)}
                placeholder="5"
              />
              <span>%</span>
            </div>
          </label>
        ) : null}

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

      <section className="data-management">
        <div>
          <h3>Données</h3>
          <p>Sauvegarder ou restaurer les données du budget.</p>
        </div>
        <div className="data-actions">
          <button type="button" className="secondary-button" onClick={onExportBudget}>
            <Download size={17} aria-hidden="true" />
            Exporter JSON
          </button>
          <button type="button" className="secondary-button" onClick={onImportBudget}>
            <Upload size={17} aria-hidden="true" />
            Importer JSON
          </button>
        </div>
        {dataMessage ? <p className="data-message">{dataMessage}</p> : null}
      </section>
    </section>
  );
}

function buildCategoryData(form) {
  return {
    name: form.name,
    type: form.type,
    amount: form.type === 'fixed' ? Number(form.amount) : undefined,
    percentage: form.type === 'percentage' || form.type === 'reserve' ? Number(form.percentage) / 100 : undefined,
  };
}

function getCategoryDetail(category) {
  if (category.type === 'fixed') {
    return `${categoryTypeLabels.fixed} · ${formatCurrency(category.amount || 0)}`;
  }

  if (category.type === 'reserve') {
    return `${categoryTypeLabels.reserve} · ${formatPercent(category.percentage || 0)}`;
  }

  if (category.type === 'percentage') {
    return `${categoryTypeLabels.percentage} · ${formatPercent(category.percentage || 0)}`;
  }

  return categoryTypeLabels.remainder;
}

function formatCurrency(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}

function formatPercent(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(value);
}
