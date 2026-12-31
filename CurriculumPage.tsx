import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Clock,
  Info,
  Search,
  Stethoscope,
  Target,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { CHAPTERS, CLASS_LEVELS } from '../data/curriculum';
import { SKILL_BY_ID } from '../data/skills';
import { computeChapterProgress } from '../utils/analytics';
import { getDifficultyLabel } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';
import type { ClassLevel } from '../types';

export const CurriculumPage: React.FC = () => {
  const { state, route, navigate, launchDiagnostic } = useApp();

  const initialClass: ClassLevel =
    route.page === 'curriculum' && route.classLevel
      ? route.classLevel
      : state.profile.selectedClass;

  const [selectedClass, setSelectedClass] = useState<ClassLevel>(initialClass);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const classChapters = useMemo(
    () => CHAPTERS.filter((c) => c.classLevel === selectedClass),
    [selectedClass]
  );

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(classChapters.map((c) => c.category)))],
    [classChapters]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return classChapters.filter((ch) => {
      if (categoryFilter !== 'ALL' && ch.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.description.toLowerCase().includes(q) ||
        ch.category.toLowerCase().includes(q)
      );
    });
  }, [classChapters, categoryFilter, search]);

  const handleClassSwitch = (lvl: ClassLevel) => {
    setSelectedClass(lvl);
    setCategoryFilter('ALL');
    navigate({ page: 'curriculum', classLevel: lvl });
  };

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <span className="page-kicker">Bangladesh National Curriculum (NCTB)</span>
          <h1>Curriculum Explorer</h1>
          <p>
            Browse mathematics chapters across Classes 6–10. Launch a diagnostic test to uncover
            prerequisite gaps before diving into practice.
          </p>
        </div>
      </div>

      {/* Honest Curriculum Review Notice */}
      <div className="alert alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: '0.84rem' }}>
          <strong>Curriculum Alignment Note:</strong> Topics follow core Bangladesh NCTB mathematics
          strands for Classes 6–10. Exact chapter numbers are tagged{' '}
          <span className="mono">review-required</span> so curriculum editors can verify them
          against the latest official textbook edition.
        </div>
      </div>

      {/* Controls Bar */}
      <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.85rem' }}>
        <div className="tabs" role="tablist" aria-label="Select class level">
          {CLASS_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              role="tab"
              aria-selected={selectedClass === lvl}
              className={`tab-btn ${selectedClass === lvl ? 'active-red' : ''}`}
              onClick={() => handleClassSwitch(lvl)}
            >
              Class {lvl}
            </button>
          ))}
        </div>

        <div className="row-wrap" style={{ flex: 1, justifyContent: 'flex-end', minWidth: 240 }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 300 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-tertiary)',
                pointerEvents: 'none',
              }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2.1rem' }}
              placeholder="Search chapters..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search chapters"
            />
          </div>
          <select
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by topic category"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Strands' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chapters Grid */}
      {filtered.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon">
            <BookOpen size={22} />
          </div>
          <h3>No matching chapters</h3>
          <p>Try clearing your search term or switching strands.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setCategoryFilter('ALL');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {filtered.map((ch) => {
            const cp = computeChapterProgress(ch, state.skillProgress);
            const primarySkill = SKILL_BY_ID[ch.primarySkillId];
            const status =
              cp.needsImprovement
                ? 'needs_improvement'
                : cp.mastered === cp.total && cp.total > 0
                  ? 'mastered'
                  : cp.percent >= 62
                    ? 'developing'
                    : cp.percent > 0
                      ? 'learning'
                      : 'not_started';

            const isFlagship = ch.id === 'c8-ch4-linear-equations';

            return (
              <article
                key={ch.id}
                className="card card-interactive stack-md"
                style={{
                  borderColor: isFlagship ? 'var(--brand-red-border)' : undefined,
                }}
              >
                <div className="row-between" style={{ alignItems: 'flex-start', gap: '0.6rem' }}>
                  <div className="row-wrap">
                    <span className="badge badge-dark">Ch {ch.number}</span>
                    <span className="badge badge-neutral">{ch.category}</span>
                    {isFlagship && <span className="badge badge-red">Flagship Demo</span>}
                  </div>
                  <StatusBadge status={status} />
                </div>

                <div className="stack-sm" style={{ gap: '0.35rem' }}>
                  <h3>{ch.title}</h3>
                  <p style={{ fontSize: '0.86rem' }}>{ch.description}</p>
                </div>

                {/* Chapter Metadata */}
                <div className="row-wrap" style={{ fontSize: '0.78rem', color: 'var(--ink-tertiary)' }}>
                  <span>{getDifficultyLabel(ch.difficulty)}</span>
                  <span>·</span>
                  <span className="row" style={{ gap: '0.25rem' }}>
                    <Clock size={13} /> ~{ch.estimatedMinutes} min
                  </span>
                  <span>·</span>
                  <span>
                    {ch.skillIds.length} skill{ch.skillIds.length > 1 ? 's' : ''}
                  </span>
                  {primarySkill && primarySkill.prerequisites.length > 0 && (
                    <>
                      <span>·</span>
                      <span>{primarySkill.prerequisites.length} prerequisites</span>
                    </>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="stack-sm" style={{ gap: '0.3rem' }}>
                  <div className="row-between" style={{ fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--ink-tertiary)' }}>Chapter Mastery</span>
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {cp.percent}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${
                        cp.needsImprovement ? 'red' : cp.percent >= 85 ? 'green' : ''
                      }`}
                      style={{ width: `${cp.percent}%` }}
                    />
                  </div>
                </div>

                {ch.reviewNote && (
                  <div className="row" style={{ fontSize: '0.75rem', color: 'var(--ink-tertiary)', gap: '0.35rem' }}>
                    <AlertCircle size={13} style={{ flexShrink: 0 }} />
                    <span>{ch.reviewNote}</span>
                  </div>
                )}

                {/* Actions */}
                <div className="row-wrap" style={{ marginTop: 'auto', paddingTop: '0.25rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => launchDiagnostic(ch.id)}
                  >
                    <Stethoscope size={14} />
                    Start Diagnostic
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate({ page: 'practice', skillId: ch.primarySkillId })}
                  >
                    <Target size={14} />
                    Practice Directly
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigate({ page: 'skill-map', focusSkillId: ch.primarySkillId })}
                  >
                    Skill Graph
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
