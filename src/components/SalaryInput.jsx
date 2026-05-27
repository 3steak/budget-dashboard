import { Wallet } from 'lucide-react';

export default function SalaryInput({ salary, onSalaryChange }) {
  return (
    <section className="panel">
      <div className="panel-title">
        <Wallet size={18} aria-hidden="true" />
        <h2>Salaire mensuel</h2>
      </div>
      <label>
        Salaire net
        <input
          type="number"
          min="0"
          step="0.01"
          value={salary}
          onChange={(event) => onSalaryChange(event.target.value)}
          placeholder="0.00"
        />
      </label>
    </section>
  );
}
