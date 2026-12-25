export const dynamic = 'force-static';

const SITEMAP_XSL = `<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title>XML Sitemap · MCar Lead</title>
        <style>
          :root {
            color-scheme: light;
            --bg: #f5f5f7;
            --surface: #ffffff;
            --ink: #1d1d1f;
            --muted: #6e6e73;
            --accent: #0071e3;
            --accent-soft: rgba(0, 113, 227, 0.08);
            --border: rgba(0, 0, 0, 0.08);
            --row-hover: rgba(0, 0, 0, 0.02);
          }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 32px 20px 56px;
            background: var(--bg);
            color: var(--ink);
            font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif;
            font-size: 14px;
            line-height: 1.5;
            -webkit-font-smoothing: antialiased;
          }
          .wrap {
            max-width: 1120px;
            margin: 0 auto;
          }
          .header {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-end;
            justify-content: space-between;
            gap: 16px;
            margin-bottom: 20px;
          }
          .eyebrow {
            font-size: 12px;
            font-weight: 600;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: var(--accent);
            margin: 0 0 6px;
          }
          h1 {
            margin: 0;
            font-size: 28px;
            line-height: 1.15;
            letter-spacing: -0.02em;
            font-weight: 600;
          }
          .sub {
            margin: 8px 0 0;
            color: var(--muted);
            font-size: 14px;
          }
          .sub a {
            color: var(--accent);
            text-decoration: none;
          }
          .sub a:hover {
            text-decoration: underline;
          }
          .metrics {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
          }
          .metric {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 10px 14px;
            min-width: 120px;
          }
          .metric-label {
            display: block;
            font-size: 12px;
            color: var(--muted);
          }
          .metric-value {
            display: block;
            font-size: 20px;
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            margin-top: 2px;
          }
          .card {
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: 16px;
            overflow: hidden;
          }
          .table-wrap {
            overflow-x: auto;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            text-align: left;
          }
          thead th {
            padding: 12px 16px;
            font-size: 12px;
            font-weight: 600;
            color: var(--muted);
            background: #fbfbfd;
            border-bottom: 1px solid var(--border);
            white-space: nowrap;
          }
          tbody td {
            padding: 11px 16px;
            border-bottom: 1px solid var(--border);
            vertical-align: top;
          }
          tbody tr:last-child td {
            border-bottom: none;
          }
          tbody tr:hover {
            background: var(--row-hover);
          }
          .idx {
            color: var(--muted);
            font-variant-numeric: tabular-nums;
            width: 48px;
          }
          .url-cell a {
            color: var(--ink);
            text-decoration: none;
            word-break: break-all;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 13px;
          }
          .url-cell a:hover {
            color: var(--accent);
            text-decoration: underline;
          }
          .langs {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            min-width: 180px;
          }
          .pill {
            display: inline-flex;
            align-items: center;
            padding: 2px 8px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 500;
            text-decoration: none;
            color: var(--accent);
            background: var(--accent-soft);
            white-space: nowrap;
          }
          .pill:hover {
            background: rgba(0, 113, 227, 0.16);
          }
          .date {
            color: var(--muted);
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            font-size: 13px;
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="header">
            <div>
              <p class="eyebrow">MCar Lead</p>
              <h1>XML Sitemap</h1>
              <p class="sub">
                Auto-generated multilingual sitemap for search engines (<a href="https://www.sitemaps.org/protocol.html" target="_blank" rel="noreferrer">Sitemaps 0.9</a> + hreflang).
                <xsl:text> </xsl:text>
                <a href="https://mechanichead.com/">Back to mechanichead.com</a>
              </p>
            </div>
            <div class="metrics">
              <div class="metric">
                <span class="metric-label">Total URLs</span>
                <span class="metric-value"><xsl:value-of select="count(sitemap:urlset/sitemap:url)"/></span>
              </div>
              <div class="metric">
                <span class="metric-label">With Last Modified</span>
                <span class="metric-value"><xsl:value-of select="count(sitemap:urlset/sitemap:url[sitemap:lastmod])"/></span>
              </div>
            </div>
          </div>
          <div class="card">
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>URL</th>
                    <th>Hreflang Alternates</th>
                    <th>Last Modified</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="sitemap:urlset/sitemap:url">
                    <tr>
                      <td class="idx"><xsl:value-of select="position()"/></td>
                      <td class="url-cell">
                        <a href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                      </td>
                      <td>
                        <div class="langs">
                          <xsl:for-each select="xhtml:link[@rel='alternate']">
                            <a class="pill" href="{@href}"><xsl:value-of select="@hreflang"/></a>
                          </xsl:for-each>
                        </div>
                      </td>
                      <td class="date">
                        <xsl:choose>
                          <xsl:when test="sitemap:lastmod">
                            <xsl:value-of select="sitemap:lastmod"/>
                          </xsl:when>
                          <xsl:otherwise>—</xsl:otherwise>
                        </xsl:choose>
                      </td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
`;

export function GET() {
  return new Response(SITEMAP_XSL, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
