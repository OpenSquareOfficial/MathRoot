import type { ClassLevel, RoutePath } from '../types';

export function routeToHash(route: RoutePath): string {
  switch (route.page) {
    case 'dashboard':
      return '#/';
    case 'curriculum':
      return route.classLevel ? `#/curriculum/${route.classLevel}` : '#/curriculum';
    case 'diagnostic':
      return route.chapterId ? `#/diagnostic/${encodeURIComponent(route.chapterId)}` : '#/diagnostic';
    case 'skill-map':
      return route.focusSkillId
        ? `#/skill-map/${encodeURIComponent(route.focusSkillId)}`
        : '#/skill-map';
    case 'practice': {
      const base = route.skillId
        ? `#/practice/${encodeURIComponent(route.skillId)}`
        : '#/practice';
      return route.diagnosticId
        ? `${base}?diagnostic=${encodeURIComponent(route.diagnosticId)}`
        : base;
    }
    case 'analytics':
      return '#/analytics';
    case 'profile':
      return '#/profile';
  }
}

export function parseHashToRoute(hash: string): RoutePath {
  const cleaned = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart ?? '');

  if (segments.length === 0) return { page: 'dashboard' };

  const head = segments[0];
  const arg = segments[1] ? decodeURIComponent(segments[1]) : undefined;

  switch (head) {
    case 'curriculum': {
      const lvl = arg ? Number(arg) : undefined;
      if (lvl === 6 || lvl === 7 || lvl === 8 || lvl === 9 || lvl === 10) {
        return { page: 'curriculum', classLevel: lvl as ClassLevel };
      }
      return { page: 'curriculum' };
    }
    case 'diagnostic':
      return { page: 'diagnostic', chapterId: arg };
    case 'skill-map':
      return { page: 'skill-map', focusSkillId: arg };
    case 'practice':
      return {
        page: 'practice',
        skillId: arg,
        diagnosticId: params.get('diagnostic') ?? undefined,
      };
    case 'analytics':
      return { page: 'analytics' };
    case 'profile':
      return { page: 'profile' };
    default:
      return { page: 'dashboard' };
  }
}
