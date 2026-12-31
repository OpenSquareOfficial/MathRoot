import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  Target,
  XCircle,
} from 'lucide-react';
import { useApp } from '../app/AppContext';
import { CHAPTERS, getChapterById } from '../data/curriculum';
import { getQuestionById } from '../data/questions';
import { SKILL_BY_ID } from '../data/skills';
import { QuestionCard } from '../components/QuestionCard';
import { StatusBadge } from '../components/StatusBadge';
import type { AnswerValidationResult, DiagnosticSession } from '../types';

export const DiagnosticPage: React.FC = () => {
  const {
    state,
    route,
    navigate,
    launchDiagnostic,
    answerActiveDiagnostic,
    beginDiagnosticRemediation,
    returnToOriginalDiagnosticQuestion,
    clearActiveDiagnostic,
  } = useApp();

  // Hold the pending result until the student reads feedback and clicks "Continue Investigation"
  const [pendingAnswer, setPendingAnswer] = useState<{
    questionId: string;
    submittedAnswer: string;
    result: AnswerValidationResult;
    hintsUsed: number;
  } | null>(null);

  const session: DiagnosticSession | null = state.activeDiagnostic;
  const requestedChapterId = route.page === 'diagnostic' ? route.chapterId : undefined;

  const currentQuestion = useMemo(
    () => (session?.currentQuestionId ? getQuestionById(session.currentQuestionId) : undefined),
    [session?.currentQuestionId]
  );

  const activeChapter = useMemo(
    () => (session ? getChapterById(session.chapterId) : requestedChapterId ? getChapterById(requestedChapterId) : undefined),
    [session, requestedChapterId]
  );

  const handleContinueAfterFeedback = () => {
    if (!pendingAnswer || !currentQuestion) return;
    answerActiveDiagnostic({
      question: currentQuestion,
      submittedAnswer: pendingAnswer.submittedAnswer,
      isCorrect: pendingAnswer.result.status === 'correct',
      hintsUsed: pendingAnswer.hintsUsed,
    });
    setPendingAnswer(null);
  };

  // No active session -> Diagnostic Picker
  if (!session) {
    const classChapters = CHAPTERS.filter((c) => c.classLevel === state.profile.selectedClass);
    return (
      <div className="stack-lg">
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div className="page-header-copy">
            <span className="page-kicker">Deterministic Rule-Based Engine</span>
            <h1>Diagnostic Testing Lab</h1>
            <p>
              Select a chapter to start a root-cause investigation. MathRoot verifies whether a mistake
              is careless, then traces prerequisite skills down to the exact gap you need to strengthen.
            </p>
          </div>
        </div>

        {/* Highlighted Flagship Demo */}
        <div className="card-dark stack-md">
          <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(220,30,46,0.2)',
                borderColor: 'rgba(220,30,46,0.45)',
                color: '#ff8a93',
              }}
            >
              Recommended Walkthrough
            </span>
            <span className="mono" style={{ color: '#a1a1aa', fontSize: '0.84rem' }}>
              Class 8 · Linear Equations
            </span>
          </div>
          <h2>Try diagnosing: <span className="math-expr" style={{ color: '#ffffff' }}>3x − 4 = 11</span></h2>
          <p style={{ maxWidth: '62ch', fontSize: '0.9rem' }}>
            Answer incorrectly twice to watch MathRoot safeguard against careless errors, then
            investigate prerequisite skills like Simple Linear Equations, Algebraic Expressions,
            Equality &amp; Inverse Operations, and Negative Integer Operations.
          </p>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => launchDiagnostic('c8-ch4-linear-equations', 'le-flagship-1')}
            >
              <Stethoscope size={16} />
              Launch 3x − 4 = 11 Diagnostic
            </button>
          </div>
        </div>

        <div className="stack-md">
          <h2>Class {state.profile.selectedClass} Diagnostics</h2>
          <div className="grid-3">
            {classChapters.map((ch) => (
              <div key={ch.id} className="card card-interactive stack-sm">
                <div className="row-between">
                  <span className="badge badge-dark">Ch {ch.number}</span>
                  <span className="card-subtitle">{ch.category}</span>
                </div>
                <h3 style={{ fontSize: '0.98rem' }}>{ch.title}</h3>
                <p style={{ fontSize: '0.82rem', flex: 1 }}>{ch.description}</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => launchDiagnostic(ch.id)}
                  style={{ marginTop: '0.35rem' }}
                >
                  <Stethoscope size={14} />
                  Start Test
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const targetSkill = SKILL_BY_ID[session.targetSkillId];
  const currentSkill = SKILL_BY_ID[session.currentSkillId];
  const diagnosedSkill = session.diagnosis
    ? SKILL_BY_ID[session.diagnosis.diagnosedSkillId]
    : undefined;
  const originalQuestion = getQuestionById(session.originalQuestionId);

  const phaseLabel =
    session.phase === 'initial_assessment'
      ? 'Initial Assessment'
      : session.phase === 'confirming_skill'
        ? 'Verification Check'
        : session.phase === 'investigating_prereq'
          ? `Investigating Prerequisite (Depth ${session.currentDepth})`
          : session.phase === 'confirming_prereq'
            ? `Confirming Prerequisite (Depth ${session.currentDepth})`
            : session.phase === 'return_attempt'
              ? 'Return to Original Question'
              : session.phase === 'diagnosis_ready'
                ? 'Diagnosis Ready'
                : session.phase === 'remediation_active'
                  ? 'Remediation In Progress'
                  : session.phase === 'resolved'
                    ? 'Resolved'
                    : 'Unable to Diagnose';

  return (
    <div className="stack-md">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-header-copy">
          <div className="row-wrap">
            <span className="page-kicker">{activeChapter?.title ?? 'Diagnostic Session'}</span>
            <span className="badge badge-red">{phaseLabel}</span>
          </div>
          <h1>Root-Cause Investigation</h1>
          <p>
            Target skill: <strong>{targetSkill?.name ?? session.targetSkillId}</strong> ·{' '}
            {session.questionsAsked.length} of max {session.maxQuestions} diagnostic questions used.
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setPendingAnswer(null);
              clearActiveDiagnostic();
            }}
          >
            <RotateCcw size={14} />
            End / Switch Chapter
          </button>
        </div>
      </div>

      {/* Main Split: Active Prompt / Diagnosis + Live Investigation Trace */}
      <div className="grid-dashboard-main">
        {/* LEFT COLUMN */}
        <div className="stack-md">
          {/* Active Question States */}
          {(session.phase === 'initial_assessment' ||
            session.phase === 'confirming_skill' ||
            session.phase === 'investigating_prereq' ||
            session.phase === 'confirming_prereq' ||
            session.phase === 'return_attempt') &&
            currentQuestion && (
              <>
                {session.phase === 'confirming_skill' && (
                  <div className="alert alert-info">
                    <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Verification safeguard active:</strong> MathRoot never diagnoses a
                      knowledge gap from a single question. This follow-up checks whether the last
                      answer reflects a conceptual pattern or a careless slip.
                    </div>
                  </div>
                )}

                {(session.phase === 'investigating_prereq' ||
                  session.phase === 'confirming_prereq') && (
                  <div className="alert alert-warning">
                    <GitBranch size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Tracing prerequisite:</strong> Checking{' '}
                      <strong>{currentSkill?.name}</strong> (Class {currentSkill?.classLevel}) to
                      see if it contributes to difficulty with{' '}
                      <strong>{targetSkill?.name}</strong>.
                    </div>
                  </div>
                )}

                {session.phase === 'return_attempt' && (
                  <div className="alert alert-success">
                    <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <strong>Welcome back to the original problem!</strong> Now that you have
                      strengthened your foundation, give this question another attempt.
                    </div>
                  </div>
                )}

                <QuestionCard
                  question={currentQuestion}
                  skillName={currentSkill?.name}
                  questionLabel={`Step ${session.trace.length + 1}`}
                  isReturnAttempt={session.phase === 'return_attempt'}
                  allowHints={session.phase === 'return_attempt'}
                  onSubmitValid={(payload) =>
                    setPendingAnswer({
                      questionId: currentQuestion.id,
                      ...payload,
                    })
                  }
                  onContinue={pendingAnswer ? handleContinueAfterFeedback : undefined}
                  continueLabel={
                    session.phase === 'return_attempt'
                      ? 'Finish Verification'
                      : 'Continue Investigation'
                  }
                />
              </>
            )}

          {/* Remediation Active Card */}
          {session.phase === 'remediation_active' && (
            <div className="card stack-md">
              <div className="row-wrap">
                <span className="badge badge-red">Remediation In Progress</span>
              </div>
              <h2>Strengthening {SKILL_BY_ID[session.remediationSkillId ?? '']?.name}</h2>
              <p>
                Practice your diagnosed knowledge gap in the Practice Arena, or jump straight back to
                re-attempt the original question whenever you feel ready.
              </p>
              <div className="row-wrap">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    navigate({
                      page: 'practice',
                      skillId: session.remediationSkillId ?? session.diagnosis?.diagnosedSkillId,
                      diagnosticId: session.id,
                    })
                  }
                >
                  <Target size={16} />
                  Open Targeted Practice
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={returnToOriginalDiagnosticQuestion}
                >
                  Return to Original Question
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* Diagnosis Ready Card */}
          {session.phase === 'diagnosis_ready' && session.diagnosis && (
            <div className="card stack-md" style={{ borderColor: 'var(--brand-red-border)' }}>
              <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                <span className="badge badge-red">Diagnosis Report</span>
                <div className="row-wrap">
                  <span className="badge badge-neutral">
                    Confidence: {session.diagnosis.confidence.toUpperCase()}
                  </span>
                  <span className="badge badge-dark">
                    {session.diagnosis.mistakeType === 'conceptual_gap'
                      ? 'Conceptual Gap'
                      : session.diagnosis.mistakeType === 'possible_careless'
                        ? 'Possible Careless Slip'
                        : 'Needs Verification'}
                  </span>
                </div>
              </div>

              <div className="stack-sm">
                <h2 style={{ fontSize: '1.35rem' }}>{session.diagnosis.summary}</h2>
                {diagnosedSkill && (
                  <div
                    className="card-subtle row-between"
                    style={{ flexWrap: 'wrap', gap: '0.75rem' }}
                  >
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-tertiary)', fontWeight: 600 }}>
                        {session.diagnosis.isRootPrerequisite
                          ? 'LOWEST UNSUPPORTED PREREQUISITE'
                          : 'FOCUS SKILL'}
                      </div>
                      <div style={{ fontSize: '1.08rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>
                        {diagnosedSkill.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                        Class {diagnosedSkill.classLevel} · {diagnosedSkill.category}
                      </div>
                    </div>
                    <StatusBadge
                      status={state.skillProgress[diagnosedSkill.id]?.status ?? 'needs_improvement'}
                    />
                  </div>
                )}
              </div>

              {/* Evidence List */}
              <div className="stack-sm">
                <h3>Diagnostic Evidence</h3>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--ink-secondary)', fontSize: '0.88rem' }}>
                  {session.diagnosis.evidence.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>

              {/* Tested Skills Breakdown */}
              <div className="stack-sm">
                <h3>Skills Checked During Investigation</h3>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Skill</th>
                        <th>Result</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {session.diagnosis.testedSkills.map((ts) => (
                        <tr key={ts.skillId}>
                          <td style={{ fontWeight: 600 }}>
                            {SKILL_BY_ID[ts.skillId]?.name ?? ts.skillId}
                          </td>
                          <td className="mono">
                            {ts.correct}/{ts.attempts}
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                ts.status === 'passed'
                                  ? 'status-mastered'
                                  : ts.status === 'struggled'
                                    ? 'status-needs_improvement'
                                    : 'status-learning'
                              }`}
                            >
                              {ts.status === 'passed'
                                ? 'Demonstrated'
                                : ts.status === 'struggled'
                                  ? 'Gap Found'
                                  : 'Uncertain'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {session.diagnosis.missingPrerequisites.length > 0 && (
                <div className="alert alert-warning">
                  <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div style={{ fontSize: '0.83rem' }}>
                    Some prerequisite definitions could not be loaded (
                    {session.diagnosis.missingPrerequisites.join(', ')}). MathRoot safely skipped
                    them without stopping the diagnosis.
                  </div>
                </div>
              )}

              <div className="row-wrap" style={{ paddingTop: '0.3rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={() => beginDiagnosticRemediation(session.diagnosis?.diagnosedSkillId)}
                >
                  <Target size={16} />
                  Practice {diagnosedSkill?.name ?? 'This Skill'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={returnToOriginalDiagnosticQuestion}
                >
                  Retry Original Question
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() =>
                    navigate({
                      page: 'skill-map',
                      focusSkillId: session.diagnosis?.diagnosedSkillId,
                    })
                  }
                >
                  <GitBranch size={15} />
                  View on Skill Map
                </button>
              </div>
            </div>
          )}

          {/* Resolved / Unable to Diagnose */}
          {(session.phase === 'resolved' || session.phase === 'unable_to_diagnose') && (
            <div className="card stack-md">
              <div className="row" style={{ gap: '0.75rem' }}>
                {session.phase === 'resolved' ? (
                  <CheckCircle2 size={28} color="var(--status-mastered-dot)" />
                ) : (
                  <AlertTriangle size={28} color="var(--status-learning-dot)" />
                )}
                <div>
                  <h2>
                    {session.returnAttemptPassed && session.trace.some((t) => t.phase === 'return_attempt')
                      ? 'Root Gap Closed — Original Question Solved!'
                      : session.phase === 'resolved'
                        ? 'Solid Understanding Confirmed'
                        : 'Insufficient Diagnostic Data'}
                  </h2>
                  <p style={{ fontSize: '0.88rem' }}>
                    {session.diagnosis?.summary ??
                      `You resolved "${targetSkill?.name}" and your Skill Map has been updated.`}
                  </p>
                </div>
              </div>

              {originalQuestion && (
                <div className="card-subtle stack-sm">
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-tertiary)' }}>
                    ORIGINAL PROBLEM
                  </div>
                  <div style={{ fontWeight: 600 }}>
                    {originalQuestion.text}{' '}
                    {originalQuestion.expression && (
                      <span className="math-expr">{originalQuestion.expression}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="row-wrap">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    navigate({ page: 'skill-map', focusSkillId: session.targetSkillId })
                  }
                >
                  <GitBranch size={15} />
                  Inspect Updated Skill Map
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setPendingAnswer(null);
                    clearActiveDiagnostic();
                    navigate({ page: 'curriculum' });
                  }}
                >
                  Choose Another Chapter
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setPendingAnswer(null);
                    clearActiveDiagnostic();
                    navigate({ page: 'dashboard' });
                  }}
                >
                  Back to Dashboard
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Live Investigation Trace */}
        <aside className="card stack-md" aria-label="Investigation trace">
          <div>
            <h2 className="card-title">Investigation Trace</h2>
            <p className="card-subtitle">
              Every diagnostic step is deterministic and auditable.
            </p>
          </div>

          {originalQuestion && (
            <div className="card-subtle stack-sm" style={{ gap: '0.25rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-tertiary)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                Original Question
              </span>
              <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                {originalQuestion.expression ?? originalQuestion.text}
              </span>
            </div>
          )}

          {session.trace.length === 0 ? (
            <p style={{ fontSize: '0.84rem', color: 'var(--ink-tertiary)' }}>
              Submit your answer to the initial problem to begin recording diagnostic evidence.
            </p>
          ) : (
            <div className="trace-list">
              {session.trace.map((step) => {
                const sk = SKILL_BY_ID[step.skillId];
                return (
                  <div key={`${step.stepNumber}-${step.questionId}`} className="trace-item">
                    <span
                      className={`trace-step-num ${
                        step.result === 'correct'
                          ? 'pass'
                          : step.result === 'incorrect'
                            ? 'fail'
                            : ''
                      }`}
                    >
                      {step.result === 'correct' ? (
                        <CheckCircle2 size={13} />
                      ) : step.result === 'incorrect' ? (
                        <XCircle size={13} />
                      ) : (
                        step.stepNumber
                      )}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row-between" style={{ gap: '0.4rem' }}>
                        <strong style={{ fontSize: '0.82rem' }}>{sk?.name ?? step.skillId}</strong>
                        <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--ink-tertiary)' }}>
                          d={step.depth}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.78rem', marginTop: '0.15rem' }}>{step.reason}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
