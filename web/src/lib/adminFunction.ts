import { callEdgeFunction } from './edgeFunction';

const url = process.env.NEXT_PUBLIC_ADMIN_FUNCTION_URL;

export function isAdminFunctionConfigured(): boolean {
  return Boolean(url && url !== 'your_supabase_admin_function_url');
}

export async function callAdminFunction<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  if (!isAdminFunctionConfigured() || !url) {
    throw new Error('The admin service isn’t configured.');
  }
  return callEdgeFunction<T>(url, action, payload);
}
