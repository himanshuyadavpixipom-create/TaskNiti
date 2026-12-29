import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

/** A quick redirect for signed-out visitors. The real checks stay in src/lib/access.ts. */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) return NextResponse.redirect(new URL('/login', request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/home', '/tasks', '/inbox', '/review', '/team', '/reports', '/settings', '/spaces/:path*'],
};
