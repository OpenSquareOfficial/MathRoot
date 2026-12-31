import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  ClassLevel,
  DiagnosticHistoryEntry,
  DiagnosticSession,
  MathRootState,
  PracticeSessionSummary,
  Question,
  RoutePath,
  StudentProfile,
  StudentSettings,
} from '../types';
import { CHAPTERS, getChapterById } from '../data/curriculum';
import { QUESTIONS } from '../data/questions';
import { SKILLS } from '../data/skills';
import {
  flagSkillAsKnowledgeGap,
  prepareReturnToOriginalQuestion,
  recordSkillAttempt,
  startDiagnosticSession,
  startRemediation,
  submitDiagnosticAnswer,
} from '../engine';
import {
  createDefaultState,
  defaultStorageAdapter,
} from '../services/storage';
import { playFeedbackTone } from '../utils/sound';
import { parseHashToRoute, routeToHash } from './router';

export interface ToastMessage {
  id: string;
  text: string;
  kind: 'info' | 'success' | 'warning';
}

interface AppContextValue {
  state: MathRootState;
  route: RoutePath;
  navigate: (route: RoutePath) => void;
  toasts: ToastMessage[];
  pushToast: (text: string, kind?: ToastMessage['kind']) => void;
  dismissToast: (id: string) => void;
  dismissStorageWarning: () => void;

  // Profile & Settings
  updateProfile: (patch: Partial<StudentProfile>) => void;
  updateSettings: (patch: Partial<StudentSettings>) => void;
  completeOnboarding: (displayName: string, selectedClass: ClassLevel) => void;
  replaceState: (next: MathRootState) => void;
  resetAllProgress: () => void;

  // Diagnostic Lifecycle
  launchDiagnostic: (chapterId: string, initialQuestionId?: string) => void;
  answerActiveDiagnostic: (params: {
    question: Question;
    submittedAnswer: string;
    isCorrect: boolean;
    hintsUsed: number;
  }) => DiagnosticSession | null;
  beginDiagnosticRemediation: (skillId?: string) => void;
  returnToOriginalDiagnosticQuestion: () => void;
  clearActiveDiagnostic: () => void;

  // Practice Recording
  recordPracticeAnswer: (params: {
    question: Question;
    submittedAnswer: string;
    isCorrect: boolean;
    hintsUsed: number;
    sessionId: string;
  }) => void;
  completePracticeSession: (summary: PracticeSessionSummary) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MathRootState>(() => {
    const { state: loaded, warning } = defaultStorageAdapter.load();
    return warning ? { ...loaded, storageWarning: warning } : loaded;
  });

  const [route, setRoute] = useState<RoutePath>(() =>
    typeof window !== 'undefined' ? parseHashToRoute(window.location.hash) : { page: 'dashboard' }
  );

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, kind: ToastMessage['kind'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Persist state whenever it updates
  useEffect(() => {
    const res = defaultStorageAdapter.save(state);
    if (!res.ok && res.error) {
      // Avoid infinite loops: only toast once if needed
    }
  }, [state]);

  // Apply theme & reduced motion on documentElement
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const mode = state.settings.theme;
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
      root.setAttribute('data-theme', resolved);
      root.classList.toggle('reduced-motion', state.settings.reducedMotion);
    };
    apply();

    if (state.settings.theme === 'system' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [state.settings.theme, state.settings.reducedMotion]);

