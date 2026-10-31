const supabaseUrl = () => process.env.SUPABASE_URL?.replace(/\/$/, '');
const anonKey = () => process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
export const ACCESS_COOKIE = 'tpt_supabase_access';
export function authConfig() {
  const url = supabaseUrl(); const key = anonKey();
  return url && key ? { url, key } : null;
}
export function databaseConfig() {
  const url = supabaseUrl(); const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key, legacy: !process.env.SUPABASE_SECRET_KEY } : null;
}
export async function authRequest(path: string, body: unknown) {
  const config = authConfig();
  if (!config) return { configured: false as const, response: null };
  const response = await fetch(config.url + '/auth/v1/' + path, {
    method: 'POST', headers: { apikey: config.key, 'Content-Type': 'application/json' },
    body: JSON.stringify(body), cache: 'no-store',
  });
  return { configured: true as const, response };
}
export function sessionSecret() { return process.env.SESSION_SECRET; }
