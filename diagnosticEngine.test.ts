import { describe, expect, it } from 'vitest';
import { SKILLS } from '../../data/skills';
import { QUESTIONS } from '../../data/questions';
import {
  prepareReturnToOriginalQuestion,
  startDiagnosticSession,
  startRemediation,
  submitDiagnosticAnswer,
} from '../diagnostic-engine';
import type { Skill } from '../../types';

describe('Diagnostic Engine', () => {
  it('resolves directly when target skill is answered correctly twice', () => {
    let session = startDiagnosticSession({
      chapterId: 'c8-ch4-linear-equations',
      targetSkillId: 'linear-equations',
      skills: SKILLS,
      questions: QUESTIONS,
      initialQuestionId: 'le-flagship-1',
    });

    expect(session.phase).toBe('initial_assessment');
    expect(session.currentQuestionId).toBe('le-flagship-1');

    session = submitDiagnosticAnswer({
      session,
      isCorrect: true,
      skills: SKILLS,
      questions: QUESTIONS,
      progressMap: {},
    });
    expect(session.phase).toBe('confirming_skill');

    session = submitDiagnosticAnswer({
      session,
      isCorrect: true,
      skills: SKILLS,
      questions: QUESTIONS,
      progressMap: {},
    });
    expect(session.phase).toBe('resolved');
    expect(session.diagnosis?.mistakeType).toBe('none');
    expect(session.diagnosis?.confidence).toBe('high');
  });

  it('safeguards against careless mistakes (1 wrong, then 1 right does NOT force prereq gap)', () => {
    let session = startDiagnosticSession({
      chapterId: 'c8-ch4-linear-equations',
      targetSkillId: 'linear-equations',
      skills: SKILLS,
      questions: QUESTIONS,
      initialQuestionId: 'le-flagship-1',
    });

    session = submitDiagnosticAnswer({
      session,
      isCorrect: false,
      skills: SKILLS,
      questions: QUESTIONS,
      progressMap: {},
    });
    expect(session.phase).toBe('confirming_skill');
    expect(session.currentSkillId).toBe('linear-equations');

    session = submitDiagnosticAnswer({
      session,
      isCorrect: true,
      skills: SKILLS,
      questions: QUESTIONS,
      progressMap: {},
    });
    expect(session.phase).toBe('diagnosis_ready');
    expect(session.diagnosis?.mistakeType).toBe('possible_careless');
    expect(session.diagnosis?.isRootPrerequisite).toBe(false);
  });

  it('investigates prerequisites deeply and pinpoints lowest unsupported prerequisite', () => {
    let session = startDiagnosticSession({
      chapterId: 'c8-ch4-linear-equations',
      targetSkillId: 'linear-equations',
      skills: SKILLS,
      questions: QUESTIONS,
      initialQuestionId: 'le-flagship-1',
    });

    // Fail target skill twice
    for (let i = 0; i < 2; i++) {
      session = submitDiagnosticAnswer({
        session,
        isCorrect: false,
        skills: SKILLS,
        questions: QUESTIONS,
        progressMap: {},
      });
    }

    // Should now investigate a prerequisite skill!
    expect(session.phase).toBe('investigating_prereq');
    expect(session.currentSkillId).not.toBe('linear-equations');
    const firstPrereq = session.currentSkillId;

    // Keep answering wrong until diagnosis completes (respects maxQuestions cap)
    let guard = 0;
    while (session.phase !== 'diagnosis_ready' && guard < 20) {
      session = submitDiagnosticAnswer({
        session,
        isCorrect: false,
        skills: SKILLS,
        questions: QUESTIONS,
        progressMap: {},
      });
      guard++;
    }

    expect(session.phase).toBe('diagnosis_ready');
    expect(session.questionsAsked.length).toBeLessThanOrEqual(session.maxQuestions);
    expect(session.diagnosis?.isRootPrerequisite).toBe(true);
    expect(session.diagnosis?.diagnosedSkillId).not.toBe('linear-equations');
    expect(session.trace.some((t) => t.skillId === firstPrereq)).toBe(true);

    // Remediation -> Return to Original Question -> Pass -> Resolved
    session = startRemediation(session);
    expect(session.phase).toBe('remediation_active');

    session = prepareReturnToOriginalQuestion(session);
    expect(session.phase).toBe('return_attempt');
    expect(session.currentQuestionId).toBe('le-flagship-1');

    session = submitDiagnosticAnswer({
      session,
      isCorrect: true,
      skills: SKILLS,
      questions: QUESTIONS,
      progressMap: {},
    });
    expect(session.phase).toBe('resolved');
    expect(session.returnAttemptPassed).toBe(true);
  });

  it('diagnoses the target skill itself if all prerequisites pass', () => {
    let session = startDiagnosticSession({
      chapterId: 'c8-ch4-linear-equations',
      targetSkillId: 'linear-equations',
      skills: SKILLS,
      questions: QUESTIONS,
      initialQuestionId: 'le-flagship-1',
    });

    // Fail target skill twice
    session = submitDiagnosticAnswer({ session, isCorrect: false, skills: SKILLS, questions: QUESTIONS, progressMap: {} });
    session = submitDiagnosticAnswer({ session, isCorrect: false, skills: SKILLS, questions: QUESTIONS, progressMap: {} });

    // Pass all prerequisite questions
    let guard = 0;
    while (session.phase !== 'diagnosis_ready' && guard < 20) {
      session = submitDiagnosticAnswer({
        session,
        isCorrect: true,
        skills: SKILLS,
        questions: QUESTIONS,
        progressMap: {},
      });
      guard++;
    }

    expect(session.phase).toBe('diagnosis_ready');
    expect(session.diagnosis?.diagnosedSkillId).toBe('linear-equations');
    expect(session.diagnosis?.isRootPrerequisite).toBe(false);
  });

  it('handles missing prerequisite definitions gracefully without crashing', () => {
    const customSkills: Skill[] = [
      {
        ...SKILLS.find((s) => s.id === 'linear-equations')!,
        prerequisites: ['ghost-missing-skill'],
      },
    ];

    let session = startDiagnosticSession({
      chapterId: 'test',
      targetSkillId: 'linear-equations',
      skills: customSkills,
      questions: QUESTIONS,
      initialQuestionId: 'le-flagship-1',
    });

    session = submitDiagnosticAnswer({ session, isCorrect: false, skills: customSkills, questions: QUESTIONS, progressMap: {} });
    session = submitDiagnosticAnswer({ session, isCorrect: false, skills: customSkills, questions: QUESTIONS, progressMap: {} });

    expect(session.phase).toBe('diagnosis_ready');
    expect(session.missingPrerequisites).toContain('ghost-missing-skill');
  });
});
