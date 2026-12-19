import { Env, json } from '../_shared';
import { bearer } from '../_recruiter';

// Recruiter sign-out
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const token = bearer(context.request);
  if (token) await context.env.DB.prepare('DELETE FROM recruiter_sessions WHERE id = ?').bind(token).run();
  return json({ ok: true });
};
