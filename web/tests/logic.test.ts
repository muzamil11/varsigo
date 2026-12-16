// Run with `npm run web:test` from the repository root.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  calculateCumulativeGpa,
  calculateSemester,
  cgpaError,
  emptyCourseRow,
  GRADE_OPTIONS,
  parseSavedGpa,
} from '../src/features/gpa/data';
import { whatsappUrl } from '../src/features/lost-found/data';
import { getPaperFileType } from '../src/features/papers/data';
import {
  computeMetricWinnerId,
  computeOverallWinnerId,
  parseCompareIds,
} from '../src/features/teachers/compare';
import type { TeacherListItem } from '../src/features/teachers/data';
import { friendlyMessage, GENERIC_ERROR_MESSAGE } from '../src/lib/errors';
import { getPostAuthRoute, safeRedirect } from '../src/lib/routing';
import { normalizeUrl } from '../src/lib/url';

const row = (grade: string, creditHours = '3') => ({ ...emptyCourseRow('x'), grade, creditHours });

test('GPA weighs grade points by credit hours', () => {
  const result = calculateSemester([row('A', '3'), row('B', '1')]);
  assert.equal(result.gpa, 15 / 4);
});

test('F counts as zero; ungraded and non-credit courses are left out', () => {
  assert.equal(calculateSemester([row('A'), row('F')]).gpa, 2);
  assert.equal(calculateSemester([row('A'), row(''), row('W'), row('P')]).gpa, 4);
  assert.equal(calculateSemester([row(''), row('A', '0'), row('A', 'abc')]).gpa, null);
});

test('undergraduate scale matches the 2024 regulations', () => {
  const scale = Object.fromEntries(GRADE_OPTIONS.map((g) => [g.code, [g.gradePoint, g.detail]]));
  assert.deepEqual(scale['A+'], [4, '94 to 100']);
  assert.deepEqual(scale.A, [4, '85 to 93']);
  assert.deepEqual(scale['A-'], [3.7, '80 to 84']);
  assert.deepEqual(scale.D, [1, '50 to 53']);
});

test('new CGPA combines both, and needs usable previous figures', () => {
  const semester = calculateSemester([row('A', '15')]);
  assert.equal(calculateCumulativeGpa(semester, '3', '15'), 3.5);
  assert.equal(calculateCumulativeGpa(semester, '0', '15'), 2);
  assert.equal(calculateCumulativeGpa(semester, '', '15'), null);
  assert.equal(calculateCumulativeGpa(semester, '4.5', '15'), null);
  assert.equal(calculateCumulativeGpa(calculateSemester([]), '3', '15'), null);
  assert.ok(cgpaError('4.01'));
  assert.equal(cgpaError('4'), null);
});

test('saved grades from earlier versions are restored with unique ids', () => {
  const saved = parseSavedGpa(
    JSON.stringify({
      courses: [
        { id: 'course-1', name: 'CS', creditHours: '3', grade: 'A' },
        { id: 'course-1', name: 'EE', creditHours: '2', grade: 'nonsense' },
      ],
      previousCgpa: '3.2',
      previousCreditHours: '60',
    }),
  );
  assert.equal(saved?.courses[1].grade, '');
  assert.equal(new Set(saved?.courses.map((c) => c.id)).size, 2);
  assert.equal(saved?.previousCgpa, '3.2');
  for (const bad of [null, '', '{', 'null', '[]', '{"courses":[null]}']) {
    assert.equal(parseSavedGpa(bad), null);
  }
});

const teacher = (id: string, rating: number | null, reviewCount: number, helpfulness = 4) =>
  ({
    id,
    rating,
    reviewCount,
    breakdown: rating === null ? null : { teaching: 4, grading: 4, attendance: 4, helpfulness },
  }) as unknown as TeacherListItem;

test('no teacher is called highest on thin data or a tie', () => {
  assert.equal(computeOverallWinnerId([teacher('a', 5, 1), teacher('b', 3, 9)]), null);
  assert.equal(computeOverallWinnerId([teacher('a', 4, 2), teacher('b', null, 0)]), null);
  assert.equal(computeOverallWinnerId([teacher('a', 4, 2), teacher('b', 4, 9)]), null);
  assert.equal(computeOverallWinnerId([teacher('a', 4.2, 2), teacher('b', 4, 9)]), 'a');
});

test('a dimension nobody rated is not treated as zero', () => {
  const teachers = [teacher('a', 4, 3, 0), teacher('b', 4, 3, 2)];
  assert.equal(computeMetricWinnerId(teachers, 'helpfulness'), null);
});

test('compare links drop invalid and repeated ids', () => {
  const id = (n: number) => `20000000-0000-4000-8000-00000000000${n}`;
  assert.deepEqual(parseCompareIds(`${id(1)},x,${id(1)}, ${id(2)}`), [id(1), id(2)]);
  assert.equal(parseCompareIds([1, 2, 3, 4, 5].map(id).join(',')).length, 4);
  assert.deepEqual(parseCompareIds(null), []);
});

test('after sign-in, only pages on this site are allowed', () => {
  assert.equal(safeRedirect('/teachers/1?x=2#r'), '/teachers/1?x=2#r');
  for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'x', '/login', null]) {
    assert.equal(safeRedirect(bad), null);
  }
});

test('sign-in steps carry the destination forward', () => {
  const user = { name: null } as never;
  assert.equal(
    getPostAuthRoute(user, false, '/teachers?q=a'),
    '/onboarding-name?redirect=%2Fteachers%3Fq%3Da',
  );
  const named = { name: 'S' } as never;
  assert.equal(getPostAuthRoute(named, false, '/teachers'), '/privacy-notice?redirect=%2Fteachers');
  assert.equal(getPostAuthRoute(named, true, '/teachers'), '/teachers');
  assert.equal(getPostAuthRoute(named, true, 'https://evil.example'), '/');
});

test('database errors are not shown to students', (t) => {
  t.mock.method(console, 'error', () => {});
  assert.equal(
    friendlyMessage({ message: 'invalid input syntax for type uuid', code: '22P02' }),
    GENERIC_ERROR_MESSAGE,
  );
  assert.equal(friendlyMessage(new Error('Choose a department.')), 'Choose a department.');
});

test('links and phone numbers people type', () => {
  assert.equal(normalizeUrl('drive.google.com/x'), 'https://drive.google.com/x');
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('notes'), null);
  assert.equal(whatsappUrl('0300 123-4567'), 'https://wa.me/923001234567');
  assert.equal(whatsappUrl('+92 300 1234567'), 'https://wa.me/923001234567');
  assert.equal(whatsappUrl('12345'), null);
});

test('every image format in the library opens as an image', () => {
  for (const ext of ['jpg', 'jpeg', 'PNG', 'webp']) {
    assert.equal(getPaperFileType(`https://x.test/papers/a.${ext}?v=1`), 'image');
  }
  assert.equal(getPaperFileType('https://x.test/papers/a.pdf'), 'pdf');
});
