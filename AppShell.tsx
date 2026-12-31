import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Compass,
  GitBranch,
  LayoutDashboard,
  Menu,
  Moon,
  Stethoscope,
  Sun,
  Target,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import type { RoutePath } from '../types';

interface NavItemDef {
  id: RoutePath['page'];
  label: string;
  icon: React.ReactNode;
  route: RoutePath;
  section: 'learn' | 'insights';
}

const NAV_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} />, route: { page: 'dashboard' }, section: 'learn' },
  { id: 'curriculum', label: 'Curriculum', icon: <BookOpen size={17} />, route: { page: 'curriculum' }, section: 'learn' },
  { id: 'diagnostic', label: 'Diagnostic Lab', icon: <Stethoscope size={17} />, route: { page: 'diagnostic' }, section: 'learn' },
  { id: 'skill-map', label: 'Skill Map', icon: <GitBranch size={17} />, route: { page: 'skill-map' }, section: 'learn' },
  { id: 'practice', label: 'Practice Arena', icon: <Target size={17} />, route: { page: 'practice' }, section: 'learn' },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={17} />, route: { page: 'analytics' }, section: 'insights' },
  { id: 'profile', label: 'Profile & Settings', icon: <User size={17} />, route: { page: 'profile' }, section: 'insights' },
];

const PAGE_TITLES: Record<RoutePath['page'], string> = {
  dashboard: 'Dashboard',
  curriculum: 'Curriculum Explorer',
  diagnostic: 'Diagnostic Testing',
  'skill-map': 'Skill Dependency Map',
  practice: 'Practice Arena',
  analytics: 'Progress & Analytics',
  profile: 'Profile & Settings',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    route,
    navigate,
    toasts,
    dismissToast,
    dismissStorageWarning,
    updateSettings,
  } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const hasActiveDiagnostic =
    state.activeDiagnostic !== null &&
    state.activeDiagnostic.phase !== 'resolved' &&
    state.activeDiagnostic.phase !== 'unable_to_diagnose';

  const weakCount = Object.values(state.skillProgress).filter(
    (p) => p.status === 'needs_improvement'
  ).length;

  const handleNav = (r: RoutePath) => {
    setDrawerOpen(false);
    navigate(r);
  };

  const toggleTheme = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    updateSettings({ theme: isDark ? 'light' : 'dark' });
  };

  const initial = (state.profile.displayName || 'S').charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-backdrop ${drawerOpen ? 'open' : ''}`}
        onClick={() => setDrawerOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside className={`sidebar ${drawerOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <button
            type="button"
            className="brand-lockup"
            onClick={() => handleNav({ page: 'dashboard' })}
            style={{ background: 'transparent', border: 'none', padding: 0, textAlign: 'left' }}
          >
            <div className="brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 64 64" fill="none">
                <path
                  d="M12 34H21L28 48L40 16H52"
                  stroke="#FFFFFF"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="52" cy="16" r="5" fill="#DC1E2E" />
              </svg>
            </div>
            <div className="brand-text">
              <span className="brand-name">MathRoot</span>
              <span className="brand-company">Open Square</span>
            </div>
          </button>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Learn</div>
          {NAV_ITEMS.filter((i) => i.section === 'learn').map((item) => {
            const active = route.page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.route)}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.id === 'diagnostic' && hasActiveDiagnostic && (
                  <span className="nav-badge">Live</span>
                )}
                {item.id === 'skill-map' && weakCount > 0 && (
                  <span className="nav-badge">{weakCount}</span>
                )}
              </button>
            );
          })}

          <div className="nav-section-label">Insights</div>
          {NAV_ITEMS.filter((i) => i.section === 'insights').map((item) => {
            const active = route.page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.route)}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-student"
            onClick={() => handleNav({ page: 'profile' })}
          >
            <span className="student-avatar" aria-hidden="true">
              {initial}
            </span>
            <span className="student-meta">
              <span className="student-name" style={{ display: 'block' }}>
                {state.profile.displayName}
              </span>
              <span className="student-class" style={{ display: 'block' }}>
                Class {state.profile.selectedClass} · NCTB
              </span>
            </span>
          </button>
          <div className="sidebar-motto">Build · Innovate · Simplify</div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <div className="topbar-breadcrumb">
              <Compass size={14} aria-hidden="true" />
              <span>MathRoot</span>
              <span>/</span>
            </div>
            <div className="topbar-title">{PAGE_TITLES[route.page]}</div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="class-pill-btn"
              onClick={() => handleNav({ page: 'curriculum', classLevel: state.profile.selectedClass })}
              title="Browse your class curriculum"
            >
              Class {state.profile.selectedClass}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              title="Toggle theme"
            >
              {state.settings.theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </header>

        <main className="page-content">
          {state.storageWarning && (
            <div className="alert alert-warning" style={{ marginBottom: '1.25rem' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div style={{ flex: 1 }}>{state.storageWarning}</div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={dismissStorageWarning}
                aria-label="Dismiss storage notice"
              >
                <X size={15} />
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Quick mobile navigation">
        {[
          { id: 'dashboard', label: 'Home', icon: <LayoutDashboard size={18} /> },
          { id: 'curriculum', label: 'Learn', icon: <BookOpen size={18} /> },
          { id: 'diagnostic', label: 'Diagnose', icon: <Stethoscope size={18} /> },
          { id: 'skill-map', label: 'Map', icon: <GitBranch size={18} /> },
          { id: 'practice', label: 'Practice', icon: <Target size={18} /> },
        ].map((tab) => {
          const active = route.page === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`mobile-tab ${active ? 'active' : ''}`}
              onClick={() => handleNav({ page: tab.id as RoutePath['page'] })}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Toasts */}
      <div className="toast-container" role="region" aria-live="polite" aria-label="Notifications">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background:
                  t.kind === 'success'
                    ? '#3cb371'
                    : t.kind === 'warning'
                      ? '#e6a932'
                      : '#dc1e2e',
                flexShrink: 0,
              }}
            />
            <span style={{ flex: 1 }}>{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              style={{ background: 'transparent', border: 'none', color: '#9e9ea7', padding: 2 }}
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
