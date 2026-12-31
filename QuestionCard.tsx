import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Send,
  XCircle,
} from 'lucide-react';
import type { AnswerValidationResult, Question } from '../types';
import { matchErrorHint, validateAnswer } from '../engine/answer-validator';
import { getDifficultyLabel } from '../utils/format';

interface QuestionCardProps {
  question: Question;
  skillName?: string;
  questionLabel?: string;
  subtitle?: string;
  /** Called once when student submits a valid (correct or incorrect) answer */
  onSubmitValid: (payload: {
    submittedAnswer: string;
    result: AnswerValidationResult;
    hintsUsed: number;
  }) => void;
  /** Called when user clicks Next / Continue after feedback */
  onContinue?: () => void;
  continueLabel?: string;
  /** Allow toggling worked hints during practice (usually disabled or optional in diagnostic) */
  allowHints?: boolean;
  /** Highlight if this is the student's return attempt to the original problem */
  isReturnAttempt?: boolean;
  /** Optional custom footer content */
  footerExtra?: React.ReactNode;
}

const MATH_KEYS = ['−', '/', '^', '(', ')', 'x', 'y', 'a', 'b'];

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  skillName,
  questionLabel,
  subtitle,
  onSubmitValid,
  onContinue,
  continueLabel = 'Continue',
  allowHints = true,
  isReturnAttempt = false,
  footerExtra,
}) => {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<AnswerValidationResult | null>(null);
  const [targetedErrorHint, setTargetedErrorHint] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);

  // Reset local state cleanly whenever the question changes
  useEffect(() => {
    setInput('');
    setSubmitting(false);
    setValidationError(null);
    setSubmittedResult(null);
    setTargetedErrorHint(null);
    setHintsShown(0);
  }, [question.id, isReturnAttempt]);

  const isLocked = submittedResult !== null || submitting;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLocked) return;

    const result = validateAnswer(question, input);
    if (result.status === 'invalid') {
      setValidationError(result.message);
      return;
    }

    setSubmitting(true);
    setValidationError(null);
    const errHint = result.status === 'incorrect' ? matchErrorHint(question, input) : null;
    setTargetedErrorHint(errHint);
    setSubmittedResult(result);
    onSubmitValid({
      submittedAnswer: input.trim(),
      result,
      hintsUsed: hintsShown,
    });
    setSubmitting(false);
  };

  const handleRevealHint = () => {
    if (hintsShown < question.hints.length) {
      setHintsShown((h) => h + 1);
    }
  };

  const insertToken = (tok: string) => {
    if (isLocked) return;
    setValidationError(null);
    setInput((prev) => prev + (tok === '−' ? '-' : tok));
  };

  const showAlgebraKeys = question.format === 'algebraic' || question.format === 'fraction';

  return (
    <div className="card stack-md" style={{ borderColor: isReturnAttempt ? 'var(--brand-red-border)' : undefined }}>
      {/* Card Top Meta */}
      <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
        <div className="row-wrap">
          {isReturnAttempt && <span className="badge badge-red">Original Question · Retry</span>}
          {questionLabel && <span className="badge badge-dark">{questionLabel}</span>}
          {skillName && <span className="badge badge-neutral">{skillName}</span>}
          <span className="badge badge-neutral">{getDifficultyLabel(question.difficulty)}</span>
        </div>
        <span className="card-subtitle mono" style={{ fontSize: '0.73rem' }}>
          {question.format.toUpperCase()}
        </span>
      </div>

      {subtitle && (
        <p style={{ fontSize: '0.84rem', color: 'var(--ink-tertiary)' }}>{subtitle}</p>
      )}

      {/* Question Stem */}
      <div className="stack-sm">
        <h2 style={{ fontSize: 'clamp(1.1rem, 1.9vw, 1.32rem)', lineHeight: 1.4 }}>
          {question.text}
        </h2>
        {question.expression && (
          <div style={{ paddingTop: '0.35rem', paddingBottom: '0.15rem' }}>
            <div className="math-display" aria-label={`Math expression ${question.expression}`}>
              {question.expression}
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="stack-md" noValidate>
        {question.format === 'mcq' && question.options ? (
          <div className="option-list" role="radiogroup" aria-label="Answer choices">
            {question.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = input === opt.value;
              const isCorrectOption =
                submittedResult !== null && opt.value === question.correctAnswer;
              const isWrongSelection =
                submittedResult !== null && isSelected && submittedResult.status === 'incorrect';

              let cls = 'option-btn';
              if (isCorrectOption) cls += ' correct';
              else if (isWrongSelection) cls += ' incorrect';
              else if (isSelected) cls += ' selected';

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isLocked}
                  className={cls}
                  onClick={() => {
                    if (isLocked) return;
                    setValidationError(null);
                    setInput(opt.value);
                  }}
                >
                  <span className="option-key">{letter}</span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="field">
            <label htmlFor={`answer-input-${question.id}`} className="field-label">
              Your Answer{question.unit ? ` (${question.unit})` : ''}
            </label>
            <input
              id={`answer-input-${question.id}`}
              type="text"
              className="input input-math"
              value={input}
              disabled={isLocked}
              autoComplete="off"
              spellCheck={false}
              inputMode={question.format === 'numeric' ? 'text' : 'text'}
              placeholder={
                question.inputPlaceholder ??
                (question.format === 'fraction'
                  ? 'Enter fraction or decimal (e.g. 3/4 or 0.75)'
                  : question.format === 'algebraic'
                    ? 'Enter algebraic expression (e.g. 3x + 7)'
                    : 'Enter a number (e.g. 5, -3, 0.5, 1/2)')
              }
              onChange={(e) => {
                if (isLocked) return;
                setValidationError(null);
                setInput(e.target.value);
              }}
            />
            {showAlgebraKeys && !isLocked && (
              <div className="math-keypad" aria-label="Math symbol shortcuts">
                {(question.format === 'fraction' ? ['−', '/', '.'] : MATH_KEYS).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="math-key"
                    onClick={() => insertToken(k)}
                    aria-label={`Insert ${k}`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}
            <span className="field-hint">
              {question.format === 'algebraic'
                ? 'Equivalent forms accepted (e.g. 2x + 3 or 3 + 2x, x^2 for x²).'
                : 'Equivalent numbers, decimals, negative values, and fractions are accepted (e.g. 0.5 = 1/2).'}
            </span>
          </div>
        )}

        {/* Validation Error */}
        {validationError && (
          <div className="alert alert-warning" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <strong>Check your input format:</strong> {validationError}
            </div>
          </div>
        )}

        {/* Progressive Hints */}
        {hintsShown > 0 && (
          <div className="stack-sm">
            {question.hints.slice(0, hintsShown).map((hint, idx) => (
              <div key={idx} className="alert alert-info">
                <Lightbulb size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Hint {idx + 1}:</strong> {hint}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Feedback Banner */}
        {submittedResult && (
          <div
            className={`alert ${
              submittedResult.status === 'correct' ? 'alert-success' : 'alert-error'
            }`}
            role="status"
          >
            {submittedResult.status === 'correct' ? (
              <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            ) : (
              <XCircle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
            )}
            <div className="stack-sm" style={{ flex: 1 }}>
              <div>
                <strong>
                  {submittedResult.status === 'correct' ? 'Correct!' : 'Not quite right.'}
                </strong>{' '}
                {submittedResult.status === 'incorrect' && (
                  <span>
                    Expected answer:{' '}
                    <span className="mono" style={{ fontWeight: 700 }}>
                      {question.format === 'mcq'
                        ? question.options?.find((o) => o.value === question.correctAnswer)?.label ??
                          question.correctAnswer
                        : question.correctAnswer}
                    </span>
                  </span>
                )}
              </div>
              {targetedErrorHint && (
                <div style={{ fontSize: '0.84rem' }}>
                  <strong>Likely slip:</strong> {targetedErrorHint}
                </div>
              )}
              <div style={{ fontSize: '0.85rem', color: 'var(--ink-primary)' }}>
                <strong>Explanation:</strong> {question.explanation}
              </div>
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.65rem', paddingTop: '0.25rem' }}>
          <div className="row-wrap">
            {allowHints && !isLocked && hintsShown < question.hints.length && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleRevealHint}>
                <HelpCircle size={15} />
                {hintsShown === 0 ? 'Need a hint?' : 'Next hint'}
              </button>
            )}
            {footerExtra}
          </div>

          {!submittedResult ? (
            <button
              type="submit"
              id={`submit-btn-${question.id}`}
              className="btn btn-primary"
              disabled={isLocked}
            >
              <Send size={15} />
              Submit Answer
            </button>
          ) : (
            onContinue && (
              <button
                type="button"
                id={`continue-btn-${question.id}`}
                className="btn btn-dark"
                onClick={onContinue}
              >
                {continueLabel}
                <ArrowRight size={15} />
              </button>
            )
          )}
        </div>
      </form>
    </div>
  );
};
