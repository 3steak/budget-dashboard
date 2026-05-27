import { Pencil, Trash2 } from 'lucide-react';

export default function ExpenseList({ expenses, envelopes, onEditExpense, onDeleteExpense }) {
  return (
    <div className="expense-list">
      <div className="section-heading compact">
        <h2>Dernières dépenses</h2>
      </div>
      {expenses.length === 0 ? (
        <p className="empty-state">Aucune dépense ajoutée pour ce mois.</p>
      ) : (
        expenses.slice(0, 8).map((expense) => {
          const envelope = envelopes.find((item) => item.id === expense.categoryId);

          return (
            <article className="expense-item" key={expense.id}>
              <div className="expense-main">
                <strong>{expense.note || envelope?.name || 'Dépense'}</strong>
                <span>{envelope?.name || 'Enveloppe'} · {formatDateFr(expense.date)}</span>
              </div>
              <strong className="expense-amount">{formatCurrency(expense.amount)}</strong>
              <div className="item-actions">
                <button type="button" className="icon-button" onClick={() => onEditExpense(expense)} aria-label={`Modifier ${expense.note || 'dépense'}`}>
                  <Pencil size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-button danger-button"
                  onClick={() => onDeleteExpense(expense.id)}
                  aria-label={`Supprimer ${expense.note || 'dépense'}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}

function formatDateFr(dateString) {
  if (!dateString) {
    return '';
  }

  const [year, month, day] = dateString.split('-');

  if (!year || !month || !day) {
    return dateString;
  }

  return `${day}/${month}/${year}`;
}
