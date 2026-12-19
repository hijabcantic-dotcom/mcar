import fs from 'node:fs';
import path from 'node:path';

export type InlinePart =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'italic'; text: string }
  | { type: 'code'; text: string }
  | { type: 'link'; label: string; href: string };

export type LongGuideBlock =
  | { type: 'h2'; id: string; text: string }
  | { type: 'h3'; id: string; text: string }
  | { type: 'paragraph'; parts: InlinePart[] }
  | { type: 'blockquote'; parts: InlinePart[] }
  | { type: 'list'; ordered: boolean; items: InlinePart[][] }
  | { type: 'table'; headers: InlinePart[][]; rows: InlinePart[][][] }
  | { type: 'figure'; src: string; alt: string; caption?: string }
  | { type: 'faq'; items: LongGuideFaq[] }
  | { type: 'hr' };

export type LongGuideFaq = {
  q: string;
  a: InlinePart[];
  aText: string;
};

export type ParsedLongGuide = {
  slug: string;
  title: string;
  byline: string;
  description: string;
  coverImage?: { src: string; alt: string; caption?: string };
  blocks: LongGuideBlock[];
  faqs: LongGuideFaq[];
};

const SITE_ORIGIN_RE = /^https:\/\/mechanichead\.com/;

function normalizeHref(raw: string): string {
  const cleaned = raw.trim().replace(/[.,;:!?)]+$/, '');
  if (SITE_ORIGIN_RE.test(cleaned)) {
    const rel = cleaned.replace(SITE_ORIGIN_RE, '');
    return rel || '/';
  }
  return cleaned;
}

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const tokenRe = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|(https?:\/\/[^\s<>()]+))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }
    if (match[2] !== undefined && match[3] !== undefined) {
      parts.push({ type: 'link', label: match[2], href: normalizeHref(match[3]) });
    } else if (match[4] !== undefined) {
      parts.push({ type: 'bold', text: match[4] });
    } else if (match[5] !== undefined) {
      parts.push({ type: 'italic', text: match[5] });
    } else if (match[6] !== undefined) {
      parts.push({ type: 'code', text: match[6] });
    } else if (match[7] !== undefined) {
      const rawUrl = match[7];
      const trimmed = rawUrl.replace(/[.,;:!?)]+$/, '');
      const trailing = rawUrl.slice(trimmed.length);
      parts.push({ type: 'link', label: trimmed, href: normalizeHref(trimmed) });
      if (trailing) parts.push({ type: 'text', text: trailing });
    }
    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ type: 'text', text: text.slice(lastIndex) });
  }
  return parts.length ? parts : [{ type: 'text', text }];
}

