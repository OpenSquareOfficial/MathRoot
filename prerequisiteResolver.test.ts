import { describe, expect, it } from 'vitest';
import { SKILLS } from '../../data/skills';
import {
  buildSkillMap,
  computeGraphLayers,
  detectCircularDependencies,
  findMissingPrerequisites,
  getAllAncestors,
  getDirectDependents,
  validateSkillGraph,
} from '../prerequisite-resolver';
import type { Skill } from '../../types';

const makeSkill = (id: string, prerequisites: string[]): Skill => ({
  id,
  name: id,
  category: 'Algebra',
  classLevel: 8,
  prerequisites,
  difficulty: 'intermediate',
  description: '',
  shortExplanation: '',
  keyRules: [],
  workedExample: { title: '', problem: '', steps: [], finalAnswer: '' },
  curriculumTag: 'TEST',
  curriculumStatus: 'verified',
});

describe('Prerequisite Resolver', () => {
  it('verifies production MathRoot skill graph has zero cycles and zero missing prerequisites', () => {
    const report = validateSkillGraph(SKILLS);
    expect(report.cycles).toEqual([]);
    expect(report.missingPrerequisites).toEqual([]);
    expect(report.isValid).toBe(true);
  });

  it('detects circular dependencies accurately', () => {
    const cyclic = [
      makeSkill('a', ['b']),
      makeSkill('b', ['c']),
      makeSkill('c', ['a']),
    ];
    const cycles = detectCircularDependencies(cyclic);
    expect(cycles.length).toBeGreaterThan(0);
    expect(cycles[0]).toContain('a');
    expect(cycles[0]).toContain('b');
    expect(cycles[0]).toContain('c');
  });

  it('detects missing prerequisite references gracefully', () => {
    const broken = [makeSkill('a', ['non-existent-skill'])];
    const missing = findMissingPrerequisites(broken);
    expect(missing).toEqual([{ skillId: 'a', missingId: 'non-existent-skill' }]);
  });

  it('computes topological layers and ancestor chains for linear-equations', () => {
    const map = buildSkillMap(SKILLS);
    const layers = computeGraphLayers(SKILLS);
    expect(layers.get('whole-number-ops')).toBe(0);
    expect(layers.get('linear-equations')!).toBeGreaterThan(layers.get('integer-operations')!);

    const ancestors = getAllAncestors('linear-equations', map).map((a) => a.skillId);
    expect(ancestors).toContain('integer-operations');
    expect(ancestors).toContain('integers-intro');
    expect(ancestors).toContain('basic-equality');
    expect(ancestors).toContain('algebraic-expressions');

    const deps = getDirectDependents('linear-equations', SKILLS).map((s) => s.id);
    expect(deps).toContain('simultaneous-equations');
    expect(deps).toContain('quadratic-equations');
  });

  it('handles cycle protection in computeGraphLayers without infinite recursion', () => {
    const cyclic = [makeSkill('x', ['y']), makeSkill('y', ['x'])];
    const layers = computeGraphLayers(cyclic);
    expect(layers.has('x')).toBe(true);
    expect(layers.has('y')).toBe(true);
  });
});
