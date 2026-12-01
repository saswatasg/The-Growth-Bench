import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit3, Trash2, X, Save, HelpCircle, BarChart3 } from 'lucide-react';
import { listQuestions, createQuestion, updateQuestion, deleteQuestion, getQuestionStats } from '@/lib/admin-api';

const TYPES = ['scenario', 'ordering', 'simulation', 'fill_blank', 'decision_tree'];
const CATEGORIES = ['fundamentals', 'skills', 'connectors', 'mcp', 'automation', 'assessment', 'general'];
const DIFFICULTIES = ['easy', 'medium', 'hard'];

function QuestionForm({ question, onSave, onCancel }) {
  const [form, setForm] = useState({
    type: question?.type || 'scenario',
    category: question?.category || 'general',
    difficulty: question?.difficulty || 'medium',
    points: question?.points || 1,
    active: question?.active !== false,
    question_text: question?.question_data?.question || question?.question_data?.text || '',
    options: question?.question_data?.options?.join('\n') || '',
    correct_answer: question?.question_data?.correct_answer || question?.question_data?.answer || '',
    explanation: question?.question_data?.explanation || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.question_text) return;
    setSaving(true);
    try {
      const questionData = {
        question: form.question_text,
        text: form.question_text,
        options: form.options ? form.options.split('\n').filter(Boolean) : [],
        correct_answer: form.correct_answer,
        answer: form.correct_answer,
        explanation: form.explanation,
      };
      const payload = {
        type: form.type,
        category: form.category,
        difficulty: form.difficulty,
        points: Number(form.points),
        active: form.active,
        question_data: questionData,
      };
      if (question?.id) {
        await updateQuestion(question.id, payload);
      } else {
        await createQuestion(payload);
      }
      onSave();
    } catch (e) { alert('Error: ' + e.message); }
    setSaving(false);
  };

  return (
    <div className="space-y-4 bg-canvas rounded-xl border border-hairline-soft p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-heading-sm text-ink">{question?.id ? 'Edit Question' : 'New Question'}</h2>
        <button onClick={onCancel} className="p-2 rounded-lg hover:bg-soft-cloud text-mute"><X className="w-5 h-5" /></button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
            {TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Category</label>
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Difficulty</label>
          <select value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
            {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Question Text</label>
        <textarea value={form.question_text} onChange={e => setForm({ ...form, question_text: e.target.value })} rows={4} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none" />
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Options (one per line)</label>
        <textarea value={form.options} onChange={e => setForm({ ...form, options: e.target.value })} rows={4} className="w-full px-3 py-2 text-sm font-mono bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Correct Answer</label>
          <input type="text" value={form.correct_answer} onChange={e => setForm({ ...form, correct_answer: e.target.value })} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20" />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">Points</label>
          <input type="number" value={form.points} onChange={e => setForm({ ...form, points: e.target.value })} min="1" className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1">Explanation</label>
        <textarea value={form.explanation} onChange={e => setForm({ ...form, explanation: e.target.value })} rows={2} className="w-full px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg focus:outline-none focus:ring-2 focus:ring-ink/20 resize-none" />
      </div>

      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} className="rounded border-hairline" />
        Active (available for assessments)
      </label>

      <button onClick={handleSave} disabled={saving || !form.question_text} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90 disabled:opacity-50">
        <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save'}
      </button>
    </div>
  );
}

export default function QuestionManager() {
  const [questions, setQuestions] = useState([]);
  const [count, setCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showStats, setShowStats] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (typeFilter) params.type = typeFilter;
      if (categoryFilter) params.category = categoryFilter;
      const res = await listQuestions(params);
      setQuestions(res.data || []);
      setCount(res.count || 0);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [typeFilter, categoryFilter]);

  const loadStats = useCallback(async () => {
    try {
      const s = await getQuestionStats();
      setStats(s);
    } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (showStats) loadStats(); }, [showStats, loadStats]);

  if (editing !== null) {
    return <QuestionForm question={editing === 'new' ? null : editing} onSave={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">Questions</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowStats(!showStats)} className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-hairline-soft rounded-lg hover:bg-soft-cloud">
            <BarChart3 className="w-4 h-4" /> Stats
          </button>
          <button onClick={() => setEditing('new')} className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90">
            <Plus className="w-4 h-4" /> New Question
          </button>
        </div>
      </div>

      {showStats && stats && (
        <div className="bg-canvas rounded-xl border border-hairline-soft p-6 space-y-4">
          <h2 className="font-display text-heading-sm text-ink">Question Bank Stats</h2>
          <div className="grid grid-cols-3 gap-4">
            <div><div className="text-2xl font-display text-ink">{stats.total}</div><div className="text-xs text-mute">Total Questions</div></div>
            <div><div className="text-2xl font-display text-success">{stats.active}</div><div className="text-xs text-mute">Active</div></div>
            <div><div className="text-2xl font-display text-mute">{stats.total - stats.active}</div><div className="text-xs text-mute">Inactive</div></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h3 className="text-sm font-medium text-ink mb-2">By Type</h3>
              {Object.entries(stats.byType || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm py-1"><span className="text-mute">{k}</span><span className="text-ink font-medium">{v}</span></div>
              ))}
            </div>
            <div>
              <h3 className="text-sm font-medium text-ink mb-2">By Difficulty</h3>
              {Object.entries(stats.byDifficulty || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm py-1"><span className="text-mute">{k}</span><span className="text-ink font-medium">{v}</span></div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
          <option value="">All Types</option>
          {TYPES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="px-3 py-2 text-sm bg-canvas border border-hairline-soft rounded-lg">
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <span className="text-sm text-mute">{count} questions</span>
      </div>

      <div className="bg-canvas rounded-xl border border-hairline-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline-soft bg-soft-cloud/50">
                <th className="text-left px-4 py-3 font-medium text-mute">Question</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-24">Type</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-28">Category</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-20">Difficulty</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-16">Points</th>
                <th className="text-left px-4 py-3 font-medium text-mute w-20">Active</th>
                <th className="text-right px-4 py-3 font-medium text-mute w-24">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-hairline-soft"><td colSpan={7} className="px-4 py-3"><div className="h-4 bg-soft-cloud rounded animate-pulse w-48"></div></td></tr>
                ))
              ) : questions.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-mute">No questions found</td></tr>
              ) : questions.map(q => (
                <tr key={q.id} className="border-b border-hairline-soft last:border-0 hover:bg-soft-cloud/30">
                  <td className="px-4 py-3 text-ink truncate max-w-md">{q.question_data?.question || q.question_data?.text || '—'}</td>
                  <td className="px-4 py-3 text-mute text-xs">{q.type?.replace('_', ' ')}</td>
                  <td className="px-4 py-3 text-mute text-xs">{q.category}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs ${q.difficulty === 'hard' ? 'text-sale' : q.difficulty === 'easy' ? 'text-success' : 'text-mute'}`}>{q.difficulty}</span>
                  </td>
                  <td className="px-4 py-3 text-ink text-xs">{q.points}</td>
                  <td className="px-4 py-3">
                    <span className={`w-2 h-2 rounded-full inline-block ${q.active ? 'bg-success' : 'bg-mute'}`}></span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => setEditing(q)} className="p-1.5 rounded hover:bg-soft-cloud text-mute"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={async () => { if (confirm('Delete this question?')) { await deleteQuestion(q.id); load(); } }} className="p-1.5 rounded hover:bg-sale/10 text-sale"><Trash2 className="w-4 h-4" /></button>
                    </div>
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
