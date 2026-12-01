import React, { useState, useEffect, useCallback } from 'react';
import { Search, Save, X } from 'lucide-react';
import { listMeta, upsertMeta } from '@/lib/admin-api';

function SeoEditor({ page, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: page?.title || '',
    description: page?.description || '',
    og_title: page?.og_title || '',
    og_description: page?.og_description || '',
    og_image: page?.og_image || '',
    canonical_path: page?.canonical_path || '',
    keywords: page?.keywords?.join(', ') || '',
    no_index: page?.no_index || false,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await upsertMeta(page.page_key, {
        ...form,
        keywords: form.keywords.split(',').map(k => k.trim()).filter(Boolean),
      });
      onSave();
    } catch (e) { alert('Error: ' + e.message); }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-heading-sm text-ink">{page.page_key}</h2>
          <p className="text-xs text-mute">/{page.page_key}</p>
        </div>
        <button onClick={onCancel} className="p-2 rounded-lg hover:bg-soft-cloud text-mute"><X className="w-5 h-5" /></button>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Page Title <span className="text-mute">({form.title.length}/60)</span></label>
        <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={`w-full px-3 py-2 text-sm bg-canvas border rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 ${form.title.length > 60 ? 'border-sale' : 'border-hairline-soft'}`} />
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Meta Description <span className="text-mute">({form.description.length}/160)</span></label>
        <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} className={`w-full px-3 py-2 text-sm bg-canvas border rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none ${form.description.length > 160 ? 'border-sale' : 'border-hairline-soft'}`} />
      </div>

      {/* SERP preview */}
      <div className="bg-soft-cloud/50 rounded-lg p-4">
        <p className="text-xs text-mute mb-2">Google Preview</p>
        <div className="bg-white rounded p-3 border border-hairline-soft">
          <div className="text-blue-700 text-base font-medium truncate">{form.title || 'Page Title'}</div>
          <div className="text-green-700 text-xs">thegrowthbench.com/{page.page_key}</div>
          <div className="text-gray-600 text-sm mt-1 line-clamp-2">{form.description || 'Meta description...'}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">OG Title</label>
          <input type="text" value={form.og_title} onChange={e => setForm({ ...form, og_title: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">OG Image</label>
          <input type="text" value={form.og_image} onChange={e => setForm({ ...form, og_image: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">OG Description</label>
        <textarea value={form.og_description} onChange={e => setForm({ ...form, og_description: e.target.value })} rows={2} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Canonical Path</label>
          <input type="text" value={form.canonical_path} onChange={e => setForm({ ...form, canonical_path: e.target.value })} placeholder="/" className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Keywords</label>
          <input type="text" value={form.keywords} onChange={e => setForm({ ...form, keywords: e.target.value })} placeholder="comma, separated" className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={form.no_index} onChange={e => setForm({ ...form, no_index: e.target.checked })} className="rounded border-hairline" />
        No Index (hide from search engines)
      </label>

      <button onClick={handleSave} disabled={saving || !form.title || !form.description} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90 disabled:opacity-50">
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}

export default function SeoManager() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listMeta();
      setPages(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = pages.filter(p =>
    !search || p.page_key?.toLowerCase().includes(search.toLowerCase()) ||
    p.title?.toLowerCase().includes(search.toLowerCase())
  );

  if (editing) {
    return <SeoEditor page={editing} onSave={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">SEO / Meta</h1>
      </div>

      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mute" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search pages..." className="w-full pl-9 pr-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
      </div>

      <div className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline-soft bg-soft-cloud/50">
                <th className="text-left px-4 py-3 font-medium text-mute">Page</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Title</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Description</th>
                <th className="text-right px-4 py-3 font-medium text-mute w-20">Edit</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-hairline-soft"><td colSpan={4} className="px-4 py-3"><div className="h-4 bg-soft-cloud rounded animate-pulse w-48"></div></td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-mute">No pages found</td></tr>
              ) : filtered.map(page => (
                <tr key={page.id} className="border-b border-hairline-soft last:border-0 hover:bg-soft-cloud/30 cursor-pointer" onClick={() => setEditing(page)}>
                  <td className="px-4 py-3 font-mono text-xs text-ink">/{page.page_key}</td>
                  <td className="px-4 py-3 text-ink truncate max-w-xs">{page.title}</td>
                  <td className="px-4 py-3 text-mute text-xs truncate max-w-sm">{page.description}</td>
                  <td className="px-4 py-3 text-right">
                    <button className="p-1.5 rounded hover:bg-soft-cloud text-mute"><Search className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
