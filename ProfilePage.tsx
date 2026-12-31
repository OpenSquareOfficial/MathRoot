import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  Info,
  Monitor,
  Moon,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { CLASS_LEVELS } from '../data/curriculum';
import {
  exportStateAsJson,
  importStateFromJson,
} from '../services/storage';
import type { ThemeMode } from '../types';

export const ProfilePage: React.FC = () => {
  const {
    state,
    updateProfile,
    updateSettings,
    replaceState,
    resetAllProgress,
    pushToast,
  } = useApp();

  const [nameDraft, setNameDraft] = useState(state.profile.displayName);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) {
      pushToast('Please enter a non-empty display name.', 'warning');
      return;
    }
    updateProfile({ displayName: cleaned });
    pushToast('Profile name updated.', 'success');
  };

  const handleExport = () => {
    const json = exportStateAsJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mathroot-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Backup JSON downloaded.', 'success');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importStateFromJson(String(reader.result ?? ''));
      if (!res.ok || !res.state) {
        pushToast(res.error ?? 'Could not import backup file.', 'warning');
      } else {
        replaceState(res.state);
        setNameDraft(res.state.profile.displayName);
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const themeOptions: Array<{ mode: ThemeMode; label: string; icon: React.ReactNode }> = [
    { mode: 'light', label: 'Light', icon: <Sun size={15} /> },
    { mode: 'dark', label: 'Dark', icon: <Moon size={15} /> },
    { mode: 'system', label: 'System', icon: <Monitor size={15} /> },
  ];

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <span className="page-kicker">Open Square Account Preferences</span>
          <h1>Profile &amp; Settings</h1>
          <p>
            Customize your display name, class level, theme, learning preferences, and local data
            backups.
          </p>
        </div>
      </div>

      {/* Honest Local Storage Notice */}
      <div className="alert alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.84rem' }}>
          <strong>Local Storage Mode:</strong> All progress, diagnostics, and settings are stored
          locally in this browser via versioned <span className="mono">localStorage</span>. Data is
          not synchronized across devices yet — use Export Backup below to transfer or preserve your
          progress.
        </div>
      </div>

      <div className="grid-2">
        {/* Profile Card */}
        <section className="card stack-md">
          <h2>Student Profile</h2>
          <form onSubmit={handleSaveName} className="stack-md">
            <div className="field">
              <label htmlFor="profile-name" className="field-label">
                Display Name
              </label>
              <div className="row" style={{ gap: '0.5rem' }}>
                <input
                  id="profile-name"
                  type="text"
                  className="input"
                  maxLength={48}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                />
                <button type="submit" className="btn btn-dark">
                  Save
                </button>
              </div>
            </div>
          </form>

          <div className="field">
            <span className="field-label">Class Level (Bangladesh NCTB)</span>
            <div className="row-wrap">
              {CLASS_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`btn btn-sm ${
                    state.profile.selectedClass === lvl ? 'btn-primary' : 'btn-secondary'
                  }`}
                  onClick={() => {
                    updateProfile({ selectedClass: lvl });
                    pushToast(`Switched active class to Class ${lvl}.`, 'info');
                  }}
                >
                  Class {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="daily-goal" className="field-label">
              Daily Study Goal ({state.profile.dailyGoalMinutes} min/day)
            </label>
            <input
              id="daily-goal"
              type="range"
              min={10}
              max={90}
              step={5}
              value={state.profile.dailyGoalMinutes}
              onChange={(e) => updateProfile({ dailyGoalMinutes: Number(e.target.value) })}
              style={{ accentColor: 'var(--brand-red)' }}
            />
          </div>
        </section>

        {/* Appearance & Preferences */}
        <section className="card stack-md">
          <h2>Learning &amp; Appearance</h2>

          <div className="field">
            <span className="field-label">Theme</span>
            <div className="tabs">
              {themeOptions.map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  className={`tab-btn row ${state.settings.theme === opt.mode ? 'active' : ''}`}
                  style={{ gap: '0.35rem' }}
                  onClick={() => updateSettings({ theme: opt.mode })}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <hr className="divider" />

          <div className="row-between">
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Subtle Sound Effects</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-tertiary)' }}>
                Play soft audio tones on correct and completed checks.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.soundEnabled}
              aria-label="Toggle sound effects"
              className={`switch ${state.settings.soundEnabled ? 'on' : ''}`}
              onClick={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="row-between">
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Expand Worked Examples</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-tertiary)' }}>
                Open concept explanations automatically when starting practice.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.showWorkedExamplesByDefault}
              aria-label="Toggle worked examples default"
              className={`switch ${state.settings.showWorkedExamplesByDefault ? 'on' : ''}`}
              onClick={() =>
                updateSettings({
                  showWorkedExamplesByDefault: !state.settings.showWorkedExamplesByDefault,
                })
              }
            >
              <span className="switch-thumb" />
            </button>
          </div>

          <div className="row-between">
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Reduced Motion</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-tertiary)' }}>
                Minimize UI transitions across cards and progress bars.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.reducedMotion}
              aria-label="Toggle reduced motion"
              className={`switch ${state.settings.reducedMotion ? 'on' : ''}`}
              onClick={() => updateSettings({ reducedMotion: !state.settings.reducedMotion })}
            >
              <span className="switch-thumb" />
            </button>
          </div>
        </section>
      </div>

      {/* Data Management */}
      <section className="card stack-md">
        <div>
          <h2>Progress Data Management</h2>
          <p className="card-subtitle">
            Export a JSON snapshot of your learning data, restore a backup, or reset locally.
          </p>
        </div>

        <div className="row-wrap">
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={15} />
            Export Backup (JSON)
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
          <button
            type="button"
            className="btn btn-danger-outline"
            onClick={() => setConfirmResetOpen(true)}
            style={{ marginLeft: 'auto' }}
          >
            <Trash2 size={15} />
            Reset All Progress
          </button>
        </div>
      </section>

      {/* Confirmation Modal */}
      {confirmResetOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="modal-card stack-md">
            <div className="row" style={{ gap: '0.6rem' }}>
              <AlertTriangle size={22} color="var(--brand-red)" />
              <h2 id="reset-title">Reset all progress?</h2>
            </div>
            <p style={{ fontSize: '0.88rem' }}>
              This permanently clears your local skill mastery, diagnostic investigations, and attempt
              history in this browser. Consider exporting a JSON backup first.
            </p>
            <div className="row" style={{ justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmResetOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  resetAllProgress();
                  setConfirmResetOpen(false);
                }}
              >
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
