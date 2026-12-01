import React, { useState, useEffect, useCallback } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { listActivity } from '@/lib/admin-api';

export default function ActivityLog() {
  const [logs, setLogs] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const [actionFilter, setActionFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const PAGE = 50;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: PAGE, offset: page * PAGE };
      if (actionFilter) params.action = actionFilter;
      if (typeFilter) params.resourceType = typeFilter;
      const res = await listActivity(params);
      setLogs(res.data || []);
      setCount(res.count || 0);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [page, actionFilter, typeFilter]);

  useEffect(() => { load(); }, [load]);

  const actionTypes = [...new Set(logs.map(l => l.action))];
  const resourceTypes = [...new Set(logs.map(l => l.resource_type).filter(Boolean))];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">Activity Log</h1>
        <span className="text-sm text-mute">{count} entries</span>
      </div>

      <div className="flex items-center gap-3">
        <select value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(0); }} className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
          <option value="">All Actions</option>
          {actionTypes.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <select value={typeFilter} onChange={e => { setTypeFilter(e.target.value); setPage(0); }} className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
          <option value="">All Types</option>
          {resourceTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline-soft bg-soft-cloud/50">
                <th className="text-left px-4 py-3 font-medium text-mute w-40">Time</th>
                <th className="text-left px-4 py-3 font-medium text-mute">Action</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-28">Resource</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-32">Resource ID</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Admin</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Details</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-hairline-soft">
                    <td colSpan={6} className="px-4 py-3"><div className="h-4 bg-soft-cloud rounded animate-pulse w-48"></div></td>
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-mute">No activity recorded</td></tr>
              ) : logs.map(log => (
                <React.Fragment key={log.id}>
                  <tr className="border-b border-hairline-soft hover:bg-soft-cloud/30">
                    <td className="px-4 py-3 text-xs text-mute">{new Date(log.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-ink">{log.action}</td>
                    <td className="px-4 py-3 text-mute text-xs">{log.resource_type || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-mute truncate max-w-[128px]">{log.resource_id || '—'}</td>
                    <td className="px-4 py-3 text-mute text-xs">{log.admin_id}</td>
                    <td className="px-4 py-3">
                      {log.details && (
                        <button
                          onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                          className="p-1 rounded hover:bg-soft-cloud text-mute"
                        >
                          {expanded === log.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      )}
                    </td>
                  </tr>
                  {expanded === log.id && log.details && (
                    <tr className="border-b border-hairline-soft bg-soft-cloud/20">
                      <td colSpan={6} className="px-4 py-3">
                        <pre className="text-xs font-mono text-ink whitespace-pre-wrap overflow-auto max-h-48">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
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
