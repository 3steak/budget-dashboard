import { Gamepad2, Utensils } from 'lucide-react';

export default function CategoryCard({ category }) {
  const isOverBudget = category.remaining < 0;
  const Icon = category.id === 'food' ? Utensils : Gamepad2;

  return (
    <article className={`category-card ${isOverBudget ? 'danger' : ''}`}>
      <div className="card-header">
        <div className="card-title-group">
          <span className="card-icon">
            <Icon size={18} aria-hidden="true" />
          </span>
          <div>
            <h3>{category.name}</h3>
            <p className="calculation-rule">{getCalculationRule(category)}</p>
          </div>
        </div>
        <span>{Math.round(category.progress)}%</span>
      </div>

      <div className="amount-block-grid">
        <div className="amount-block budget">
          <span>Budget</span>
          <strong>{formatCurrency(category.allocated)}</strong>
        </div>
        <div className="amount-block spent">
          <span>Dépensé</span>
          <strong>{formatCurrency(category.spent)}</strong>
        </div>
        <div className={`amount-block remaining ${isOverBudget ? 'over' : ''}`}>
          <span>{isOverBudget ? 'Dépassement' : 'Restant'}</span>
          <strong>{formatCurrency(category.remaining)}</strong>
        </div>
      </div>

      <div className="progress-track" aria-label={`Progression ${category.name}`}>
        <div className="progress-bar" style={{ width: `${isOverBudget ? 100 : category.progress}%` }} />
      </div>
    </article>
  );
}

function getCalculationRule(category) {
  if (category.type === 'percentage') {
    return `${formatPercent(category.percentage || 0)} du salaire`;
  }

  return 'Reste disponible';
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
