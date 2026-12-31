import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Play,
  Stethoscope,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { CHAPTERS } from '../data/curriculum';
import { SKILL_BY_ID } from '../data/skills';
import { computeChapterProgress, computeStudentAnalytics } from '../utils/analytics';
import { formatRelativeTime } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';

export const DashboardPage: React.FC = () => {
  const { state, navigate, launchDiagnostic } = useApp();

  const analytics = useMemo(() => computeStudentAnalytics(state), [state]);

  const classChapters = useMemo(
    () => CHAPTERS.filter((c) => c.classLevel === state.profile.selectedClass),
    [state.profile.selectedClass]
  );

  const recentAttempts = useMemo(
    () => [...state.attemptHistory].reverse().slice(0, 6),
    [state.attemptHistory]
  );

  const handleContinue = () => {
    if (
      state.activeDiagnostic &&
      state.activeDiagnostic.phase !== 'resolved' &&
      state.activeDiagnostic.phase !== 'unable_to_diagnose'
    ) {
      navigate({ page: 'diagnostic', chapterId: state.activeDiagnostic.chapterId });
      return;
    }
    if (analytics.weakSkills.length > 0) {
      navigate({ page: 'practice', skillId: analytics.weakSkills[0].skill.id });
      return;
    }
    const targetChapter =
      classChapters.find((ch) => computeChapterProgress(ch, state.skillProgress).percent < 85) ??
      classChapters[0] ??
      CHAPTERS[0];
    if (targetChapter) {
      launchDiagnostic(targetChapter.id);
    }
  };

  return (
    <div className="stack-lg">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <span className="page-kicker">Open Square · Diagnostic Learning</span>
          <h1>Welcome back, {state.profile.displayName}</h1>
          <p>
            Class {state.profile.selectedClass} NCTB Mathematics. Don&apos;t just check what went wrong —
            discover the underlying skill gap and fix it at the root.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary" onClick={() => navigate({ page: 'skill-map' })}>
            <GitBranch size={16} />
            Explore Skill Map
          </button>
          <button type="button" className="btn btn-primary" onClick={handleContinue}>
            <Play size={15} />
            Continue Learning
          </button>
        </div>
      </div>

      {/* Primary KPI Row (100% real state) */}
      <section className="grid-stats" aria-label="Learning statistics">
        <div className="stat-card">
          <div className="stat-label">
            <span>Questions Attempted</span>
            <BookOpen size={15} />
          </div>
          <div className="stat-value">{analytics.totalAttempts}</div>
          <div className="stat-meta">
            {analytics.totalAttempts === 0
              ? 'Start a diagnostic to begin'
              : `${analytics.totalCorrect} answered correctly`}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Accuracy Rate</span>
            <TrendingUp size={15} />
          </div>
          <div className="stat-value">
            {analytics.totalAttempts > 0 ? `${analytics.overallAccuracy}%` : '—'}
          </div>
          <div className="stat-meta">
            {analytics.totalAttempts > 0
              ? `Across ${analytics.totalAttempts} recorded answers`
              : 'No answers recorded yet'}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Skills Mastered</span>
            <Award size={15} />
          </div>
          <div className="stat-value">
            {analytics.skillsMastered}
            <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--ink-tertiary)' }}>
              {' '}/ {analytics.totalSkills}
            </span>
          </div>
          <div className="stat-meta">
            Class {state.profile.selectedClass}: {analytics.classMasteredCount}/{analytics.classSkillsCount} mastered
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>Needs Improvement</span>
            <AlertCircle size={15} color={analytics.skillsNeedsImprovement > 0 ? 'var(--brand-red)' : undefined} />
          </div>
          <div
            className="stat-value"
            style={{ color: analytics.skillsNeedsImprovement > 0 ? 'var(--brand-red-text)' : undefined }}
          >
            {analytics.skillsNeedsImprovement}
          </div>
          <div className="stat-meta">
            {analytics.skillsNeedsImprovement > 0
              ? 'Flagged prerequisite or chapter gaps'
              : 'No active knowledge gaps flagged'}
          </div>
        </div>
      </section>

      {/* Main Split */}
      <div className="grid-dashboard-main">
        {/* Left: Flagship Feature Card + Recommendations */}
        <div className="stack-md">
          {/* Dark Open Square Signature Card */}
          <div className="card-dark stack-md">
            <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
              <span
                className="badge"
                style={{
                  background: 'rgba(220, 30, 46, 0.2)',
                  color: '#ff8a93',
                  borderColor: 'rgba(220, 30, 46, 0.4)',
                }}
              >
                Signature Root-Cause Engine
              </span>
              <span className="mono" style={{ fontSize: '0.82rem', color: '#a1a1aa' }}>
                3x − 4 = 11
              </span>
            </div>
            <div className="stack-sm">
              <h2 style={{ fontSize: '1.28rem' }}>
                Test your understanding with Prerequisite Diagnosis
              </h2>
              <p style={{ fontSize: '0.89rem', maxWidth: '58ch' }}>
                When you miss a chapter question like <span className="math-expr" style={{ color: '#fff' }}>3x − 4 = 11</span>,
                MathRoot verifies whether it was a careless slip, then investigates prerequisite skills
                (equality, algebraic expressions, negative integers) to pinpoint the exact root gap.
              </p>
            </div>
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => launchDiagnostic('c8-ch4-linear-equations', 'le-flagship-1')}
              >
                <Stethoscope size={16} />
                Try Linear Equations Diagnostic
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#1e1e22', color: '#ffffff', borderColor: '#323238' }}
                onClick={() => navigate({ page: 'curriculum', classLevel: state.profile.selectedClass })}
              >
                Browse Class {state.profile.selectedClass} Chapters
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          {/* Recommendations */}
          <div className="card stack-md">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div>
                <h2 className="card-title">Recommended Next Steps</h2>
                <p className="card-subtitle">Generated from your real skill progress and diagnostics</p>
              </div>
            </div>

            <div className="stack-sm">
              {analytics.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="card-subtle row-between"
                  style={{ flexWrap: 'wrap', gap: '0.75rem' }}
                >
                  <div className="stack-sm" style={{ gap: '0.2rem', flex: 1, minWidth: 200 }}>
                    <div className="row" style={{ gap: '0.45rem' }}>
                      {rec.type === 'fix_gap' && (
                        <AlertCircle size={15} color="var(--brand-red)" />
                      )}
                      {rec.type === 'resume_diagnostic' && (
                        <Stethoscope size={15} color="var(--brand-red)" />
                      )}
                      {rec.type === 'recommended_chapter' && (
                        <BookOpen size={15} />
                      )}
                      {rec.type === 'practice_skill' && (
                        <Target size={15} />
                      )}
                      <strong style={{ fontSize: '0.92rem' }}>{rec.title}</strong>
                    </div>
                    <p style={{ fontSize: '0.82rem' }}>{rec.description}</p>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      rec.type === 'fix_gap' || rec.type === 'resume_diagnostic'
                        ? 'btn-primary'
                        : 'btn-secondary'
                    }`}
                    onClick={() => {
                      if (rec.type === 'resume_diagnostic' && rec.chapterId) {
                        navigate({ page: 'diagnostic', chapterId: rec.chapterId });
                      } else if (rec.chapterId) {
                        launchDiagnostic(rec.chapterId);
                      } else if (rec.skillId) {
                        navigate({ page: 'practice', skillId: rec.skillId });
                      }
                    }}
                  >
                    {rec.ctaLabel}
                    <ArrowRight size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Class Progress + Recent Activity */}
        <div className="stack-md">
          <div className="card stack-md">
            <div className="row-between">
              <div>
                <h2 className="card-title">Class {state.profile.selectedClass} Progress</h2>
                <p className="card-subtitle">
                  {analytics.classMasteryPercent}% average mastery across {analytics.classSkillsCount} skills
                </p>
              </div>
              <span className="mono" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                {analytics.classMasteryPercent}%
              </span>
            </div>
            <div className="progress-track thick">
              <div
                className="progress-fill red"
                style={{ width: `${analytics.classMasteryPercent}%` }}
              />
            </div>

            <div className="stack-sm">
              {classChapters.slice(0, 4).map((ch) => {
                const cp = computeChapterProgress(ch, state.skillProgress);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => launchDiagnostic(ch.id)}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.65rem 0.8rem',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                    }}
                    className="card-interactive"
                  >
                    <div className="row-between">
                      <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                        {ch.number}. {ch.title}
                      </span>
                      <span className="mono" style={{ fontSize: '0.77rem', color: 'var(--ink-tertiary)' }}>
                        {cp.percent}%
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${cp.needsImprovement ? 'red' : cp.percent >= 85 ? 'green' : ''}`}
                        style={{ width: `${cp.percent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card stack-md">
            <div className="row-between">
              <h2 className="card-title">Recent Activity</h2>
              {recentAttempts.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => navigate({ page: 'analytics' })}
                >
                  View All
                </button>
              )}
            </div>

            {recentAttempts.length === 0 ? (
              <div className="empty-state" style={{ padding: '1.5rem 1rem' }}>
                <p style={{ fontSize: '0.85rem' }}>
                  No questions answered yet. Launch a diagnostic or practice session to track your real progress.
                </p>
              </div>
            ) : (
              <div className="stack-sm">
                {recentAttempts.map((att) => {
                  const sk = SKILL_BY_ID[att.skillId];
                  return (
                    <div
                      key={att.id}
                      className="row-between"
                      style={{
                        padding: '0.45rem 0',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div className="row" style={{ minWidth: 0 }}>
                        {att.isCorrect ? (
                          <CheckCircle2 size={16} color="var(--status-mastered-dot)" style={{ flexShrink: 0 }} />
                        ) : (
                          <AlertCircle size={16} color="var(--brand-red)" style={{ flexShrink: 0 }} />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {sk?.name ?? att.skillId}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--ink-tertiary)' }}>
                            {att.mode === 'diagnostic'
                              ? 'Diagnostic'
                              : att.mode === 'return_attempt'
                                ? 'Return Attempt'
                                : 'Practice'}{' '}
                            · {formatRelativeTime(att.timestamp)}
                          </div>
                        </div>
                      </div>
                      <StatusBadge
                        status={state.skillProgress[att.skillId]?.status ?? 'learning'}
                        label={att.isCorrect ? 'Correct' : 'Missed'}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
