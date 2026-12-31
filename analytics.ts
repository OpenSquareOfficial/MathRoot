import type {
  Chapter,
  ClassLevel,
  MathRootState,
  Skill,
  SkillCategory,
  SkillProgress,
} from '../types';
import { CHAPTERS } from '../data/curriculum';
import { SKILLS } from '../data/skills';

export interface CategoryMasteryStat {
  category: SkillCategory;
  skillCount: number;
  masteredCount: number;
  attemptedCount: number;
  avgMastery: number;
}

export interface AccuracyBucket {
  label: string;
  attempts: number;
  correct: number;
  accuracy: number;
}

export interface Recommendation {
  id: string;
  type: 'resume_diagnostic' | 'fix_gap' | 'recommended_chapter' | 'practice_skill';
  title: string;
  description: string;
  ctaLabel: string;
  chapterId?: string;
  skillId?: string;
  priority: number;
}

export interface StudentAnalytics {
  totalAttempts: number;
  totalCorrect: number;
  overallAccuracy: number;
  skillsMastered: number;
  skillsDeveloping: number;
  skillsLearning: number;
  skillsNeedsImprovement: number;
  skillsNotStarted: number;
  totalSkills: number;
  overallMasteryPercent: number;
  classMasteryPercent: number;
  classSkillsCount: number;
  classMasteredCount: number;
  categoryStats: CategoryMasteryStat[];
  accuracyTrend: AccuracyBucket[];
  strongSkills: Array<{ skill: Skill; progress: SkillProgress }>;
  weakSkills: Array<{ skill: Skill; progress: SkillProgress }>;
  recentlyImproved: Array<{ skill: Skill; progress: SkillProgress }>;
  recommendations: Recommendation[];
}

export function computeChapterProgress(
  chapter: Chapter,
  progressMap: Record<string, SkillProgress>
): { percent: number; mastered: number; total: number; needsImprovement: boolean } {
  const total = chapter.skillIds.length;
  if (total === 0) return { percent: 0, mastered: 0, total: 0, needsImprovement: false };
  let scoreSum = 0;
  let mastered = 0;
  let needsImprovement = false;
  for (const sid of chapter.skillIds) {
    const p = progressMap[sid];
    if (p) {
      scoreSum += p.masteryScore;
      if (p.status === 'mastered') mastered++;
      if (p.status === 'needs_improvement') needsImprovement = true;
    }
  }
  return {
    percent: Math.round(scoreSum / total),
    mastered,
    total,
    needsImprovement,
  };
}

