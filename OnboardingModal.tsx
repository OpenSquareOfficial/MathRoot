import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { CLASS_LEVELS } from '../data/curriculum';
import { useApp } from '../app/AppContext';
import type { ClassLevel } from '../types';

export const OnboardingModal: React.FC = () => {
  const { state, completeOnboarding } = useApp();
  const [name, setName] = useState(state.profile.displayName === 'Student' ? '' : state.profile.displayName);
  const [selectedClass, setSelectedClass] = useState<ClassLevel>(state.profile.selectedClass);

  if (state.profile.onboarded) return null;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    completeOnboarding(name.trim() || 'Student', selectedClass);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="modal-card stack-lg">
        <div className="stack-sm">
          <div className="row" style={{ gap: '0.65rem' }}>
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
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem' }}>
                MathRoot
              </div>
              <div style={{ fontSize: '0.68rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-tertiary)' }}>
                By Open Square
              </div>
            </div>
          </div>
          <h1 id="onboarding-title" style={{ fontSize: '1.5rem', marginTop: '0.6rem' }}>
            Find out why you miss a problem — and fix the root cause.
          </h1>
          <p style={{ fontSize: '0.9rem' }}>
            Select your class to tailor your NCTB mathematics curriculum and diagnostic starting points.
            Your progress is saved locally in this browser.
          </p>
        </div>

        <form onSubmit={handleStart} className="stack-md">
          <div className="field">
            <label htmlFor="onboard-name" className="field-label">
              Your name (optional)
            </label>
            <input
              id="onboard-name"
              type="text"
              className="input"
              maxLength={40}
              placeholder="e.g. Rafiq, Nusrat, Tanvir"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field">
            <span className="field-label">Select your class</span>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                gap: '0.5rem',
              }}
            >
              {CLASS_LEVELS.map((lvl) => {
                const active = selectedClass === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedClass(lvl)}
                    className={`btn ${active ? 'btn-dark' : 'btn-secondary'}`}
                    style={{
                      flexDirection: 'column',
                      padding: '0.7rem 0.35rem',
                      gap: '0.15rem',
                      borderColor: active ? 'var(--brand-red)' : undefined,
                    }}
                  >
                    <span style={{ fontSize: '0.68rem', opacity: 0.72, fontWeight: 500 }}>Class</span>
                    <span style={{ fontSize: '1.15rem', fontFamily: 'var(--font-display)' }}>
                      {lvl}
                    </span>
                    {active && <Check size={12} color="var(--brand-red)" />}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            Enter MathRoot
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};
