import type { Lead, Locale } from './types';

type KnownName = readonly [name: string, replacement: `[CUSTOMER]` | `[REP_${number}]`];

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalize = (text: string) => text.normalize('NFKC')
  .replace(/[\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
  .replace(/[‐‑‒–—−]/g, '-')
  .replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - 0x0e50));

const piiPatterns = [
  ['EMAIL', String.raw`[\p{L}\p{N}.!#$%&'*+/=?^_\x60{|}~-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+`],
  ['LINE_ID', String.raw`(?:(?:https?://)?(?:(?:www|liff|oa)\.)?(?:line\.me|lin\.ee)(?=[/:?#]|\s|$)[^\s<>"'，。]*|line://[^\s<>"'，。]+)`],
  ['ID_NUMBER', String.raw`(?<!\d)(?:\b(?:national\s+)?id\s*[:=]\s*)?(?:\d[ -]?){12}\d(?!\d)`],
  ['PHONE', String.raw`(?<![\d+])(?:\+\s*[1-9]\d?(?:[ .()\-]*\d){7,13}|\(?0[689](?:[ .()\-]*\d){8})(?![.()\-]*\d)`],
  ['LINE_ID', String.raw`(?:\b(?:line\s*(?:id)?|id)\s*[:=]\s*@?[\w.-]+|ไอดี(?:ไลน์)?\s*[:=]?\s*@?[\w.-]+|@[\w.-]+|\bU[a-f0-9]{32}\b)`],
  ['NUMBER', String.raw`(?<!\d)\d{9,}(?!\d)`],
] as const;

export function createAiRedactor(knownNames: readonly KnownName[] = []) {
  const names = new Map<string, KnownName[1]>();
  for (const [name, replacement] of knownNames) {
    if (typeof name !== 'string') continue;
    const key = normalize(name).trim().toLowerCase();
    if (key.length >= 2 && !names.has(key)) names.set(key, replacement);
  }
  const namePattern = [...names.keys()].sort((a, b) => b.length - a.length).map(escapeRegex).join('|');
  const pattern = new RegExp([
    String.raw`(\[(?:CUSTOMER|REP_\d+|PHONE|EMAIL|LINE_ID|ID_NUMBER|NUMBER)\])`,
    ...piiPatterns.map(([, source]) => '(' + source + ')'),
    ...(namePattern ? ['(' + namePattern + ')'] : []),
  ].join('|'), 'giu');

  return (text: string) => normalize(text).replace(pattern, (match: string, ...groups: (string | undefined)[]) => {
    if (groups[0]) return match;
    const kind = piiPatterns.find((_, index) => groups[index + 1] !== undefined)?.[0];
    return kind ? `[${kind}]` : names.get(match.toLowerCase()) ?? '[CUSTOMER]';
  });
}

export function redactForAi(text: string, knownNames: readonly KnownName[] = []) {
  return createAiRedactor(knownNames)(text);
}

export function restoreCustomerName(text: string, lead: Pick<Lead, 'name' | 'thai'>, targetLang: Locale) {
  const thaiName = lead.thai || lead.name;
  const name = targetLang === 'th' && /\p{Script=Thai}/u.test(thaiName) ? thaiName : lead.name;
  return text.replaceAll('[CUSTOMER]', () => name);
}