function stripInline(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

function slugifyHeading(text: string, index: number): string {
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return ascii ? `${ascii}-${index}` : `section-${index}`;
}

function rewriteImagePath(slug: string, rawPath: string): string {
  const base = path.posix.basename(rawPath.trim());
  return `/images/guides/${slug}/${base}`;
}

function isTableRow(line: string): boolean {
  const t = line.trim();
  return t.startsWith('|') && t.endsWith('|') && t.includes('|');
}

function isTableDivider(line: string): boolean {
  const t = line.trim();
  return /^\|[\s:|-]+\|$/.test(t);
}

function splitTableCells(line: string): string[] {
  return line
    .trim()
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

const boldQuestion = /^\*\*([^*]+[?？])\*\*\s*(.*)$/;

function startsBlock(line: string): boolean {
  return line.startsWith('#') || line === '---' || line === '***' ||
    line.startsWith('> ') || line.startsWith('![') ||
    /^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line) || isTableRow(line);
}

export function loadLongGuide(slug: string, fallbackDescription: string, imageSlug?: string): ParsedLongGuide {
  const filePath = path.join(process.cwd(), 'content', 'guides', `${slug}.md`);
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);

  let title = slug;
  let byline = '';
  let description = '';
  let coverImage: ParsedLongGuide['coverImage'];
  const blocks: LongGuideBlock[] = [];

  let i = 0;
  let headingCounter = 0;
  let inFaqSection = false;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('# ') && title === slug) {
      title = trimmed.slice(2).trim();
      i += 1;
      continue;
    }

    if (!byline && blocks.length === 0 && trimmed.startsWith('*') && trimmed.endsWith('*') && !trimmed.startsWith('**')) {
      byline = trimmed.slice(1, -1).trim();
      i += 1;
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      inFaqSection = false;
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      const headingText = trimmed.slice(3).trim();
      headingCounter += 1;
      inFaqSection = /frequently asked questions|คำถามที่พบบ่อย|常见问题/i.test(headingText);
      blocks.push({ type: 'h2', id: slugifyHeading(headingText, headingCounter), text: headingText });
      i += 1;
      continue;
    }

    if (inFaqSection) {
      const bold = boldQuestion.exec(trimmed);
      const q = bold?.[1].trim() ?? (trimmed.startsWith('### ') ? trimmed.slice(4).trim() : '');
      if (q) {
        const answer = bold?.[2] ? [bold[2]] : [];
        let next = i + 1;
        while (next < lines.length) {
          const text = lines[next].trim();
          if (startsBlock(text) || boldQuestion.test(text)) break;
          if (text) answer.push(text);
          next += 1;
        }
        // Leave unanswered headings and paragraphs to the normal block parser.
        if (answer.length) {
          // Count FAQ headings so subsequent section anchors stay stable.
          if (!bold) headingCounter += 1;
          const rawAnswer = answer.join(' ');
          const faq = { q, a: parseInline(rawAnswer), aText: stripInline(rawAnswer) };
          const previous = blocks.at(-1);
          if (previous?.type === 'faq') previous.items.push(faq);
          else blocks.push({ type: 'faq', items: [faq] });
          i = next;
          continue;
        }
      }
    }

    if (trimmed.startsWith('### ')) {
      const headingText = trimmed.slice(4).trim();
      headingCounter += 1;
      blocks.push({ type: 'h3', id: slugifyHeading(headingText, headingCounter), text: headingText });
      i += 1;
      continue;
    }

    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(trimmed);
    if (imgMatch) {
      const alt = imgMatch[1].trim();
      const src = rewriteImagePath(imageSlug ?? slug, imgMatch[2]);
      let caption: string | undefined;
      let nextIdx = i + 1;
      while (nextIdx < lines.length && !lines[nextIdx].trim()) nextIdx += 1;
      if (nextIdx < lines.length) {
        const nextTrimmed = lines[nextIdx].trim();
        if (nextTrimmed.startsWith('*') && nextTrimmed.endsWith('*') && !nextTrimmed.startsWith('**')) {
          caption = nextTrimmed.slice(1, -1).trim();
          i = nextIdx + 1;
        } else {
          i += 1;
        }
      } else {
        i += 1;
      }

      if (!coverImage && blocks.length <= 2) {
        coverImage = { src, alt, caption };
      } else {
        blocks.push({ type: 'figure', src, alt, caption });
      }
      continue;
    }

    if (isTableRow(trimmed) && i + 1 < lines.length && isTableDivider(lines[i + 1])) {
      const headers = splitTableCells(trimmed).map(parseInline);
      i += 2;
      const rows: InlinePart[][][] = [];
      while (i < lines.length && isTableRow(lines[i].trim())) {
        rows.push(splitTableCells(lines[i].trim()).map(parseInline));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'blockquote', parts: parseInline(quoteLines.join(' ')) });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed);
      const itemRe = ordered ? /^\d+\.\s+(.*)$/ : /^[-*]\s+(.*)$/;
      const items: InlinePart[][] = [];
      while (i < lines.length) {
        const m = itemRe.exec(lines[i].trim());
        if (!m) break;
        items.push(parseInline(m[1].trim()));
        i += 1;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    // Paragraph (collect consecutive non-empty plain lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || startsBlock(next) || (inFaqSection && boldQuestion.test(next))) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }

    const joined = paraLines.join(' ').trim();
    if (!description && blocks.length === 0) {
      description = stripInline(joined).slice(0, 160);
    }

    blocks.push({ type: 'paragraph', parts: parseInline(joined) });
  }

  return {
    slug,
    title,
    byline,
    description: description || fallbackDescription,
    coverImage,
    blocks,
    faqs: blocks.flatMap((block) => block.type === 'faq' ? block.items : []),
  };
}
