import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
  GitBranch,
  RotateCcw,
  Target,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { getQuestionsForSkill } from '../data/questions';
import { SKILL_BY_ID, SKILLS } from '../data/skills';
import {
  MASTERY_STREAK_TARGET,
  getRecommendedDifficulty,
  isPracticeChallengeComplete,
} from '../engine/mastery-engine';
import { QuestionCard } from '../components/QuestionCard';
import { StatusBadge } from '../components/StatusBadge';
import { getDifficultyLabel } from '../utils/format';
import type { AnswerValidationResult, Difficulty, Question } from '../types';

export const PracticePage: React.FC = () => {
  const {
    state,
    route,
    navigate,
    recordPracticeAnswer,
    completePracticeSession,
    returnToOriginalDiagnosticQuestion,
  } = useApp();

  const requestedSkillId = route.page === 'practice' ? route.skillId : undefined;
  const linkedDiagId =
    route.page === 'practice' && route.diagnosticId
      ? route.diagnosticId
      : state.activeDiagnostic?.phase === 'remediation_active'
        ? state.activeDiagnostic.id
        : undefined;

  const activeSkill = requestedSkillId ? SKILL_BY_ID[requestedSkillId] : undefined;

  const [sessionId, setSessionId] = useState(() => `prac_${Date.now()}`);
  const [sessionStartedAt, setSessionStartedAt] = useState(() => Date.now());
  const [askedIds, setAskedIds] = useState<string[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionAnswered, setSessionAnswered] = useState(0);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [sessionUniqueCorrect, setSessionUniqueCorrect] = useState<string[]>([]);
  const [sessionDiffsCorrect, setSessionDiffsCorrect] = useState<Difficulty[]>([]);
  const [challengeDone, setChallengeDone] = useState(false);
  const [showLesson, setShowLesson] = useState(state.settings.showWorkedExamplesByDefault);
  const [searchSkill, setSearchSkill] = useState('');

  const skillQuestions = useMemo(
    () => (activeSkill ? getQuestionsForSkill(activeSkill.id) : []),
    [activeSkill]
  );

  const pickNextQuestion = (
    pool: Question[],
    exclude: string[],
    preferredDiff: Difficulty
  ): Question | null => {
    if (pool.length === 0) return null;
    const rank: Record<Difficulty, number> = { foundation: 0, intermediate: 1, advanced: 2 };
    let available = pool.filter((q) => !exclude.includes(q.id));
    if (available.length === 0) {
      // Allow repeating questions gracefully once pool is exhausted
      available = pool;
    }
    const sorted = [...available].sort(
      (a, b) => Math.abs(rank[a.difficulty] - rank[preferredDiff]) - Math.abs(rank[b.difficulty] - rank[preferredDiff])
    );
    return sorted[0];
  };

  // Initialize / reset when switching skill
  useEffect(() => {
    if (!activeSkill) {
      setCurrentQuestion(null);
      return;
    }
    const pool = getQuestionsForSkill(activeSkill.id);
    const prefDiff = getRecommendedDifficulty(state.skillProgress[activeSkill.id]);
    const first = pickNextQuestion(pool, [], prefDiff);
    setSessionId(`prac_${Date.now()}`);
    setSessionStartedAt(Date.now());
    setAskedIds(first ? [first.id] : []);
    setCurrentQuestion(first);
    setSessionCorrect(0);
    setSessionAnswered(0);
    setSessionStreak(0);
    setSessionUniqueCorrect([]);
    setSessionDiffsCorrect([]);
    setChallengeDone(false);
    setShowLesson(
      state.settings.showWorkedExamplesByDefault ||
        state.skillProgress[activeSkill.id]?.status === 'needs_improvement'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSkill?.id]);

  // Skill Picker View if no skill selected
  if (!activeSkill) {
    const filteredSkills = SKILLS.filter((s) => {
      const q = searchSkill.trim().toLowerCase();
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        `class ${s.classLevel}`.includes(q)
      );
    });

    return (
      <div className="stack-lg">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div className="page-header-copy">
            <span className="page-kicker">Targeted Skill Mastery</span>
            <h1>Practice Arena</h1>
            <p>
              Select any skill below to review short concept explanations, worked examples,
              progressive hints, and complete a mastery challenge.
            </p>
          </div>
          <input
            type="search"
            className="input"
            style={{ maxWidth: 280 }}
            placeholder="Filter skills..."
            value={searchSkill}
            onChange={(e) => setSearchSkill(e.target.value)}
            aria-label="Filter practice skills"
          />
        </div>

        <div className="grid-3">
          {filteredSkills.map((sk) => {
            const prog = state.skillProgress[sk.id];
            return (
              <div key={sk.id} className="card card-interactive stack-sm">
                <div className="row-between">
                  <span className="badge badge-neutral">Class {sk.classLevel}</span>
                  <StatusBadge status={prog?.status ?? 'not_started'} />
                </div>
                <h3 style={{ fontSize: '0.97rem' }}>{sk.name}</h3>
                <p style={{ fontSize: '0.82rem', flex: 1 }}>{sk.description}</p>
                <div className="row-between" style={{ fontSize: '0.77rem', color: 'var(--ink-tertiary)' }}>
                  <span>{sk.category}</span>
                  <span className="mono">{prog?.masteryScore ?? 0}% mastery</span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${
                      prog?.status === 'needs_improvement'
                        ? 'red'
                        : prog?.status === 'mastered'
                          ? 'green'
                          : ''
                    }`}
                    style={{ width: `${prog?.masteryScore ?? 0}%` }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: '0.35rem' }}
                  onClick={() => navigate({ page: 'practice', skillId: sk.id })}
                >
                  <Target size={14} />
                  Start Practice
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const prog = state.skillProgress[activeSkill.id];
  const isDiagnosticRemediation =
    Boolean(linkedDiagId) &&
    state.activeDiagnostic?.id === linkedDiagId &&
    (state.activeDiagnostic?.phase === 'remediation_active' ||
      state.activeDiagnostic?.phase === 'diagnosis_ready');

  const handleSubmit = ({
    submittedAnswer,
    result,
    hintsUsed,
  }: {
    submittedAnswer: string;
    result: AnswerValidationResult;
    hintsUsed: number;
  }) => {
    if (!currentQuestion) return;
    const isCorrect = result.status === 'correct';
    recordPracticeAnswer({
      question: currentQuestion,
      submittedAnswer,
      isCorrect,
      hintsUsed,
      sessionId,
    });

    const nextAnswered = sessionAnswered + 1;
    const nextCorrect = sessionCorrect + (isCorrect ? 1 : 0);
    const nextStreak = isCorrect ? sessionStreak + 1 : 0;
    const nextUnique = isCorrect
      ? Array.from(new Set([...sessionUniqueCorrect, currentQuestion.id]))
      : sessionUniqueCorrect;
    const nextDiffs = isCorrect
      ? Array.from(new Set([...sessionDiffsCorrect, currentQuestion.difficulty]))
      : sessionDiffsCorrect;

    setSessionAnswered(nextAnswered);
    setSessionCorrect(nextCorrect);
    setSessionStreak(nextStreak);
    setSessionUniqueCorrect(nextUnique);
    setSessionDiffsCorrect(nextDiffs);

    if (
      !challengeDone &&
      isPracticeChallengeComplete(nextStreak, nextUnique.length, nextDiffs.length, MASTERY_STREAK_TARGET)
    ) {
      setChallengeDone(true);
      completePracticeSession({
        id: sessionId,
        skillId: activeSkill.id,
        startedAt: sessionStartedAt,
        completedAt: Date.now(),
        questionsAnswered: nextAnswered,
        correctCount: nextCorrect,
        challengeCompleted: true,
        newStatus: prog?.status ?? 'developing',
        newScore: prog?.masteryScore ?? 0,
        linkedDiagnosticId: isDiagnosticRemediation ? linkedDiagId : undefined,
      });
    }
  };

  const handleNext = () => {
    const nextDiff: Difficulty =
      sessionStreak >= 3 ? 'advanced' : sessionStreak >= 1 ? 'intermediate' : 'foundation';
    const nextQ = pickNextQuestion(skillQuestions, askedIds, nextDiff);
    if (nextQ) {
      setAskedIds((prev) => (prev.length >= skillQuestions.length ? [nextQ.id] : [...prev, nextQ.id]));
      setCurrentQuestion(nextQ);
    }
  };

  const handleRestart = () => {
    const first = pickNextQuestion(skillQuestions, [], 'foundation');
    setSessionId(`prac_${Date.now()}`);
    setSessionStartedAt(Date.now());
    setAskedIds(first ? [first.id] : []);
    setCurrentQuestion(first);
    setSessionCorrect(0);
    setSessionAnswered(0);
    setSessionStreak(0);
    setSessionUniqueCorrect([]);
    setSessionDiffsCorrect([]);
    setChallengeDone(false);
  };

  return (
    <div className="stack-lg">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ paddingLeft: 0 }}
              onClick={() => navigate({ page: 'practice' })}
            >
              <ArrowLeft size={14} /> All Skills
            </button>
            <span className="badge badge-neutral">Class {activeSkill.classLevel}</span>
            <StatusBadge status={prog?.status ?? 'not_started'} />
          </div>
          <h1>{activeSkill.name}</h1>
          <p>{activeSkill.description}</p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate({ page: 'skill-map', focusSkillId: activeSkill.id })}
          >
            <GitBranch size={14} />
            View Dependencies
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleRestart}>
            <RotateCcw size={14} />
            New Session
          </button>
        </div>
      </div>

      {/* Diagnostic Remediation Banner */}
      {isDiagnosticRemediation && (
        <div className="alert alert-warning row-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <strong>Connected to your active diagnosis:</strong> Complete the mastery challenge (or
            practice until confident), then return directly to your original question.
          </div>
          <button
            type="button"
            className="btn btn-dark btn-sm"
            onClick={returnToOriginalDiagnosticQuestion}
          >
            Return to Original Question
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Mastery Challenge Tracker */}
      <div className="card row-between" style={{ flexWrap: 'wrap', gap: '1rem' }}>
        <div className="stack-sm" style={{ gap: '0.35rem' }}>
          <div className="row" style={{ gap: '0.5rem' }}>
            <Award size={16} color={challengeDone ? 'var(--status-mastered-dot)' : 'var(--brand-red)'} />
            <strong style={{ fontSize: '0.9rem' }}>
              Mastery Challenge · {MASTERY_STREAK_TARGET}-Streak or Verified Multi-Level Run
            </strong>
          </div>
          <div className="streak-slots" aria-label={`Current streak ${sessionStreak} of ${MASTERY_STREAK_TARGET}`}>
            {Array.from({ length: MASTERY_STREAK_TARGET }).map((_, idx) => (
              <span
                key={idx}
                className={`streak-slot ${
                  idx < sessionStreak
                    ? 'filled'
                    : idx === sessionStreak && !challengeDone
                      ? 'current'
                      : ''
                }`}
              />
            ))}
          </div>
        </div>

        <div className="row-wrap" style={{ fontSize: '0.84rem' }}>
          <span>
            Session: <strong className="mono">{sessionCorrect}/{sessionAnswered}</strong>
          </span>
          <span>·</span>
          <span>
            Unique Correct: <strong className="mono">{sessionUniqueCorrect.length}</strong>
          </span>
          <span>·</span>
          <span>
            Levels: <strong className="mono">{sessionDiffsCorrect.length}/3</strong>
          </span>
          <span>·</span>
          <span>
            Overall: <strong className="mono">{prog?.masteryScore ?? 0}%</strong>
          </span>
        </div>
      </div>

      {/* Challenge Complete Banner */}
      {challengeDone && (
        <div className="card-dark stack-sm">
          <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
            <div className="row" style={{ gap: '0.65rem' }}>
              <Award size={26} color="#3cb371" />
              <div>
                <h2 style={{ fontSize: '1.18rem' }}>Mastery Challenge Complete!</h2>
                <p style={{ fontSize: '0.85rem' }}>
                  You demonstrated consistent accuracy across {sessionUniqueCorrect.length} unique
                  questions. Your skill map status has been updated.
                </p>
              </div>
            </div>
            <div className="row-wrap">
              {isDiagnosticRemediation ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={returnToOriginalDiagnosticQuestion}
                >
                  Return to Original Question
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate({ page: 'skill-map', focusSkillId: activeSkill.id })}
                >
                  See Updated Skill Map
                  <ArrowRight size={15} />
                </button>
              )}
              <button
                type="button"
                className="btn"
                style={{ background: '#1f1f23', color: '#fff', borderColor: '#323238' }}
                onClick={() => setChallengeDone(false)}
              >
                Keep Practicing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collapsible Concept Explanation & Worked Example */}
      <div className="card stack-sm" style={{ padding: '1rem 1.25rem' }}>
        <button
          type="button"
          onClick={() => setShowLesson((s) => !s)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            background: 'transparent',
            border: 'none',
            padding: 0,
            textAlign: 'left',
          }}
        >
          <div className="row" style={{ gap: '0.55rem' }}>
            <BookOpen size={17} color="var(--brand-red)" />
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.98rem' }}>
              Quick Concept Review &amp; Worked Example
            </strong>
          </div>
          {showLesson ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
        </button>

        {showLesson && (
          <div className="grid-2" style={{ paddingTop: '0.75rem', gap: '1.1rem' }}>
            <div className="stack-sm">
              <p style={{ fontSize: '0.88rem', color: 'var(--ink-primary)' }}>
                {activeSkill.shortExplanation}
              </p>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.84rem', color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {activeSkill.keyRules.map((rule, idx) => (
                  <li key={idx}>{rule}</li>
                ))}
              </ul>
            </div>

            <div className="card-subtle stack-sm">
              <span className="badge badge-dark" style={{ alignSelf: 'flex-start' }}>
                Worked Example
              </span>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                {activeSkill.workedExample.problem}
              </div>
              <ol style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.83rem', color: 'var(--ink-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {activeSkill.workedExample.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                Answer: <span className="math-expr">{activeSkill.workedExample.finalAnswer}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Active Question */}
      {currentQuestion ? (
        <QuestionCard
          question={currentQuestion}
          skillName={activeSkill.name}
          questionLabel={`Practice Q${sessionAnswered + 1}`}
          subtitle={`Adaptive difficulty: ${getDifficultyLabel(currentQuestion.difficulty)} · Use hints if you need a nudge.`}
          allowHints
          onSubmitValid={handleSubmit}
          onContinue={handleNext}
          continueLabel="Next Practice Question"
        />
      ) : (
        <div className="card empty-state">
          <p>No questions found for this skill yet.</p>
        </div>
      )}
    </div>
  );
};
