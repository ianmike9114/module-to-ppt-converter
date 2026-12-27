import { cookies } from 'next/headers';
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  checkPassword,
  createSessionToken,
  isPasswordConfigured,
} from '@/lib/access';
import { BODY_LIMITS, bodyErrorResponse, readJson } from '@/lib/body';

export async function POST(request) {
  const appPassword = process.env.APP_PASSWORD;
  if (!isPasswordConfigured(appPassword)) {
    return Response.json({ error: 'This app has no access password set up yet.' }, { status: 503 });
  }

  try {
    const { password } = await readJson(request, BODY_LIMITS.login);
    if (!checkPassword(password, appPassword)) {
      return Response.json({ error: 'Wrong password.' }, { status: 401 });
    }

    // Lax, not Strict: the Canva sign-in redirect back to this site must still carry it.
    (await cookies()).set(SESSION_COOKIE, createSessionToken(appPassword), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
    return Response.json({ ok: true });
  } catch (error) {
    const bodyError = bodyErrorResponse(error);
    if (bodyError) return bodyError;
    console.error('login error:', error);
    return Response.json({ error: 'Could not sign in.' }, { status: 500 });
  }
}
