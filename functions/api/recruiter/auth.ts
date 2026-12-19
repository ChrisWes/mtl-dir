import { Env, json, verifyGoogleJWT } from '../_shared';
import { signInRecruiter } from '../_recruiter';

// Recruiter sign-in with Google
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  let body: { credential?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  if (!body.credential) return json({ error: 'Missing credential' }, 400);
  if (!env.GOOGLE_CLIENT_ID) return json({ error: 'Server misconfigured: missing GOOGLE_CLIENT_ID' }, 500);

  const payload = await verifyGoogleJWT(body.credential, env.GOOGLE_CLIENT_ID);
  if (!payload) return json({ error: 'Invalid or expired Google token' }, 401);

  return signInRecruiter(env, payload.email, payload.name ?? null, payload.picture ?? null);
};
