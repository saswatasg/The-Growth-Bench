import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, Trash2, X, Save, Tag } from 'lucide-react';
import { listDiscounts, createDiscount, updateDiscount, deleteDiscount } from '@/lib/admin-api';

function DiscountForm({ code, onSave, onCancel }) {
  const [form, setForm] = useState({
    code: code?.code || '',
    type: code?.type || 'flat',
    value: code?.value ? String(code.value / 100) : '',
    max_uses: code?.max_uses || '',
    expires_at: code?.expires_at ? code.expires_at.slice(0, 10) : '',
    applies_to: code?.applies_to || 'training',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.code || !form.value) return;
    setSaving(true);
    try {
      const payload = {
        code: form.code.toUpperCase(),
        type: form.type,
        value: Math.round(Number(form.value) * 100),
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        expires_at: form.expires_at || null,
        applies_to: form.applies_to,
      };
      if (code?.id) {
        await updateDiscount(code.id, payload);
      } else {
        await createDiscount(payload);
      }
      onSave();
    } catch (e) { alert('Error: ' + e.message); }
    setSaving(false);
  };

  return (
    <div className="space-y-4 bg-canvas rounded-xl border border-hairline-soft p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-heading-sm text-ink">{code?.id ? 'Edit Code' : 'New Code'}</h2>
        <button onClick={onCancel} className="p-2 rounded-lg hover:bg-soft-cloud text-mute"><X className="w-5 h-5" /></button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Code</label>
          <input type="text" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="e.g. SAVE500" className="w-full px-3 py-2 text-sm font-mono bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
            <option value="flat">Flat (₹)</option>
            <option value="percent">Percent (%)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Value {form.type === 'flat' ? '(₹)' : '(%)'}</label>
          <input type="number" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} min="0" className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Max Uses (blank = unlimited)</label>
          <input type="number" value={form.max_uses} onChange={e => setForm({ ...form, max_uses: e.target.value })} min="0" className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Expires At</label>
          <input type="date" value={form.expires_at} onChange={e => setForm({ ...form, expires_at: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Applies To</label>
          <select value={form.applies_to} onChange={e => setForm({ ...form, applies_to: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
            <option value="training">Training</option>
          </select>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving || !form.code || !form.value} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90 disabled:opacity-50">
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}

export default function DiscountManager() {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listDiscounts();
      setCodes(res.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  if (editing !== null) {
    return <DiscountForm code={editing === 'new' ? null : editing} onSave={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">Discounts</h1>
        <button onClick={() => setEditing('new')} className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90">
          <Plus className="w-4 h-4" /> New Code
        </button>
      </div>

      <div className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline-soft bg-soft-cloud/50">
                <th className="text-left px-4 py-3 font-medium text-mute">Code</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Type</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Value</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Uses</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Expiry</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Status</th>
                <th className="text-right px-4 py-3 font-medium text-mute w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(3)].map((_, i) => (
                  <tr key={i} className="border-b border-hairline-soft"><td colSpan={7} className="px-4 py-3"><div className="h-4 bg-soft-cloud rounded animate-pulse w-32"></div></td></tr>
                ))
              ) : codes.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-mute">No discount codes</td></tr>
              ) : codes.map(c => {
                const expired = c.expires_at && new Date(c.expires_at) < new Date();
                const exhausted = c.max_uses && c.used_count >= c.max_uses;
                const status = !c.active ? 'Disabled' : expired ? 'Expired' : exhausted ? 'Exhausted' : 'Active';
                const statusColor = !c.active ? 'bg-soft-cloud text-mute' : expired ? 'bg-sale/10 text-sale' : exhausted ? 'bg-yellow-50 text-yellow-700' : 'bg-success/10 text-success';
                return (
                  <tr key={c.id} className="border-b border-hairline-soft last:border-0 hover:bg-soft-cloud/30">
                    <td className="px-4 py-3 font-mono text-sm font-medium text-ink">{c.code}</td>
                    <td className="px-4 py-3 text-mute text-xs">{c.type}</td>
                    <td className="px-4 py-3 text-ink">{c.type === 'flat' ? `₹${c.value / 100}` : `${c.value / 100}%`}</td>
                    <td className="px-4 py-3 text-mute text-xs">{c.used_count || 0}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
                    <td className="px-4 py-3 text-mute text-xs">{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3"><span className={`inline-flex px-2 py-0.5 text-xs rounded-full font-medium ${statusColor}`}>{status}</span></td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => setEditing(c)} className="p-1.5 rounded hover:bg-soft-cloud text-mute"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={async () => { if (confirm('Deactivate this code?')) { await deleteDiscount(c.id); load(); } }} className="p-1.5 rounded hover:bg-sale/10 text-sale"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
