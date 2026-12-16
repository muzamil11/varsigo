// Logic for the Compare teachers page: how positive each teacher's reviews are,
// and whether one can be called highest without overclaiming from thin data.
//
// The winner/metric helpers below only touch rating/reviewCount/breakdown,
// so they take the lighter `TeacherListItem` shape rather than the full
// `TeacherDetail` — the public numeric comparison sections render from
// public aggregate data (fetchTeachersByIds), while review text (used by
// summarizeForCompare) is only ever fetched client-side after sign-in.

import {
  MAX_COMPARE_TEACHERS,
  MIN_REVIEWS_FOR_QUALITY_TAG,
  reviewOverall,
  reviewSentiment,
  type TeacherBreakdown,
  type TeacherDetail,
  type TeacherListItem,
  type TeacherQualityKey,
} from './data';

/** A breakdown dimension's average is only ever 0 when fetchTeachers/
 *  fetchTeachersByIds had zero contributing reviews to average (most often
 *  `helpfulness`, for teachers whose reviews predate that column) — a real
 *  average of 1-5 scores can never round to 0. Reads that as "no data yet"
 *  rather than a damning 0.0, which the bar rows below would otherwise show
 *  next to a teacher who simply hasn't been rated on that dimension. */
export function breakdownMetricValue(
  breakdown: TeacherBreakdown | null,
  key: TeacherQualityKey,
): number | null {
  if (!breakdown) return null;
  return breakdown[key] > 0 ? breakdown[key] : null;
}

export interface TeacherCompareSummary {
  positive: number;
  neutral: number;
  negative: number;
}

/** Quick-scan counts only — the compare page lists every review in full
 *  underneath these (not a curated "top quote"), so a student isn't limited
 *  to an algorithm's pick and can read everything themselves. */
export function summarizeForCompare(teacher: TeacherDetail): TeacherCompareSummary {
  const summary: TeacherCompareSummary = { positive: 0, neutral: 0, negative: 0 };
  for (const review of teacher.reviews) {
    summary[reviewSentiment(reviewOverall(review))]++;
  }
  return summary;
}

/** A teacher's rating is only trustworthy enough to "win" a comparison once
 *  a few students have weighed in — same bar as the Teachers page's quality
 *  tags (TEACHER_QUALITY_TAGS), so a teacher with a single 5-star review
 *  can't out-rank one with a dozen mixed reviews. */
function isEligible(teacher: TeacherListItem): boolean {
  return teacher.rating !== null && teacher.reviewCount >= MIN_REVIEWS_FOR_QUALITY_TAG;
}

/** Teacher with the highest overall rating, or null when fewer than two have
 *  enough reviews to be compared, or the top two are level. Having more
 *  reviews is not being better, so it never breaks a tie. */
export function computeOverallWinnerId(teachers: TeacherListItem[]): string | null {
  const ranked = teachers.filter(isEligible).sort((a, b) => b.rating! - a.rating!);
  if (ranked.length < 2 || ranked[0].rating === ranked[1].rating) return null;
  return ranked[0].id;
}

/** The same for one dimension. Teachers nobody has rated on it are left out. */
export function computeMetricWinnerId(
  teachers: TeacherListItem[],
  key: TeacherQualityKey,
): string | null {
  const ranked = teachers
    .filter(isEligible)
    .map((t) => ({ id: t.id, value: breakdownMetricValue(t.breakdown, key) }))
    .filter((t): t is { id: string; value: number } => t.value !== null)
    .sort((a, b) => b.value - a.value);
  if (ranked.length < 2 || ranked[0].value === ranked[1].value) return null;
  return ranked[0].id;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Reads ?ids= from a compare link: valid ids only, no repeats, at most four. */
export function parseCompareIds(param: string | null | undefined): string[] {
  const ids = (param ?? '').split(',').map((id) => id.trim());
  return [...new Set(ids.filter((id) => UUID.test(id)))].slice(0, MAX_COMPARE_TEACHERS);
}
