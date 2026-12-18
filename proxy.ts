import { NextResponse, type NextRequest } from 'next/server';
import { getLongGuideMeta } from './lib/long-guides-registry';
import { resolveLang } from './lib/seo';

export function proxy(request: NextRequest) {
  const values = request.nextUrl.searchParams.getAll('lang');
  const headers = new Headers(request.headers);
  const guideSlug = /^\/guides\/([^/]+)\/?$/.exec(request.nextUrl.pathname)?.[1];
  const articleLang = guideSlug && getLongGuideMeta(guideSlug)?.lang;
  headers.set('x-mcar-lang', articleLang ?? resolveLang(values.length === 1 ? values[0] : undefined));

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ['/((?!api(?:/|$)|_next(?:/|$)|.*\\.[^/]+$).*)'],
};
