import { NextResponse } from 'next/server';
import { SESSION_COOKIE, isPasswordConfigured, isValidSessionToken } from '@/lib/access';
import { createLimiter, ruleFor } from '@/lib/rateLimit';

const limiter = createLimiter();

// Vercel sets these itself, overwriting anything the caller sends.
function clientIp(request) {
  return request.headers.get('x-real-ip')
    || (request.headers.get('x-forwarded-for') || '').split(',')[0].trim()
    || 'unknown';
}

function rateLimited(request, path) {
  const rule = ruleFor(path);
  if (!rule) return null;
  const { allowed, retryAfterSeconds } = limiter(clientIp(request), rule);
  if (allowed) return null;
  return NextResponse.json(
    { error: `Too many requests. Please try again in about ${Math.ceil(retryAfterSeconds / 60)} minute(s).` },
    { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } },
  );
}

// Everything except Next's static assets needs a valid session. Fails closed:
// with APP_PASSWORD unset or too short, nobody gets in.
export function proxy(request) {
  const { pathname } = request.nextUrl;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const isApi = path.startsWith('/api/');

  if (path === '/login') return NextResponse.next();
  if (path === '/api/login') return rateLimited(request, path) || NextResponse.next();

  const password = process.env.APP_PASSWORD;
  if (!isValidSessionToken(request.cookies.get(SESSION_COOKIE)?.value, password)) {
    if (!isApi) return NextResponse.redirect(new URL('/login', request.url));
    return isPasswordConfigured(password)
      ? NextResponse.json({ error: 'Please sign in: reload this page and enter the password.' }, { status: 401 })
      : NextResponse.json({ error: 'This app has no access password set up yet.' }, { status: 503 });
  }

  return (isApi && rateLimited(request, path)) || NextResponse.next();
}

export const config = {
  matcher: '/((?!_next/static|_next/image|favicon.ico).*)',
};
