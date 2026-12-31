export type ClassLevel = 6 | 7 | 8 | 9 | 10;

export type Difficulty = 'foundation' | 'intermediate' | 'advanced';

export type SkillCategory =
  | 'Number Systems'
  | 'Arithmetic'
  | 'Algebra'
  | 'Geometry'
  | 'Mensuration'
  | 'Trigonometry'
  | 'Statistics'
  | 'Sets & Logic';

export type QuestionFormat = 'mcq' | 'numeric' | 'fraction' | 'algebraic';

export type MasteryStatus =
  | 'not_started'
  | 'needs_improvement'
  | 'learning'
  | 'developing'
  | 'mastered';

export type MistakeType =
  | 'none'
  | 'possible_careless'
  | 'conceptual_gap'
  | 'insufficient_evidence';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type ThemeMode = 'light' | 'dark' | 'system';

export type CurriculumAlignmentStatus =
  | 'nctb-aligned-review-required'
  | 'verified'
  | 'international-draft';

export interface WorkedExample {
  title: string;
  problem: string;
  steps: string[];
  finalAnswer: string;
}

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  classLevel: ClassLevel;
  prerequisites: string[];
  difficulty: Difficulty;
  description: string;
  shortExplanation: string;
  keyRules: string[];
  workedExample: WorkedExample;
  curriculumTag: string;
  curriculumStatus: CurriculumAlignmentStatus;
  /** Optional explicit question IDs populated or indexed dynamically */
  questions?: string[];
}

export interface QuestionOption {
  id: string;
  label: string;
  value: string;
}

