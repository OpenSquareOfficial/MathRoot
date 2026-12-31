import React, { useMemo, useState } from 'react';
import {
  GitBranch,
  Maximize2,
  Stethoscope,
  Target,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { CHAPTERS } from '../data/curriculum';
import { SKILL_BY_ID, SKILLS } from '../data/skills';
import {
  buildSkillMap,
  computeGraphLayers,
  getAllAncestors,
  getAllDescendants,
  getDirectDependents,
  validateSkillGraph,
} from '../engine/prerequisite-resolver';
import { StatusBadge } from '../components/StatusBadge';
import { formatRelativeTime, getDifficultyLabel } from '../utils/format';
import type { MasteryStatus } from '../types';

const STATUS_STYLE: Record<
  MasteryStatus,
  { fill: string; stroke: string; dot: string; text: string }
> = {
  mastered: { fill: 'var(--status-mastered-bg)', stroke: 'var(--status-mastered-dot)', dot: 'var(--status-mastered-dot)', text: 'var(--status-mastered-text)' },
  developing: { fill: 'var(--status-developing-bg)', stroke: 'var(--status-developing-dot)', dot: 'var(--status-developing-dot)', text: 'var(--status-developing-text)' },
  learning: { fill: 'var(--status-learning-bg)', stroke: 'var(--status-learning-dot)', dot: 'var(--status-learning-dot)', text: 'var(--status-learning-text)' },
  needs_improvement: { fill: 'var(--status-needs-bg)', stroke: 'var(--brand-red)', dot: 'var(--brand-red)', text: 'var(--status-needs-text)' },
  not_started: { fill: 'var(--bg-surface-subtle)', stroke: 'var(--border-default)', dot: 'var(--status-idle-dot)', text: 'var(--ink-secondary)' },
};

const NODE_W = 224;
const NODE_H = 62;
const COL_GAP = 56;
const ROW_GAP = 18;
const PAD_X = 28;
const PAD_Y = 38;

export const SkillMapPage: React.FC = () => {
  const { state, route, navigate, launchDiagnostic } = useApp();

  const initialFocus =
    route.page === 'skill-map' && route.focusSkillId && SKILL_BY_ID[route.focusSkillId]
      ? route.focusSkillId
      : 'linear-equations';

  const [selectedId, setSelectedId] = useState<string>(initialFocus);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(0.78);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');

  const skillMap = useMemo(() => buildSkillMap(SKILLS), []);
  const graphHealth = useMemo(() => validateSkillGraph(SKILLS), []);
  const layerMap = useMemo(() => computeGraphLayers(SKILLS), []);

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(SKILLS.map((s) => s.category)))],
    []
  );

  // Filter visible nodes (always keep connected context slightly faded if filtered)
  const visibleSkills = useMemo(() => {
    return SKILLS.filter((s) => {
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      if (classFilter !== 'ALL' && s.classLevel !== Number(classFilter)) return false;
      return true;
    });
  }, [categoryFilter, classFilter]);

  const visibleIds = useMemo(() => new Set(visibleSkills.map((s) => s.id)), [visibleSkills]);

  // Compute deterministic coordinates per topological layer
  const layout = useMemo(() => {
    const columns = new Map<number, typeof SKILLS>();
    for (const s of SKILLS) {
      if (!visibleIds.has(s.id)) continue;
      const layer = layerMap.get(s.id) ?? 0;
      const list = columns.get(layer) ?? [];
      list.push(s);
      columns.set(layer, list);
    }

    // Re-index non-empty layers compactly
    const sortedLayers = Array.from(columns.keys()).sort((a, b) => a - b);
    const positions = new Map<string, { x: number; y: number; colIdx: number }>();
    let maxRows = 1;

    sortedLayers.forEach((layer, colIdx) => {
      const list = (columns.get(layer) ?? []).sort(
        (a, b) => a.classLevel - b.classLevel || a.name.localeCompare(b.name)
      );
      maxRows = Math.max(maxRows, list.length);
      list.forEach((s, rowIdx) => {
        positions.set(s.id, {
          x: PAD_X + colIdx * (NODE_W + COL_GAP),
          y: PAD_Y + rowIdx * (NODE_H + ROW_GAP),
          colIdx,
        });
      });
    });

    const width = Math.max(640, PAD_X * 2 + sortedLayers.length * (NODE_W + COL_GAP) - COL_GAP);
    const height = Math.max(420, PAD_Y * 2 + maxRows * (NODE_H + ROW_GAP) - ROW_GAP);

    const edges: Array<{ from: string; to: string; x1: number; y1: number; x2: number; y2: number }> = [];
    for (const s of visibleSkills) {
      const targetPos = positions.get(s.id);
      if (!targetPos) continue;
      for (const prereqId of s.prerequisites) {
        const srcPos = positions.get(prereqId);
        if (!srcPos) continue;
        edges.push({
          from: prereqId,
          to: s.id,
          x1: srcPos.x + NODE_W,
          y1: srcPos.y + NODE_H / 2,
          x2: targetPos.x,
          y2: targetPos.y + NODE_H / 2,
        });
      }
    }

    return { positions, edges, width, height, layerCount: sortedLayers.length };
  }, [layerMap, visibleIds, visibleSkills]);

  const activeFocusId = hoveredId ?? selectedId;

  const relatedSet = useMemo(() => {
    const set = new Set<string>([activeFocusId]);
    for (const a of getAllAncestors(activeFocusId, skillMap)) {
      set.add(a.skillId);
    }
    for (const d of getAllDescendants(activeFocusId, SKILLS)) {
      set.add(d);
    }
    return set;
  }, [activeFocusId, skillMap]);

  const selectedSkill = SKILL_BY_ID[selectedId] ?? SKILLS[0];
  const selectedProg = state.skillProgress[selectedSkill.id];
  const directDependents = useMemo(() => getDirectDependents(selectedSkill.id, SKILLS), [selectedSkill.id]);
  const selectedAttempts = useMemo(
    () => state.attemptHistory.filter((a) => a.skillId === selectedSkill.id).slice(-5).reverse(),
    [selectedSkill.id, state.attemptHistory]
  );

  const relatedChapter = useMemo(
    () =>
      CHAPTERS.find((c) => c.primarySkillId === selectedSkill.id) ??
      CHAPTERS.find((c) => c.skillIds.includes(selectedSkill.id)),
    [selectedSkill.id]
  );

  const handleResetView = () => {
    setZoom(0.78);
    setCategoryFilter('ALL');
    setClassFilter('ALL');
  };

  return (
    <div className="stack-lg">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <span className="page-kicker">Signature Prerequisite Graph</span>
          <h1>Skill Dependency Map</h1>
          <p>
            Explore how mathematical foundations build into advanced Classes 6–10 concepts. Click any
            skill to highlight its full prerequisite chain and dependent topics.
          </p>
        </div>
        <div className="row-wrap">
          <span className={`badge ${graphHealth.isValid ? 'status-mastered' : 'status-needs_improvement'}`}>
            <span className="badge-dot" />
            {graphHealth.isValid ? `DAG Verified · ${SKILLS.length} Skills · 0 Cycles` : 'Graph Warning'}
          </span>
        </div>
      </div>

      {/* Status Legend */}
      <div className="row-wrap" style={{ fontSize: '0.78rem' }}>
        <StatusBadge status="not_started" />
        <StatusBadge status="needs_improvement" />
        <StatusBadge status="learning" />
        <StatusBadge status="developing" />
        <StatusBadge status="mastered" />
      </div>

      <div className="skill-map-shell">
        {/* Left: Interactive SVG DAG Canvas */}
        <div className="skill-map-viewport">
          <div className="skill-map-toolbar">
            <div className="row-wrap">
              <select
                className="select"
                style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                aria-label="Filter skill map by class"
              >
                <option value="ALL">All Classes (6–10)</option>
                {[6, 7, 8, 9, 10].map((lvl) => (
                  <option key={lvl} value={String(lvl)}>
                    Class {lvl}
                  </option>
                ))}
              </select>

              <select
                className="select"
                style={{ width: 'auto', padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter skill map by category"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="row" style={{ gap: '0.3rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={() => setZoom((z) => Math.max(0.55, +(z - 0.12).toFixed(2)))}
                aria-label="Zoom out"
              >
                <ZoomOut size={15} />
              </button>
              <span className="mono" style={{ fontSize: '0.76rem', minWidth: 42, textAlign: 'center' }}>
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-icon"
                onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.12).toFixed(2)))}
                aria-label="Zoom in"
              >
                <ZoomIn size={15} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetView}
              >
                <Maximize2 size={14} />
                Reset
              </button>
            </div>
          </div>

          <div className="skill-map-scroll">
            <svg
              width={layout.width * zoom}
              height={layout.height * zoom}
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              role="img"
              aria-label="Interactive mathematics prerequisite dependency graph"
              style={{ display: 'block', minWidth: layout.width * zoom }}
            >
              <defs>
                <marker
                  id="arrow-muted"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-default)" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--brand-red)" />
                </marker>
              </defs>

              {/* Layer Headers */}
              {Array.from({ length: layout.layerCount }).map((_, idx) => (
                <text
                  key={`layer-hdr-${idx}`}
                  x={PAD_X + idx * (NODE_W + COL_GAP) + NODE_W / 2}
                  y={20}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="var(--ink-tertiary)"
                  style={{ textTransform: 'uppercase', letterSpacing: '0.08em' }}
                >
                  Level {idx + 1}
                </text>
              ))}

              {/* Curved Prerequisite Edges */}
              {layout.edges.map((edge) => {
                const isHighlighted =
                  relatedSet.has(edge.from) && relatedSet.has(edge.to);
                const dx = Math.max(32, (edge.x2 - edge.x1) * 0.5);
                const d = `M ${edge.x1} ${edge.y1} C ${edge.x1 + dx} ${edge.y1}, ${edge.x2 - dx} ${edge.y2}, ${edge.x2 - 2} ${edge.y2}`;
                return (
                  <path
                    key={`${edge.from}->${edge.to}`}
                    d={d}
                    fill="none"
                    stroke={isHighlighted ? 'var(--brand-red)' : 'var(--border-default)'}
                    strokeWidth={isHighlighted ? 2.2 : 1.25}
                    opacity={isHighlighted ? 0.95 : 0.42}
                    markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-muted)'}
                  />
                );
              })}

              {/* Skill Nodes */}
              {visibleSkills.map((s) => {
                const pos = layout.positions.get(s.id);
                if (!pos) return null;
                const status: MasteryStatus = state.skillProgress[s.id]?.status ?? 'not_started';
                const score = state.skillProgress[s.id]?.masteryScore ?? 0;
                const st = STATUS_STYLE[status];
                const isSelected = selectedId === s.id;
                const isRelated = relatedSet.has(s.id);

                return (
                  <g
                    key={s.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    className="skill-node-group"
                    role="button"
                    tabIndex={0}
                    aria-label={`${s.name}, Class ${s.classLevel}, ${status.replace('_', ' ')}, ${score}% mastery`}
                    opacity={isRelated ? 1 : 0.36}
                    onClick={() => setSelectedId(s.id)}
                    onMouseEnter={() => setHoveredId(s.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedId(s.id);
                      }
                    }}
                  >
                    <rect
                      className="skill-node-rect"
                      width={NODE_W}
                      height={NODE_H}
                      rx={10}
                      fill={st.fill}
                      stroke={isSelected ? 'var(--brand-red)' : st.stroke}
                      strokeWidth={isSelected ? 2.5 : 1.25}
                    />
                    {/* Status dot */}
                    <circle cx={14} cy={18} r={4.5} fill={st.dot} />
                    {/* Class badge text */}
                    <text
                      x={25}
                      y={21}
                      fontSize="10"
                      fontWeight="600"
                      fill="var(--ink-tertiary)"
                    >
                      C{s.classLevel} · {score}%
                    </text>
                    {/* Title */}
                    <text
                      x={12}
                      y={42}
                      fontSize="12"
                      fontWeight="700"
                      fill="var(--ink-primary)"
                    >
                      {s.name.length > 28 ? `${s.name.slice(0, 27)}…` : s.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Inspector Side Panel */}
        <aside className="card stack-md" aria-label="Selected skill details">
          <div className="row-between" style={{ alignItems: 'flex-start', gap: '0.5rem' }}>
            <div className="row-wrap">
              <span className="badge badge-dark">Class {selectedSkill.classLevel}</span>
              <span className="badge badge-neutral">{getDifficultyLabel(selectedSkill.difficulty)}</span>
            </div>
            <StatusBadge status={selectedProg?.status ?? 'not_started'} />
          </div>

          <div className="stack-sm" style={{ gap: '0.35rem' }}>
            <h2 style={{ fontSize: '1.18rem' }}>{selectedSkill.name}</h2>
            <p style={{ fontSize: '0.84rem' }}>{selectedSkill.description}</p>
          </div>

          {/* Mastery Progress */}
          <div className="card-subtle stack-sm" style={{ gap: '0.4rem' }}>
            <div className="row-between" style={{ fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--ink-tertiary)' }}>Mastery Score</span>
              <strong className="mono">{selectedProg?.masteryScore ?? 0}%</strong>
            </div>
            <div className="progress-track thick">
              <div
                className={`progress-fill ${
                  selectedProg?.status === 'needs_improvement'
                    ? 'red'
                    : selectedProg?.status === 'mastered'
                      ? 'green'
                      : ''
                }`}
                style={{ width: `${selectedProg?.masteryScore ?? 0}%` }}
              />
            </div>
            <div className="row-between" style={{ fontSize: '0.74rem', color: 'var(--ink-tertiary)' }}>
              <span>Attempts: {selectedProg?.attempts ?? 0}</span>
              <span>Streak: {selectedProg?.currentStreak ?? 0}</span>
              <span>Last: {formatRelativeTime(selectedProg?.lastPracticedAt ?? null)}</span>
            </div>
          </div>

          {/* Direct Actions */}
          <div className="stack-sm">
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => navigate({ page: 'practice', skillId: selectedSkill.id })}
            >
              <Target size={15} />
              Practice This Skill
            </button>
            {relatedChapter && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%' }}
                onClick={() => launchDiagnostic(relatedChapter.id)}
              >
                <Stethoscope size={15} />
                Run Diagnostic
              </button>
            )}
          </div>

          <hr className="divider" />

          {/* Prerequisites */}
          <div className="stack-sm">
            <div className="row" style={{ gap: '0.4rem' }}>
              <GitBranch size={14} />
              <h3 style={{ fontSize: '0.86rem' }}>
                Prerequisites ({selectedSkill.prerequisites.length})
              </h3>
            </div>
            {selectedSkill.prerequisites.length === 0 ? (
              <p style={{ fontSize: '0.8rem' }}>Foundational root skill — no prerequisites required.</p>
            ) : (
              <div className="row-wrap">
                {selectedSkill.prerequisites.map((pid) => {
                  const p = SKILL_BY_ID[pid];
                  return (
                    <button
                      key={pid}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedId(pid)}
                    >
                      {p?.name ?? pid}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dependent Skills */}
          <div className="stack-sm">
            <h3 style={{ fontSize: '0.86rem' }}>
              Unlocks / Dependent Skills ({directDependents.length})
            </h3>
            {directDependents.length === 0 ? (
              <p style={{ fontSize: '0.8rem' }}>Terminal SSC-level concept in the current graph.</p>
            ) : (
              <div className="row-wrap">
                {directDependents.map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ border: '1px solid var(--border-subtle)' }}
                    onClick={() => setSelectedId(dep.id)}
                  >
                    {dep.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Practice History for Selected Skill */}
          {selectedAttempts.length > 0 && (
            <div className="stack-sm">
              <h3 style={{ fontSize: '0.86rem' }}>Recent Attempts</h3>
              <div className="stack-sm" style={{ gap: '0.35rem' }}>
                {selectedAttempts.map((att) => (
                  <div
                    key={att.id}
                    className="row-between"
                    style={{ fontSize: '0.78rem', padding: '0.25rem 0', borderBottom: '1px solid var(--border-subtle)' }}
                  >
                    <span>
                      {att.mode === 'diagnostic' ? 'Diagnostic' : att.mode === 'return_attempt' ? 'Return' : 'Practice'}
                      {' · '}
                      <span style={{ color: 'var(--ink-tertiary)' }}>{formatRelativeTime(att.timestamp)}</span>
                    </span>
                    <strong
                      style={{
                        color: att.isCorrect ? 'var(--status-mastered-text)' : 'var(--brand-red-text)',
                      }}
                    >
                      {att.isCorrect ? 'Correct' : 'Missed'}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
