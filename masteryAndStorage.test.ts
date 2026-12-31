import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../data/curriculum';
import { QUESTIONS } from '../../data/questions';
import { SKILLS } from '../../data/skills';
import {
  flagSkillAsKnowledgeGap,
  isPracticeChallengeComplete,
  recordSkillAttempt,
  validateAnswer,
} from '../index';
import {
  createDefaultState,
  exportStateAsJson,
  importStateFromJson,
  sanitizeAndMigrateState,
} from '../../services/storage';

describe('Mastery Engine, Persistence & Database Self-Audit', () => {
  it('requires breadth (multiple unique questions & difficulties) for mastered status', () => {
    let prog = recordSkillAttempt(undefined, {
      skillId: 'linear-equations',
      questionId: 'q1',
      isCorrect: true,
      difficulty: 'foundation',
    });
    expect(prog.status).not.toBe('mastered');

    // Repeating same single question 5 times should NOT yield mastered
    for (let i = 0; i < 4; i++) {
      prog = recordSkillAttempt(prog, {
        skillId: 'linear-equations',
        questionId: 'q1',
        isCorrect: true,
        difficulty: 'foundation',
      });
    }
    expect(prog.status).not.toBe('mastered');

    // Answering unique questions across multiple difficulties achieves mastered
    prog = recordSkillAttempt(prog, {
      skillId: 'linear-equations',
      questionId: 'q2',
      isCorrect: true,
      difficulty: 'intermediate',
    });
    prog = recordSkillAttempt(prog, {
      skillId: 'linear-equations',
      questionId: 'q3',
      isCorrect: true,
      difficulty: 'intermediate',
    });
    expect(prog.status).toBe('mastered');
    expect(prog.masteryScore).toBeGreaterThanOrEqual(85);
  });

  it('tracks improvement after a skill was previously flagged as needs_improvement', () => {
    let prog = flagSkillAsKnowledgeGap(undefined, 'integer-operations', 1000);
    expect(prog.status).toBe('needs_improvement');

    prog = recordSkillAttempt(prog, { skillId: 'integer-operations', questionId: 'io-1', isCorrect: true, difficulty: 'foundation', timestamp: 2000 });
    prog = recordSkillAttempt(prog, { skillId: 'integer-operations', questionId: 'io-2', isCorrect: true, difficulty: 'foundation', timestamp: 3000 });
    prog = recordSkillAttempt(prog, { skillId: 'integer-operations', questionId: 'io-3', isCorrect: true, difficulty: 'intermediate', timestamp: 4000 });

    expect(prog.status === 'developing' || prog.status === 'mastered').toBe(true);
    expect(prog.improvedAt).not.toBeNull();
  });

  it('evaluates practice challenge completion properly', () => {
    expect(isPracticeChallengeComplete(5, 5, 1, 5)).toBe(true);
    expect(isPracticeChallengeComplete(3, 4, 2, 5)).toBe(true);
    expect(isPracticeChallengeComplete(2, 2, 1, 5)).toBe(false);
  });

  it('safely recovers from corrupted JSON and round-trips export/import', () => {
    const recovered = sanitizeAndMigrateState(null);
    expect(recovered.recovered).toBe(true);
    expect(recovered.state.profile.selectedClass).toBe(8);

    const state = createDefaultState();
    state.profile.displayName = 'Nusrat';
    state.profile.selectedClass = 9;
    const json = exportStateAsJson(state);
    const imported = importStateFromJson(json);
    expect(imported.ok).toBe(true);
    expect(imported.state?.profile.displayName).toBe('Nusrat');
    expect(imported.state?.profile.selectedClass).toBe(9);

    expect(importStateFromJson('{bad json').ok).toBe(false);
  });

  it('audits the entire curriculum, skill, and question database for consistency', () => {
    const skillIds = new Set(SKILLS.map((s) => s.id));
    expect(skillIds.size).toBe(SKILLS.length); // no duplicate skill IDs

    const questionIds = new Set(QUESTIONS.map((q) => q.id));
    expect(questionIds.size).toBe(QUESTIONS.length); // no duplicate question IDs

    // Every skill has at least 5 questions
    for (const sk of SKILLS) {
      const qs = QUESTIONS.filter((q) => q.skillId === sk.id);
      expect(qs.length, `Skill ${sk.id} should have >= 5 questions`).toBeGreaterThanOrEqual(5);
    }

    // Every chapter points to valid skills
    for (const ch of CHAPTERS) {
      expect(skillIds.has(ch.primarySkillId), `Chapter ${ch.id} primarySkillId`).toBe(true);
      for (const sid of ch.skillIds) {
        expect(skillIds.has(sid), `Chapter ${ch.id} skillId ${sid}`).toBe(true);
      }
    }

    // Every question's own correctAnswer must pass its own validator!
    for (const q of QUESTIONS) {
      expect(skillIds.has(q.skillId), `Question ${q.id} skillId`).toBe(true);
      const selfCheck = validateAnswer(q, q.correctAnswer);
      expect(
        selfCheck.status,
        `Question ${q.id} correctAnswer "${q.correctAnswer}" failed self-validation: ${selfCheck.message}`
      ).toBe('correct');
    }
  });
});
