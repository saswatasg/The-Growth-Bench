import React from 'react';
import { Plus, X } from 'lucide-react';

const RosterTable = ({ rows, setRows, setSeatCount, errors }) => {
  const makeRow = () => ({
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: '',
    email: '',
  });

  const addRow = () => {
    const newRows = [...rows, makeRow()];
    setRows(newRows);
    setSeatCount?.(newRows.length);
  };

  const removeRow = (index) => {
    if (rows.length <= 1) return;
    const newRows = rows.filter((_, i) => i !== index);
    setRows(newRows);
    setSeatCount?.(newRows.length);
  };

  const updateRow = (index, field, value) => {
    const updated = [...rows];
    updated[index] = { ...updated[index], [field]: value };
    setRows(updated);
  };

  const getError = (rowIndex, field) => {
    return errors?.find(e => e.row === rowIndex && e.field === field)?.message;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-heading-md text-ink">Employee Roster</h3>
        <span className="text-body-sm text-mute">{rows.length} {rows.length === 1 ? 'person' : 'people'}</span>
      </div>

      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={row.id ?? i} className="flex gap-3 items-start">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-caption-sm text-mute mb-1 block">Name *</label>
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) => updateRow(i, 'name', e.target.value)}
                  placeholder="Full name"
                  className={`w-full px-3 py-2 text-body-sm bg-canvas border ${getError(i, 'name') ? 'border-sale' : 'border-hairline-soft'} focus:outline-none focus:border-ink transition-colors`}
                />
                {getError(i, 'name') && <p className="text-caption-sm text-sale mt-1">{getError(i, 'name')}</p>}
              </div>
              <div>
                <label className="text-caption-sm text-mute mb-1 block">Email *</label>
                <input
                  type="email"
                  value={row.email}
                  onChange={(e) => updateRow(i, 'email', e.target.value)}
                  placeholder="Email address"
                  className={`w-full px-3 py-2 text-body-sm bg-canvas border ${getError(i, 'email') ? 'border-sale' : 'border-hairline-soft'} focus:outline-none focus:border-ink transition-colors`}
                />
                {getError(i, 'email') && <p className="text-caption-sm text-sale mt-1">{getError(i, 'email')}</p>}
              </div>
            </div>
            {rows.length > 1 && (
              <button
                onClick={() => removeRow(i)}
                className="w-10 h-10 flex items-center justify-center text-mute hover:text-sale transition-colors mt-5"
                aria-label={`Remove ${row.name || `row ${i + 1}`}`}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={addRow}
        className="mt-4 flex items-center gap-2 px-4 py-2 text-body-sm text-ink border border-hairline-soft hover:border-ink transition-colors"
      >
        <Plus className="w-4 h-4" /> Add another employee
      </button>
    </div>
  );
};

export default RosterTable;
