import CategoryCard from './CategoryCard.jsx';
import ExpenseList from './ExpenseList.jsx';
import { PiggyBank, Receipt } from 'lucide-react';

export default function Dashboard({ fixedCharges, reserves, envelopes, totals, expenses, onEditExpense, onDeleteExpense }) {
  return (
    <section className="dashboard">
      <section className="budget-section" aria-label="Charges fixes">
        <div className="section-heading compact">
          <h2>Charges fixes</h2>
          <span>{formatCurrency(totals.fixedCharges)}</span>
        </div>
        <div className="fixed-charge-grid">
          {fixedCharges.map((charge) => (
            <article className="fixed-charge-card" key={charge.id}>
              <span className="card-title-group">
                <span className="card-icon">
                  <Receipt size={18} aria-hidden="true" />
                </span>
                {charge.name}
              </span>
              <strong>-{formatCurrency(charge.amount)}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="budget-section" aria-label="Réserves automatiques">
        <div className="section-heading compact">
          <h2>Réserves automatiques</h2>
          <span>{formatCurrency(totals.reserved)}</span>
        </div>
        <div className="reserve-grid">
          {reserves.map((reserve) => (
            <article className="reserve-card" key={reserve.id}>
              <div>
                <span className="card-title-group">
                  <span className="card-icon">
                    <PiggyBank size={18} aria-hidden="true" />
                  </span>
                  {reserve.name}
                </span>
                <p>{formatPercent(reserve.percentage || 0)} du salaire</p>
              </div>
              <strong>{formatCurrency(reserve.amount)}</strong>
            </article>
          ))}
        </div>
      </section>

      <section className="budget-section" aria-label="Enveloppes dépensables">
        <div className="section-heading compact">
          <h2>Enveloppes dépensables</h2>
          <span>{formatCurrency(totals.variableBudget)}</span>
        </div>

        {totals.percentagesExceedAvailable ? (
          <p className="budget-warning">Attention : les pourcentages dépassent le budget disponible après charges.</p>
        ) : null}

        <div className="category-grid">
          {envelopes.map((envelope) => (
            <CategoryCard key={envelope.id} category={envelope} />
          ))}
        </div>
      </section>

      <ExpenseList expenses={expenses} envelopes={envelopes} onEditExpense={onEditExpense} onDeleteExpense={onDeleteExpense} />
    </section>
  );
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
