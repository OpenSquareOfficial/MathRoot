import React, { useMemo } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  CheckCircle2,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { CHAPTERS } from '../data/curriculum';
import { SKILL_BY_ID } from '../data/skills';
import { computeStudentAnalytics } from '../utils/analytics';
import { formatShortDate } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';

export const AnalyticsPage: React.FC = () => {
  const { state, navigate, launchDiagnostic } = useApp();
  const analytics = useMemo(() => computeStudentAnalytics(state), [state]);

  const hasData = analytics.totalAttempts > 0;

  // Build SVG polyline points for accuracy trend
  const trendW = 540;
  const trendH = 190;
  const padL = 36;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const innerW = trendW - padL - padR;
  const innerH = trendH - padT - padB;

  const trendPoints = analytics.accuracyTrend.map((b, i, arr) => {
    const x =
      arr.length === 1
        ? padL + innerW / 2
        : padL + (i / (arr.length - 1)) * innerW;
    const y = padT + innerH - (b.accuracy / 100) * innerH;
    return { ...b, x, y };
  });

  const polyline = trendPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <span className="page-kicker">Evidence-Based Progress</span>
          <h1>Progress &amp; Analytics</h1>
          <p>
            Every metric below is calculated directly from your real attempts, diagnostic
            investigations, and mastery verification results.
          </p>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid-stats">
        <div className="stat-card">
          <div className="stat-label">
            <span>Overall Mastery</span>
            <Award size={15} />
          </div>
          <div className="stat-value">{analytics.overallMasteryPercent}%</div>
          <div className="stat-meta">Across {analytics.totalSkills} curriculum skills</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            <span>Overall Accuracy</span>
            <TrendingUp size={15} />
          </div>
          <div className="stat-value">{hasData ? `${analytics.overallAccuracy}%` : '—'}</div>
          <div className="stat-meta">
            {analytics.totalCorrect} / {analytics.totalAttempts} correct
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            <span>Diagnostics Completed</span>
            <CheckCircle2 size={15} />
          </div>
          <div className="stat-value">{state.diagnosticHistory.length}</div>
          <div className="stat-meta">
            {state.diagnosticHistory.filter((d) => d.outcome === 'gap_resolved').length} root gaps resolved
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">
            <span>Active Weak Areas</span>
            <AlertCircle size={15} color={analytics.skillsNeedsImprovement > 0 ? 'var(--brand-red)' : undefined} />
          </div>
          <div className="stat-value">{analytics.skillsNeedsImprovement}</div>
          <div className="stat-meta">
            {analytics.skillsDeveloping} developing · {analytics.skillsMastered} mastered
          </div>
        </div>
      </div>

      {!hasData ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <BarChart3 size={24} />
          </div>
          <h2>No learning analytics yet</h2>
          <p style={{ maxWidth: '48ch' }}>
            MathRoot never displays fake placeholder statistics. Complete a diagnostic test or
            practice a few questions to see your accuracy trend, category mastery, and weak areas.
          </p>
          <div className="row-wrap" style={{ marginTop: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => launchDiagnostic('c8-ch4-linear-equations', 'le-flagship-1')}
            >
              Start Linear Equations Diagnostic
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate({ page: 'curriculum' })}
            >
              Explore Curriculum
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid-2">
            {/* Accuracy Trend SVG Chart */}
            <div className="card stack-md">
              <div>
                <h2 className="card-title">Accuracy Trend</h2>
                <p className="card-subtitle">Chronological percentage of correct answers</p>
              </div>
              <div style={{ width: '100%', overflowX: 'auto' }}>
                <svg
                  viewBox={`0 0 ${trendW} ${trendH}`}
                  style={{ width: '100%', minWidth: 320, height: 'auto', display: 'block' }}
                  role="img"
                  aria-label="Accuracy trend line chart"
                >
                  {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padT + innerH - (tick / 100) * innerH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          y1={y}
                          x2={trendW - padR}
                          y2={y}
                          stroke="var(--border-subtle)"
                          strokeDasharray={tick === 0 ? undefined : '4 4'}
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="var(--ink-tertiary)"
                        >
                          {tick}%
                        </text>
                      </g>
                    );
                  })}

                  {trendPoints.length > 1 && (
                    <polyline
                      points={polyline}
                      fill="none"
                      stroke="var(--brand-red)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}

                  {trendPoints.map((pt, i) => (
                    <g key={i}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={4.5}
                        fill="var(--bg-surface)"
                        stroke="var(--brand-red)"
                        strokeWidth="2.2"
                      />
                      <text
                        x={pt.x}
                        y={trendH - 8}
                        textAnchor="middle"
                        fontSize="10"
                        fill="var(--ink-tertiary)"
                      >
                        {pt.label}
                      </text>
                      <title>
                        {pt.label}: {pt.accuracy}% ({pt.correct}/{pt.attempts})
                      </title>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* Category Mastery Bars */}
            <div className="card stack-md">
              <div>
                <h2 className="card-title">Mastery by Mathematics Strand</h2>
                <p className="card-subtitle">Average mastery score across skills in each category</p>
              </div>
              <div className="stack-sm">
                {analytics.categoryStats.map((cat) => (
                  <div key={cat.category} className="stack-sm" style={{ gap: '0.25rem' }}>
                    <div className="row-between" style={{ fontSize: '0.83rem' }}>
                      <span style={{ fontWeight: 600 }}>{cat.category}</span>
                      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-tertiary)' }}>
                        {cat.avgMastery}% · {cat.masteredCount}/{cat.skillCount} mastered
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className={`progress-fill ${cat.avgMastery >= 80 ? 'green' : cat.avgMastery > 0 ? 'red' : ''}`}
                        style={{ width: `${cat.avgMastery}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Strong / Weak / Recently Improved */}
          <div className="grid-3">
            <div className="card stack-sm">
              <h3 style={{ fontSize: '0.96rem' }}>Strong Areas</h3>
              {analytics.strongSkills.length === 0 ? (
                <p style={{ fontSize: '0.83rem' }}>Keep practicing to build verified strengths (≥ 70% mastery).</p>
              ) : (
                analytics.strongSkills.map((item) => (
                  <div key={item.skill.id} className="row-between" style={{ fontSize: '0.84rem' }}>
                    <span>{item.skill.name}</span>
                    <span className="mono" style={{ fontWeight: 700, color: 'var(--status-mastered-text)' }}>
                      {item.progress.masteryScore}%
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="card stack-sm">
              <h3 style={{ fontSize: '0.96rem' }}>Weak Areas</h3>
              {analytics.weakSkills.length === 0 ? (
                <p style={{ fontSize: '0.83rem' }}>No skills are currently flagged as needing improvement.</p>
              ) : (
                analytics.weakSkills.map((item) => (
                  <div key={item.skill.id} className="row-between" style={{ gap: '0.5rem', fontSize: '0.84rem' }}>
                    <span>{item.skill.name}</span>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => navigate({ page: 'practice', skillId: item.skill.id })}
                    >
                      <Target size={12} /> Fix
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="card stack-sm">
              <h3 style={{ fontSize: '0.96rem' }}>Recently Improved</h3>
              {analytics.recentlyImproved.length === 0 ? (
                <p style={{ fontSize: '0.83rem' }}>Resolve a diagnosed gap through practice to see it celebrated here.</p>
              ) : (
                analytics.recentlyImproved.map((item) => (
                  <div key={item.skill.id} className="row-between" style={{ fontSize: '0.84rem' }}>
                    <span>{item.skill.name}</span>
                    <StatusBadge status={item.progress.status} />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Diagnostic History Table */}
          <div className="card stack-md">
            <div>
              <h2 className="card-title">Diagnostic Investigation History</h2>
              <p className="card-subtitle">Past root-cause sessions and outcomes</p>
            </div>
            {state.diagnosticHistory.length === 0 ? (
              <p style={{ fontSize: '0.84rem' }}>No diagnostic sessions completed yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Chapter</th>
                      <th>Diagnosed Focus</th>
                      <th>Type</th>
                      <th>Outcome</th>
                      <th>Questions</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.diagnosticHistory.slice(0, 15).map((entry) => {
                      const ch = CHAPTERS.find((c) => c.id === entry.chapterId);
                      const diagSk = entry.diagnosedSkillId
                        ? SKILL_BY_ID[entry.diagnosedSkillId]
                        : undefined;
                      return (
                        <tr key={entry.id}>
                          <td style={{ fontWeight: 600 }}>{ch?.title ?? entry.chapterId}</td>
                          <td>{diagSk?.name ?? '—'}</td>
                          <td style={{ textTransform: 'capitalize' }}>
                            {entry.mistakeType.replace('_', ' ')}
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                entry.outcome === 'gap_resolved' || entry.outcome === 'mastered_directly'
                                  ? 'status-mastered'
                                  : entry.outcome === 'gap_identified'
                                    ? 'status-needs_improvement'
                                    : 'status-learning'
                              }`}
                            >
                              {entry.outcome.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="mono">{entry.questionsAskedCount}</td>
                          <td style={{ color: 'var(--ink-tertiary)', whiteSpace: 'nowrap' }}>
                            {formatShortDate(entry.completedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
