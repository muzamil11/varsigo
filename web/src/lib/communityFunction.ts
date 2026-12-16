import { callEdgeFunction } from './edgeFunction';

const url = process.env.NEXT_PUBLIC_COMMUNITY_FUNCTION_URL;

export function isCommunityFunctionConfigured(): boolean {
  return Boolean(url && url !== 'your_community_function_url');
}

export async function callCommunityFunction<T>(
  action: string,
  payload: Record<string, unknown>,
): Promise<T> {
  if (!isCommunityFunctionConfigured() || !url) {
    throw new Error('This feature isn’t available right now.');
  }
  return callEdgeFunction<T>(url, action, payload);
}
