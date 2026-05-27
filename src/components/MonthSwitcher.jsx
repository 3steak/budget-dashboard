import { CalendarDays, Copy, Plus } from 'lucide-react';
import { useState } from 'react';

export default function MonthSwitcher({
  selectedMonth,
  availableMonths,
  creationMessage,
  onMonthChange,
  onCreateEmptyMonth,
  onCreateFromCurrentMonth,
}) {
  const [newMonth, setNewMonth] = useState(selectedMonth);
  const sortedMonths = [...availableMonths].sort();

  return (
    <section className="month-panel" aria-label="Gestion des mois">
      <label className="month-switcher">
        <CalendarDays size={18} aria-hidden="true" />
        <select value={selectedMonth} onChange={(event) => onMonthChange(event.target.value)}>
          {sortedMonths.map((month) => (
            <option key={month} value={month}>
              {month}
            </option>
          ))}
        </select>
      </label>

      <div className="month-create">
        <input type="month" value={newMonth} onChange={(event) => setNewMonth(event.target.value)} aria-label="Mois à créer" />
        <div className="month-actions">
          <button type="button" className="secondary-button" onClick={() => onCreateEmptyMonth(newMonth)}>
            <Plus size={16} aria-hidden="true" />
            Créer vide
          </button>
          <button type="button" onClick={() => onCreateFromCurrentMonth(newMonth)}>
            <Copy size={16} aria-hidden="true" />
            Créer depuis le mois actuel
          </button>
        </div>
      </div>

      {creationMessage ? <p className="month-message">{creationMessage}</p> : null}
    </section>
  );
}
