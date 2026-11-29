import { NextResponse, type NextRequest } from 'next/server';
import { resolveLang } from './lib/seo';

export function proxy(request: NextRequest) {
  const values = request.nextUrl.searchParams.getAll('lang');
  const headers = new Headers(request.headers);
  headers.set('x-mcar-lang', resolveLang(values.length === 1 ? values[0] : undefined));

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!api(?:/|$)|_next(?:/|$)|.*\\.[^/]+$).*)'],
};
