import React, { useState, useEffect, useCallback } from 'react';
import { Search, Award, RotateCcw, Download } from 'lucide-react';
import { listCertificates, revokeCertificate, exportCertificatesCSV } from '@/lib/supabase';

export default function CertManager() {
  const [certs, setCerts] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const PAGE = 25;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCertificates({ name: search || undefined, status: statusFilter || undefined, limit: PAGE, offset: page * PAGE });
      setCerts(res.data || []);
      setCount(res.count || 0);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [search, statusFilter, page]);

  useEffect(() => { load(); }, [load]);

  const handleRevoke = async (certId) => {
    const reason = prompt('Revoke reason:');
    if (!reason) return;
    try {
      await revokeCertificate(certId, 'admin');
      load();
    } catch (e) { alert('Error: ' + e.message); }
  };

  const handleExport = async () => {
    try {
      const csv = await exportCertificatesCSV();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `certificates-${new Date().toISOString().slice(0,10)}.csv`;
      a.click(); URL.revokeObjectURL(url);
    } catch (e) { alert('Export failed: ' + e.message); }
  };

  const stats = {
    total: count,
    active: certs.filter(c => c.status === 'active').length,
    revoked: certs.filter(c => c.status === 'revoked').length,
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">Certifications</h1>
        <button onClick={handleExport} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-hairline-soft rounded-lg hover:bg-soft-cloud">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="bg-canvas rounded-lg border border-hairline-soft p-3 text-center">
          <div className="text-lg font-display text-ink">{stats.total}</div>
          <div className="text-xs text-mute">Total</div>
        </div>
        <div className="bg-canvas rounded-lg border border-hairline-soft p-3 text-center">
          <div className="text-lg font-display text-success">{stats.active}</div>
          <div className="text-xs text-mute">Active</div>
        </div>
        <div className="bg-canvas rounded-lg border border-hairline-soft p-3 text-center">
          <div className="text-lg font-display text-sale">{stats.revoked}</div>
          <div className="text-xs text-mute">Revoked</div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mute" />
          <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search by name..." className="w-full pl-9 pr-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(0); }} className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="revoked">Revoked</option>
        </select>
      </div>

      <div className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline-soft bg-soft-cloud/50">
                <th className="text-left px-4 py-3 font-medium text-mute">Cert ID</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Candidate</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Company</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-16">Score</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Status</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-28">Issued</th>
                <th className="text-right px-4 py-3 font-medium text-mute w-20">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-hairline-soft"><td colSpan={7} className="px-4 py-3"><div className="h-4 bg-soft-cloud rounded animate-pulse w-48"></div></td></tr>
                ))
              ) : certs.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-mute">No certificates found</td></tr>
              ) : certs.map(c => (
                <tr key={c.cert_id} className="border-b border-hairline-soft last:border-0 hover:bg-soft-cloud/30">
                  <td className="px-4 py-3 font-mono text-xs text-ink">{c.cert_id}</td>
                  <td className="px-4 py-3 text-ink">{c.candidate_name}</td>
                  <td className="px-4 py-3 text-mute text-xs">{c.company_name}</td>
                  <td className="px-4 py-3 text-ink font-medium">{c.score != null ? `${c.score}%` : '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 text-xs rounded-full font-medium ${c.status === 'active' ? 'bg-success/10 text-success' : 'bg-sale/10 text-sale'}`}>{c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-mute text-xs">{c.issued_at ? new Date(c.issued_at).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3 text-right">
                    {c.status === 'active' && (
                      <button onClick={() => handleRevoke(c.cert_id)} className="p-1.5 rounded hover:bg-sale/10 text-sale" title="Revoke">
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {count > PAGE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-hairline-soft">
            <span className="text-xs text-mute">Showing {page * PAGE + 1}-{Math.min((page + 1) * PAGE, count)} of {count}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} className="px-3 py-1 text-xs border border-hairline-soft rounded disabled:opacity-50">Prev</button>
              <button onClick={() => setPage(page + 1)} disabled={(page + 1) * PAGE >= count} className="px-3 py-1 text-xs border border-hairline-soft rounded disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