export function computeStudentAnalytics(
  state: MathRootState,
  allSkills: Skill[] = SKILLS,
  allChapters: Chapter[] = CHAPTERS
): StudentAnalytics {
  const totalAttempts = state.attemptHistory.length;
  const totalCorrect = state.attemptHistory.filter((a) => a.isCorrect).length;
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  let skillsMastered = 0;
  let skillsDeveloping = 0;
  let skillsLearning = 0;
  let skillsNeedsImprovement = 0;
  let masteryScoreSum = 0;

  const classLevel: ClassLevel = state.profile.selectedClass;
  const classSkills = allSkills.filter((s) => s.classLevel === classLevel);
  let classScoreSum = 0;
  let classMasteredCount = 0;

  const catBuckets = new Map<
    SkillCategory,
    { skillCount: number; masteredCount: number; attemptedCount: number; sum: number }
  >();

  const strongSkills: Array<{ skill: Skill; progress: SkillProgress }> = [];
  const weakSkills: Array<{ skill: Skill; progress: SkillProgress }> = [];
  const recentlyImproved: Array<{ skill: Skill; progress: SkillProgress }> = [];

  for (const skill of allSkills) {
    const prog = state.skillProgress[skill.id];
    const bucket = catBuckets.get(skill.category) ?? {
      skillCount: 0,
      masteredCount: 0,
      attemptedCount: 0,
      sum: 0,
    };
    bucket.skillCount++;

    if (prog) {
      masteryScoreSum += prog.masteryScore;
      bucket.sum += prog.masteryScore;
      if (prog.attempts > 0) bucket.attemptedCount++;

      if (prog.status === 'mastered') {
        skillsMastered++;
        bucket.masteredCount++;
      } else if (prog.status === 'developing') {
        skillsDeveloping++;
      } else if (prog.status === 'learning') {
        skillsLearning++;
      } else if (prog.status === 'needs_improvement') {
        skillsNeedsImprovement++;
      }

      if (prog.attempts >= 2 && prog.masteryScore >= 70) {
        strongSkills.push({ skill, progress: prog });
      }
      if (prog.status === 'needs_improvement') {
        weakSkills.push({ skill, progress: prog });
      }
      if (prog.improvedAt) {
        recentlyImproved.push({ skill, progress: prog });
      }

      if (skill.classLevel === classLevel) {
        classScoreSum += prog.masteryScore;
        if (prog.status === 'mastered') classMasteredCount++;
      }
    }

    catBuckets.set(skill.category, bucket);
  }

  const skillsNotStarted =
    allSkills.length -
    (skillsMastered + skillsDeveloping + skillsLearning + skillsNeedsImprovement);

  const categoryStats: CategoryMasteryStat[] = Array.from(catBuckets.entries())
    .map(([category, b]) => ({
      category,
      skillCount: b.skillCount,
      masteredCount: b.masteredCount,
      attemptedCount: b.attemptedCount,
      avgMastery: Math.round(b.sum / Math.max(1, b.skillCount)),
    }))
    .sort((a, b) => b.skillCount - a.skillCount);

  // Build real accuracy trend by grouping attempts into up to 8 chronological sessions/windows
  const accuracyTrend: AccuracyBucket[] = [];
  if (totalAttempts > 0) {
    const chunkSize = Math.max(1, Math.ceil(totalAttempts / 7));
    for (let i = 0; i < totalAttempts; i += chunkSize) {
      const slice = state.attemptHistory.slice(i, i + chunkSize);
      const corr = slice.filter((a) => a.isCorrect).length;
      const idx = Math.floor(i / chunkSize) + 1;
      accuracyTrend.push({
        label: totalAttempts <= 7 ? `Q${idx}` : `B${idx}`,
        attempts: slice.length,
        correct: corr,
        accuracy: Math.round((corr / slice.length) * 100),
      });
    }
  }

  strongSkills.sort((a, b) => b.progress.masteryScore - a.progress.masteryScore);
  weakSkills.sort((a, b) => a.progress.masteryScore - b.progress.masteryScore);
  recentlyImproved.sort((a, b) => (b.progress.improvedAt ?? 0) - (a.progress.improvedAt ?? 0));

  // Build actionable learning recommendations
  const recommendations: Recommendation[] = [];

  if (
    state.activeDiagnostic &&
    state.activeDiagnostic.phase !== 'resolved' &&
    state.activeDiagnostic.phase !== 'unable_to_diagnose'
  ) {
    const diag = state.activeDiagnostic;
    const ch = allChapters.find((c) => c.id === diag.chapterId);
    recommendations.push({
      id: 'rec-active-diag',
      type: 'resume_diagnostic',
      title: `Resume ${ch?.title ?? 'Diagnostic Session'}`,
      description:
        diag.phase === 'remediation_active'
          ? 'Finish your targeted prerequisite practice and return to the original question.'
          : diag.phase === 'return_attempt'
            ? 'You are ready to re-attempt the original diagnostic question.'
            : 'Pick up your root-cause investigation right where you left off.',
      ctaLabel: 'Resume Now',
      chapterId: diag.chapterId,
      priority: 1,
    });
  }

  for (const w of weakSkills.slice(0, 2)) {
    recommendations.push({
      id: `rec-weak-${w.skill.id}`,
      type: 'fix_gap',
      title: `Strengthen ${w.skill.name}`,
      description: `Diagnosed as needing improvement (Class ${w.skill.classLevel} · ${w.progress.masteryScore}% mastery).`,
      ctaLabel: 'Practice Skill',
      skillId: w.skill.id,
      priority: 2,
    });
  }

  // Flagship suggestion if user is in Class 8 and hasn't done Linear Equations yet
  const linearEqChapter = allChapters.find((c) => c.id === 'c8-ch4-linear-equations');
  if (
    linearEqChapter &&
    !state.skillProgress['linear-equations'] &&
    recommendations.length < 3
  ) {
    recommendations.push({
      id: 'rec-flagship-le',
      type: 'recommended_chapter',
      title: 'Try Diagnostic: Linear Equations (3x − 4 = 11)',
      description: 'Experience how MathRoot investigates prerequisites to find hidden knowledge gaps.',
      ctaLabel: 'Start Diagnostic',
      chapterId: linearEqChapter.id,
      priority: 3,
    });
  }

  // Next unstarted chapter in student's class
  const classChapters = allChapters.filter((c) => c.classLevel === classLevel);
  const nextChapter = classChapters.find((ch) => {
    const cp = computeChapterProgress(ch, state.skillProgress);
    return cp.percent < 85 && ch.id !== 'c8-ch4-linear-equations';
  });
  if (nextChapter && recommendations.length < 3) {
    recommendations.push({
      id: `rec-ch-${nextChapter.id}`,
      type: 'recommended_chapter',
      title: `Diagnose Class ${classLevel}: ${nextChapter.title}`,
      description: nextChapter.description,
      ctaLabel: 'Launch Diagnostic',
      chapterId: nextChapter.id,
      priority: 4,
    });
  }

  // Developing skill to push to mastery
  const developingSkill = allSkills.find(
    (s) => state.skillProgress[s.id]?.status === 'developing'
  );
  if (developingSkill && recommendations.length < 3) {
    recommendations.push({
      id: `rec-dev-${developingSkill.id}`,
      type: 'practice_skill',
      title: `Push ${developingSkill.name} to Mastery`,
      description: `You are at ${state.skillProgress[developingSkill.id].masteryScore}% — complete a short challenge to master it.`,
      ctaLabel: 'Continue Practice',
      skillId: developingSkill.id,
      priority: 5,
    });
  }

  return {
    totalAttempts,
    totalCorrect,
    overallAccuracy,
    skillsMastered,
    skillsDeveloping,
    skillsLearning,
    skillsNeedsImprovement,
    skillsNotStarted,
    totalSkills: allSkills.length,
    overallMasteryPercent: Math.round(masteryScoreSum / Math.max(1, allSkills.length)),
    classMasteryPercent: Math.round(classScoreSum / Math.max(1, classSkills.length)),
    classSkillsCount: classSkills.length,
    classMasteredCount,
    categoryStats,
    accuracyTrend,
    strongSkills: strongSkills.slice(0, 5),
    weakSkills: weakSkills.slice(0, 5),
    recentlyImproved: recentlyImproved.slice(0, 5),
    recommendations: recommendations.sort((a, b) => a.priority - b.priority).slice(0, 3),
  };
}
