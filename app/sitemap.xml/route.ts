import { renderSitemapXml } from '../../lib/sitemap-registry';

export const dynamic = 'force-static';

export function GET() {
  return new Response(renderSitemapXml(), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