  // Sync hash routing
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((nextRoute: RoutePath) => {
    const targetHash = routeToHash(nextRoute);
    if (typeof window !== 'undefined') {
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setRoute(nextRoute);
  }, []);

  const dismissStorageWarning = useCallback(() => {
    setState((prev) => ({ ...prev, storageWarning: null }));
  }, []);

  const updateProfile = useCallback((patch: Partial<StudentProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<StudentSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const completeOnboarding = useCallback(
    (displayName: string, selectedClass: ClassLevel) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          displayName: displayName.trim() || 'Student',
          selectedClass,
          onboarded: true,
        },
      }));
      pushToast(`Welcome to MathRoot, ${displayName.trim() || 'Student'}!`, 'success');
    },
    [pushToast]
  );

  const replaceState = useCallback(
    (next: MathRootState) => {
      setState({ ...next, storageWarning: null });
      pushToast('Progress backup imported successfully.', 'success');
    },
    [pushToast]
  );

  const resetAllProgress = useCallback(() => {
    defaultStorageAdapter.clear();
    setState((prev) => ({
      ...createDefaultState(),
      profile: {
        ...prev.profile,
        onboarded: true,
      },
      settings: prev.settings,
    }));
    pushToast('All learning progress has been reset.', 'warning');
  }, [pushToast]);

  const launchDiagnostic = useCallback(
    (chapterId: string, initialQuestionId?: string) => {
      const chapter = getChapterById(chapterId) ?? CHAPTERS[0];
      if (!chapter) return;

      // For the flagship Linear Equations chapter, default to the 3x - 4 = 11 problem
      const preferredInitialId =
        initialQuestionId ??
        (chapter.id === 'c8-ch4-linear-equations' ? 'le-flagship-1' : undefined);

      const session = startDiagnosticSession({
        chapterId: chapter.id,
        targetSkillId: chapter.primarySkillId,
        skills: SKILLS,
        questions: QUESTIONS,
        initialQuestionId: preferredInitialId,
      });

      setState((prev) => ({
        ...prev,
        activeDiagnostic: session,
        lastActiveChapterId: chapter.id,
        lastActiveSkillId: chapter.primarySkillId,
      }));
      navigate({ page: 'diagnostic', chapterId: chapter.id });
    },
    [navigate]
  );

  const answerActiveDiagnostic = useCallback(
    (params: {
      question: Question;
      submittedAnswer: string;
      isCorrect: boolean;
      hintsUsed: number;
    }): DiagnosticSession | null => {
      let resultingSession: DiagnosticSession | null = null;
      setState((prev) => {
        if (!prev.activeDiagnostic) return prev;
        const ts = Date.now();
        const isReturn = prev.activeDiagnostic.phase === 'return_attempt';

        const updatedSkillProgress = {
          ...prev.skillProgress,
          [params.question.skillId]: recordSkillAttempt(
            prev.skillProgress[params.question.skillId],
            {
              skillId: params.question.skillId,
              questionId: params.question.id,
              isCorrect: params.isCorrect,
              difficulty: params.question.difficulty,
              timestamp: ts,
            }
          ),
        };

        const nextSession = submitDiagnosticAnswer({
          session: prev.activeDiagnostic,
          isCorrect: params.isCorrect,
          skills: SKILLS,
          questions: QUESTIONS,
          progressMap: updatedSkillProgress,
        });
        resultingSession = nextSession;

        // If diagnosis just identified a conceptual gap, mark that skill clearly on the Skill Map
        if (
          nextSession.phase === 'diagnosis_ready' &&
          nextSession.diagnosis &&
          nextSession.diagnosis.mistakeType === 'conceptual_gap'
        ) {
          const gapId = nextSession.diagnosis.diagnosedSkillId;
          updatedSkillProgress[gapId] = flagSkillAsKnowledgeGap(
            updatedSkillProgress[gapId],
            gapId,
            ts
          );
        }

        const attemptRecord = {
          id: `att_${ts}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: ts,
          questionId: params.question.id,
          skillId: params.question.skillId,
          chapterId: prev.activeDiagnostic.chapterId,
          mode: (isReturn ? 'return_attempt' : 'diagnostic') as 'diagnostic' | 'return_attempt',
          submittedAnswer: params.submittedAnswer,
          isCorrect: params.isCorrect,
          difficulty: params.question.difficulty,
          hintsUsed: params.hintsUsed,
          sessionId: prev.activeDiagnostic.id,
        };

        // Append diagnostic history entry when resolved or diagnosed
        let nextDiagHistory = prev.diagnosticHistory;
        if (nextSession.phase === 'resolved' || (nextSession.phase === 'diagnosis_ready' && prev.activeDiagnostic.phase !== 'diagnosis_ready')) {
          const outcome: DiagnosticHistoryEntry['outcome'] =
            nextSession.phase === 'resolved'
              ? isReturn
                ? 'gap_resolved'
                : 'mastered_directly'
              : nextSession.diagnosis?.mistakeType === 'insufficient_evidence'
                ? 'inconclusive'
                : 'gap_identified';

          const entry: DiagnosticHistoryEntry = {
            id: `${nextSession.id}_${ts}`,
            chapterId: nextSession.chapterId,
            targetSkillId: nextSession.targetSkillId,
            diagnosedSkillId: nextSession.diagnosis?.diagnosedSkillId ?? null,
            originalQuestionId: nextSession.originalQuestionId,
            mistakeType: nextSession.diagnosis?.mistakeType ?? 'none',
            confidence: nextSession.diagnosis?.confidence ?? 'medium',
            outcome,
            questionsAskedCount: nextSession.questionsAsked.length,
            startedAt: nextSession.startedAt,
            completedAt: ts,
          };
          nextDiagHistory = [entry, ...prev.diagnosticHistory].slice(0, 100);
        }

        playFeedbackTone(
          nextSession.phase === 'resolved'
            ? 'complete'
            : params.isCorrect
              ? 'correct'
              : 'incorrect',
          prev.settings.soundEnabled
        );

        return {
          ...prev,
          skillProgress: updatedSkillProgress,
          attemptHistory: [...prev.attemptHistory, attemptRecord].slice(-500),
          diagnosticHistory: nextDiagHistory,
          activeDiagnostic: nextSession,
        };
      });
      return resultingSession;
    },
    []
  );

  const beginDiagnosticRemediation = useCallback(
    (skillId?: string) => {
      setState((prev) => {
        if (!prev.activeDiagnostic) return prev;
        const targetSkill =
          skillId ??
          prev.activeDiagnostic.diagnosis?.diagnosedSkillId ??
          prev.activeDiagnostic.targetSkillId;
        const updated = startRemediation(prev.activeDiagnostic, targetSkill);
        return {
          ...prev,
          activeDiagnostic: updated,
          lastActiveSkillId: targetSkill,
        };
      });
      const activeDiag = state.activeDiagnostic;
      const targetSkill =
        skillId ?? activeDiag?.diagnosis?.diagnosedSkillId ?? activeDiag?.targetSkillId;
      if (targetSkill) {
        navigate({ page: 'practice', skillId: targetSkill, diagnosticId: activeDiag?.id });
      }
    },
    [navigate, state.activeDiagnostic]
  );

  const returnToOriginalDiagnosticQuestion = useCallback(() => {
    setState((prev) => {
      if (!prev.activeDiagnostic) return prev;
      return {
        ...prev,
        activeDiagnostic: prepareReturnToOriginalQuestion(prev.activeDiagnostic),
      };
    });
    const chapterId = state.activeDiagnostic?.chapterId;
    navigate({ page: 'diagnostic', chapterId });
    pushToast('Returned to your original diagnostic question!', 'info');
  }, [navigate, pushToast, state.activeDiagnostic?.chapterId]);

  const clearActiveDiagnostic = useCallback(() => {
    setState((prev) => ({ ...prev, activeDiagnostic: null }));
  }, []);

  const recordPracticeAnswer = useCallback(
    (params: {
      question: Question;
      submittedAnswer: string;
      isCorrect: boolean;
      hintsUsed: number;
      sessionId: string;
    }) => {
      setState((prev) => {
        const ts = Date.now();
        const updatedProg = recordSkillAttempt(prev.skillProgress[params.question.skillId], {
          skillId: params.question.skillId,
          questionId: params.question.id,
          isCorrect: params.isCorrect,
          difficulty: params.question.difficulty,
          timestamp: ts,
        });

        playFeedbackTone(params.isCorrect ? 'correct' : 'incorrect', prev.settings.soundEnabled);

        return {
          ...prev,
          skillProgress: {
            ...prev.skillProgress,
            [params.question.skillId]: updatedProg,
          },
          attemptHistory: [
            ...prev.attemptHistory,
            {
              id: `att_${ts}_${Math.random().toString(36).slice(2, 6)}`,
              timestamp: ts,
              questionId: params.question.id,
              skillId: params.question.skillId,
              mode: 'practice' as const,
              submittedAnswer: params.submittedAnswer,
              isCorrect: params.isCorrect,
              difficulty: params.question.difficulty,
              hintsUsed: params.hintsUsed,
              sessionId: params.sessionId,
            },
          ].slice(-500),
          lastActiveSkillId: params.question.skillId,
        };
      });
    },
    []
  );

  const completePracticeSession = useCallback(
    (summary: PracticeSessionSummary) => {
      setState((prev) => {
        playFeedbackTone('complete', prev.settings.soundEnabled);
        return {
          ...prev,
          practiceHistory: [summary, ...prev.practiceHistory].slice(0, 100),
        };
      });
      pushToast('Mastery challenge completed! Great work.', 'success');
    },
    [pushToast]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      route,
      navigate,
      toasts,
      pushToast,
      dismissToast,
      dismissStorageWarning,
      updateProfile,
      updateSettings,
      completeOnboarding,
      replaceState,
      resetAllProgress,
      launchDiagnostic,
      answerActiveDiagnostic,
      beginDiagnosticRemediation,
      returnToOriginalDiagnosticQuestion,
      clearActiveDiagnostic,
      recordPracticeAnswer,
      completePracticeSession,
    }),
    [
      state,
      route,
      navigate,
      toasts,
      pushToast,
      dismissToast,
      dismissStorageWarning,
      updateProfile,
      updateSettings,
      completeOnboarding,
      replaceState,
      resetAllProgress,
      launchDiagnostic,
      answerActiveDiagnostic,
      beginDiagnosticRemediation,
      returnToOriginalDiagnosticQuestion,
      clearActiveDiagnostic,
      recordPracticeAnswer,
      completePracticeSession,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