export interface Question {
  id: string;
  skillId: string;
  difficulty: Difficulty;
  format: QuestionFormat;
  text: string;
  /** Optional math expression displayed prominently below prompt */
  expression?: string;
  options?: QuestionOption[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  hints: string[];
  explanation: string;
  /** Optional hint keyed by common wrong value */
  errorHints?: Record<string, string>;
  prerequisiteRefs?: string[];
  usedFor?: 'diagnostic' | 'practice' | 'both';
  /** Format placeholder helper */
  inputPlaceholder?: string;
  unit?: string;
}

export interface Chapter {
  id: string;
  classLevel: ClassLevel;
  number: number;
  title: string;
  category: SkillCategory;
  description: string;
  difficulty: Difficulty;
  primarySkillId: string;
  skillIds: string[];
  estimatedMinutes: number;
  curriculumStatus: CurriculumAlignmentStatus;
  reviewNote?: string;
}

export interface AnswerValidationResult {
  status: 'correct' | 'incorrect' | 'invalid';
  normalizedInput: string;
  expectedDisplay: string;
  message: string;
  matchedRule: string;
  errorCode?:
    | 'empty'
    | 'invalid_chars'
    | 'unbalanced_parens'
    | 'division_by_zero'
    | 'unsupported_format'
    | 'parse_error';
}

export interface AttemptRecord {
  id: string;
  timestamp: number;
  questionId: string;
  skillId: string;
  chapterId?: string;
  mode: 'diagnostic' | 'practice' | 'return_attempt';
  submittedAnswer: string;
  isCorrect: boolean;
  difficulty: Difficulty;
  hintsUsed: number;
  sessionId?: string;
}

export interface SkillProgress {
  skillId: string;
  attempts: number;
  correct: number;
  incorrect: number;
  currentStreak: number;
  bestStreak: number;
  recentResults: boolean[]; // latest up to 10 attempts
  uniqueQuestionsCorrect: string[];
  difficultiesMastered: Difficulty[];
  masteryScore: number; // 0-100
  status: MasteryStatus;
  lastPracticedAt: number | null;
  lastDiagnosedGapAt: number | null;
  previouslyNeedsImprovement?: boolean;
  improvedAt?: number | null;
}

export interface InvestigationStep {
  stepNumber: number;
  skillId: string;
  questionId: string;
  result: 'correct' | 'incorrect' | 'skipped' | 'missing_data';
  depth: number;
  reason: string;
  phase: DiagnosticPhase;
  timestamp: number;
}

export type DiagnosticPhase =
  | 'idle'
  | 'initial_assessment'
  | 'confirming_skill'
  | 'investigating_prereq'
  | 'confirming_prereq'
  | 'diagnosis_ready'
  | 'remediation_active'
  | 'return_attempt'
  | 'resolved'
  | 'unable_to_diagnose';

export interface DiagnosisResult {
  diagnosedSkillId: string;
  targetSkillId: string;
  originalQuestionId: string;
  isRootPrerequisite: boolean;
  mistakeType: MistakeType;
  confidence: ConfidenceLevel;
  summary: string;
  evidence: string[];
  testedSkills: {
    skillId: string;
    attempts: number;
    correct: number;
    status: 'passed' | 'struggled' | 'uncertain' | 'missing';
  }[];
  missingPrerequisites: string[];
  cycleWarnings: string[][];
}

export interface DiagnosticSession {
  id: string;
  chapterId: string;
  targetSkillId: string;
  originalQuestionId: string;
  phase: DiagnosticPhase;
  currentSkillId: string;
  currentQuestionId: string | null;
  currentDepth: number;
  maxDepth: number;
  maxQuestions: number;
  questionsAsked: string[];
  /** Per-skill evidence gathered within this session */
  skillEvidence: Record<
    string,
    {
      attempts: number;
      correct: number;
      incorrect: number;
      questionIds: string[];
    }
  >;
  /** Pending prerequisite queue ordered by depth & risk */
  prereqQueue: Array<{ skillId: string; depth: number; parentSkillId: string }>;
  visitedSkills: string[];
  /** Skills confirmed struggling during traversal; lowest depth-highest gap wins */
  confirmedGapSkills: Array<{ skillId: string; depth: number }>;
  missingPrerequisites: string[];
  cycleWarnings: string[][];
  trace: InvestigationStep[];
  diagnosis: DiagnosisResult | null;
  startedAt: number;
  completedAt: number | null;
  returnAttemptPassed: boolean | null;
  /** Keep track of active remediation skill */
  remediationSkillId: string | null;
}

export interface DiagnosticHistoryEntry {
  id: string;
  chapterId: string;
  targetSkillId: string;
  diagnosedSkillId: string | null;
  originalQuestionId: string;
  mistakeType: MistakeType;
  confidence: ConfidenceLevel;
  outcome: 'mastered_directly' | 'gap_resolved' | 'gap_identified' | 'inconclusive';
  questionsAskedCount: number;
  startedAt: number;
  completedAt: number;
}

export interface PracticeSessionSummary {
  id: string;
  skillId: string;
  startedAt: number;
  completedAt: number;
  questionsAnswered: number;
  correctCount: number;
  challengeCompleted: boolean;
  newStatus: MasteryStatus;
  newScore: number;
  linkedDiagnosticId?: string;
}

export interface StudentProfile {
  displayName: string;
  selectedClass: ClassLevel;
  onboarded: boolean;
  joinedAt: number;
  dailyGoalMinutes: number;
}

export interface StudentSettings {
  theme: ThemeMode;
  soundEnabled: boolean;
  showWorkedExamplesByDefault: boolean;
  reducedMotion: boolean;
  autoAdvanceOnCorrect: boolean;
}

export interface MathRootState {
  schemaVersion: number;
  profile: StudentProfile;
  settings: StudentSettings;
  skillProgress: Record<string, SkillProgress>;
  attemptHistory: AttemptRecord[];
  diagnosticHistory: DiagnosticHistoryEntry[];
  practiceHistory: PracticeSessionSummary[];
  activeDiagnostic: DiagnosticSession | null;
  lastActiveChapterId: string | null;
  lastActiveSkillId: string | null;
  storageWarning: string | null;
}

export type RoutePath =
  | { page: 'dashboard' }
  | { page: 'curriculum'; classLevel?: ClassLevel }
  | { page: 'diagnostic'; chapterId?: string }
  | { page: 'skill-map'; focusSkillId?: string }
  | { page: 'practice'; skillId?: string; diagnosticId?: string }
  | { page: 'analytics' }
  | { page: 'profile' };
