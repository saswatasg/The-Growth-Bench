import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, FileText, Search, Award, Tag, HelpCircle,
  Settings, Activity, LogOut, Menu, X, ChevronRight
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard', path: '/admin', icon: LayoutDashboard },
  { label: 'Blog', path: '/admin/blog', icon: FileText },
  { label: 'SEO / Meta', path: '/admin/seo', icon: Search },
  { label: 'Certifications', path: '/admin/certificates', icon: Award },
  { label: 'Discounts', path: '/admin/discounts', icon: Tag },
  { label: 'Questions', path: '/admin/questions', icon: HelpCircle },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
  { label: 'Activity', path: '/admin/activity', icon: Activity },
];

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const currentNav = navItems.find(n => location.pathname === n.path || (n.path !== '/admin' && location.pathname.startsWith(n.path)));
  const breadcrumbs = location.pathname
    .split('/')
    .filter(Boolean)
    .map((part, i, arr) => ({
      label: part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, ' '),
      path: '/' + arr.slice(0, i + 1).join('/'),
    }));

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <div className="flex h-screen bg-soft-cloud/30 overflow-hidden">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        bg-canvas border-r border-hairline-soft
        transition-all duration-200 ease-in-out
        ${sidebarOpen ? 'w-60' : 'w-16'}
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col
      `}>
        {/* Logo */}
        <div className={`h-14 flex items-center border-b border-hairline-soft ${sidebarOpen ? 'px-4' : 'px-2 justify-center'}`}>
          {sidebarOpen ? (
            <span className="font-display text-lg text-ink tracking-wide">Admin</span>
          ) : (
            <span className="font-display text-lg text-ink">A</span>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="ml-auto hidden lg:flex items-center justify-center w-7 h-7 rounded hover:bg-soft-cloud text-mute"
            aria-label="Toggle sidebar"
          >
            <ChevronRight className={`w-4 h-4 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto lg:hidden flex items-center justify-center w-7 h-7 rounded hover:bg-soft-cloud text-mute"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 py-3 overflow-y-auto">
          {navItems.map(item => {
            const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <button
                key={item.path}
                onClick={() => { navigate(item.path); setMobileOpen(false); }}
                className={`
                  w-full flex items-center gap-3 text-left transition-colors
                  ${sidebarOpen ? 'px-4 py-2.5 mx-2 rounded-lg' : 'px-0 py-2.5 justify-center mx-1 rounded-lg'}
                  ${isActive
                    ? 'bg-ink text-canvas font-medium'
                    : 'text-charcoal hover:bg-soft-cloud hover:text-ink'
                  }
                `}
                title={!sidebarOpen ? item.label : undefined}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span className="text-sm truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-hairline-soft">
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-3 text-left text-mute hover:text-sale hover:bg-sale/5 transition-colors
              ${sidebarOpen ? 'px-4 py-2.5 rounded-lg' : 'px-0 py-2.5 justify-center rounded-lg'}
            `}
            title={!sidebarOpen ? 'Logout' : undefined}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {sidebarOpen && <span className="text-sm">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="h-14 bg-canvas border-b border-hairline-soft flex items-center px-4 lg:px-6 flex-shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-lg hover:bg-soft-cloud text-mute mr-3"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-sm text-mute min-w-0">
            {breadcrumbs.map((bc, i) => (
              <React.Fragment key={bc.path}>
                {i > 0 && <span className="text-hairline">/</span>}
                <button
                  onClick={() => navigate(bc.path)}
                  className={`truncate hover:text-ink transition-colors ${i === breadcrumbs.length - 1 ? 'text-ink font-medium' : ''}`}
                >
                  {bc.label}
                </button>
              </React.Fragment>
            ))}
          </nav>

          {/* Right side */}
          <div className="ml-auto flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-ink text-canvas flex items-center justify-center text-xs font-medium">
              A
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
