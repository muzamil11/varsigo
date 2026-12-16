import { callEdgeFunction } from './edgeFunction';

const url = process.env.NEXT_PUBLIC_REPORT_REVIEW_FUNCTION_URL;

export function isReportReviewFunctionConfigured(): boolean {
  return Boolean(url && url !== 'your_report_review_function_url');
}

export async function callReviewFunction<T>(
  action: string,
  payload: Record<string, unknown>,
): Promise<T> {
  if (!isReportReviewFunctionConfigured() || !url) {
    throw new Error('Reviews can’t be sent right now.');
  }
  return callEdgeFunction<T>(url, action, payload);
}

export async function callReportReviewFunction(reviewId: string): Promise<void> {
  return callReviewFunction<void>('reportReview', { reviewId });
}
