import { describe, expect, it } from 'vitest';
import { validateAnswer, matchErrorHint } from '../answer-validator';
import type { Question } from '../../types';

const makeQ = (overrides: Partial<Question>): Question => ({
  id: 'test-q',
  skillId: 'linear-equations',
  difficulty: 'intermediate',
  format: 'numeric',
  text: 'Test',
  correctAnswer: '5',
  hints: [],
  explanation: 'Test',
  ...overrides,
});

describe('Answer Validator', () => {
  it('accepts equivalent integers, decimals, and negative numbers', () => {
    const qInt = makeQ({ correctAnswer: '2' });
    expect(validateAnswer(qInt, '2').status).toBe('correct');
    expect(validateAnswer(qInt, '2.0').status).toBe('correct');
    expect(validateAnswer(qInt, '2.000').status).toBe('correct');
    expect(validateAnswer(qInt, ' 4/2 ').status).toBe('correct');

    const qNeg = makeQ({ correctAnswer: '-3' });
    expect(validateAnswer(qNeg, '-3').status).toBe('correct');
    expect(validateAnswer(qNeg, '−3').status).toBe('correct'); // Unicode minus
    expect(validateAnswer(qNeg, '-6/2').status).toBe('correct');
    expect(validateAnswer(qNeg, '3').status).toBe('incorrect');
  });

  it('treats equivalent fractions and decimals as equal (0.5 = 1/2)', () => {
    const qFrac = makeQ({ format: 'fraction', correctAnswer: '1/2' });
    expect(validateAnswer(qFrac, '0.5').status).toBe('correct');
    expect(validateAnswer(qFrac, '2/4').status).toBe('correct');
    expect(validateAnswer(qFrac, '50/100').status).toBe('correct');
    expect(validateAnswer(qFrac, '1/3').status).toBe('incorrect');

    const qMixed = makeQ({ format: 'fraction', correctAnswer: '15/4' });
    expect(validateAnswer(qMixed, '3 3/4').status).toBe('correct');
    expect(validateAnswer(qMixed, '3.75').status).toBe('correct');
  });

  it('accepts equation form x = 5 for numeric equation questions', () => {
    const q = makeQ({ correctAnswer: '5', acceptedAnswers: ['x=5'] });
    expect(validateAnswer(q, 'x = 5').status).toBe('correct');
    expect(validateAnswer(q, '5 = x').status).toBe('correct');
    expect(validateAnswer(q, '5').status).toBe('correct');
  });

  it('compares algebraic expressions safely without eval()', () => {
    const qLinear = makeQ({ format: 'algebraic', correctAnswer: '3x + 7' });
    expect(validateAnswer(qLinear, '7 + 3x').status).toBe('correct');
    expect(validateAnswer(qLinear, 'x + 2x + 7').status).toBe('correct');
    expect(validateAnswer(qLinear, '3x + 6').status).toBe('incorrect');

    const qFactor = makeQ({ format: 'algebraic', correctAnswer: '(x + 2)(x + 3)' });
    expect(validateAnswer(qFactor, '(x+3)(x+2)').status).toBe('correct');
    expect(validateAnswer(qFactor, 'x^2 + 5x + 6').status).toBe('correct');
    expect(validateAnswer(qFactor, 'x² + 5x + 6').status).toBe('correct');
    expect(validateAnswer(qFactor, '(x+2)(x-3)').status).toBe('incorrect');
  });

  it('handles MCQ, sets, and ordered pairs', () => {
    const qMcq = makeQ({
      format: 'mcq',
      correctAnswer: '29',
      options: [
        { id: 'a', label: '21', value: '21' },
        { id: 'b', label: '29', value: '29' },
      ],
    });
    expect(validateAnswer(qMcq, '29').status).toBe('correct');
    expect(validateAnswer(qMcq, '21').status).toBe('incorrect');

    const qSet = makeQ({ format: 'algebraic', correctAnswer: '{1, 2}' });
    expect(validateAnswer(qSet, '{2, 1}').status).toBe('correct');
    expect(validateAnswer(qSet, '{1, 3}').status).toBe('incorrect');
    expect(validateAnswer(qSet, '1, 2').status).toBe('invalid');

    const qPair = makeQ({ format: 'algebraic', correctAnswer: '(6, 3)' });
    expect(validateAnswer(qPair, '(6,3)').status).toBe('correct');
    expect(validateAnswer(qPair, '(3, 6)').status).toBe('incorrect');
  });

  it('rejects empty, malformed, division-by-zero, and unsafe injection attempts', () => {
    const q = makeQ({ correctAnswer: '5' });
    expect(validateAnswer(q, '').status).toBe('invalid');
    expect(validateAnswer(q, '   ').errorCode).toBe('empty');
    expect(validateAnswer(q, '5/0').errorCode).toBe('division_by_zero');
    expect(validateAnswer(q, '(2 + 3').errorCode).toBe('unbalanced_parens');
    expect(validateAnswer(q, '2 + x').status).toBe('invalid');
    expect(validateAnswer(q, 'alert(1);').status).toBe('invalid');
    expect(validateAnswer(q, 'process.exit(1)').status).toBe('invalid');
  });

  it('matches targeted common error hints', () => {
    const q = makeQ({
      correctAnswer: '5',
      errorHints: { '7/3': 'Add 4 instead of subtracting 4.' },
    });
    expect(matchErrorHint(q, '7/3')).toBe('Add 4 instead of subtracting 4.');
    expect(matchErrorHint(q, '14/6')).toBe('Add 4 instead of subtracting 4.');
    expect(matchErrorHint(q, '99')).toBeNull();
  });
});
