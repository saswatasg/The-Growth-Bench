import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Award, FileText, Tag, Activity, TrendingUp,
  Plus, ArrowRight
} from 'lucide-react';
import { listEnrollments } from '@/lib/supabase';

function StatCard({ icon: Icon, label, value, sub, color = 'bg-soft-cloud text-ink' }) {
  return (
    <div className="bg-canvas rounded-xl border border-hairline-soft p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-sm text-mute">{label}</span>
      </div>
      <div className="text-2xl font-display text-ink">{value}</div>
      {sub && <div className="text-xs text-mute mt-1">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem('tgb_admin_token');
        const API_URL = import.meta.env.VITE_API_URL || '/api';
        const res = await fetch(`${API_URL}/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setStats(await res.json());
      } catch (e) { /* ignore */ }
      setLoading(false);
    }
    load();
  }, []);

  const formatPaise = (p) => `₹${((p || 0) / 100).toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-heading-lg text-ink">Dashboard</h1>
        <div className="flex gap-2">
          <button onClick={() => navigate('/admin/blog')} className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-ink text-canvas rounded-lg hover:bg-ink/90 transition-colors">
            <Plus className="w-4 h-4" /> New Post
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-canvas rounded-xl border border-hairline-soft p-5 animate-pulse">
              <div className="w-10 h-10 rounded-lg bg-soft-cloud mb-3"></div>
              <div className="h-7 w-20 bg-soft-cloud rounded mb-1"></div>
              <div className="h-3 w-24 bg-soft-cloud rounded"></div>
            </div>
          ))}
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Users} label="Enrollments" value={stats.enrollments?.total || 0} sub={`${stats.enrollments?.paid || 0} paid`} />
            <StatCard icon={TrendingUp} label="Revenue (this month)" value={formatPaise(stats.enrollments?.revenue)} color="bg-success/10 text-success" />
            <StatCard icon={Award} label="Certificates" value={stats.certificates?.total || 0} sub={`${stats.certificates?.active || 0} active`} color="bg-blue-50 text-blue-600" />
            <StatCard icon={FileText} label="Blog Posts" value={stats.content?.blogPosts || 0} sub={`${stats.content?.published || 0} published, ${stats.content?.drafts || 0} drafts`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick actions */}
            <div className="bg-canvas rounded-xl border border-hairline-soft p-6">
              <h2 className="font-display text-heading-sm text-ink mb-4">Quick Actions</h2>
              <div className="space-y-2">
                {[
                  { label: 'Blog Manager', path: '/admin/blog', icon: FileText },
                  { label: 'SEO / Meta', path: '/admin/seo', icon: Award },
                  { label: 'Discounts', path: '/admin/discounts', icon: Tag },
                  { label: 'Questions', path: '/admin/questions', icon: FileText },
                  { label: 'Settings', path: '/admin/settings', icon: FileText },
                ].map(item => (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-soft-cloud transition-colors text-left"
                  >
                    <span className="text-sm text-ink">{item.label}</span>
                    <ArrowRight className="w-4 h-4 text-mute" />
                  </button>
                ))}
              </div>
            </div>

            {/* Recent activity */}
            <div className="bg-canvas rounded-xl border border-hairline-soft p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-heading-sm text-ink">Recent Activity</h2>
                <button onClick={() => navigate('/admin/activity')} className="text-xs text-mute hover:text-ink">View all</button>
              </div>
              {stats.recentActivity?.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentActivity.slice(0, 8).map((a) => (
                    <div key={a.id} className="flex items-start gap-3 text-sm">
                      <Activity className="w-4 h-4 text-mute mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <span className="text-ink">{a.action}</span>
                        {a.resource_type && <span className="text-mute"> · {a.resource_type}</span>}
                        <div className="text-xs text-mute">{new Date(a.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-mute">No recent activity</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-mute">Failed to load dashboard stats.</p>
      )}
    </div>
  );
}
