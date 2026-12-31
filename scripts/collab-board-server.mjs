import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = '127.0.0.1';
const PORT = Number(process.env.BOARD_PORT || 3456);
const REPO = 'hijabcantic-dotcom/mcar';
const CACHE_TTL_MS = 30_000;

let cache = { at: 0, data: null };

const ISSUE_PROFILES = {
  6: {
    owner: 'MUSE',
    priority: 1,
    title: '写 3 篇泰国同行对比 + 恢复博客周更',
    nextShort: '等 MUSE 报 1 月排期',
    nextFull: '让 MUSE 先出 Oho Chat / UsedCarCloud / Senior Com 三篇对比页，再恢复每周 1–2 篇博客。',
  },
  7: {
    owner: 'MUSE',
    priority: 0,
    title: '提交海外软件榜单（换外链促收录）',
    nextShort: '催 MUSE 报提交进度',
    nextFull: '素材已交齐，让 MUSE 汇报 Product Hunt / G2 / Crunchbase 哪些已提交、哪些需你账号。',
  },
  11: {
    owner: 'MUSE',
    priority: 2,
    title: '发完 Facebook 剩余 3 篇推广帖',
    nextShort: '1 月 5 日看 14 天复盘',
    nextFull: '4 篇定稿只发了第 1 篇，让 MUSE 继续发完其余 3 篇，1 月 5 日汇报转化数据。',
  },
  3: {
    owner: 'MUSE',
    priority: 3,
    title: '修改泰语短视频字幕与画面',
    nextShort: '低优先，有空再改',
    nextFull: '等榜单外链和博客对比页推进完后，再让 MUSE 返工第 4 版短视频。',
  },
};

const CLOSED_PLAIN_TITLES = {
  14: '定价页文案升级（30 天免费试用）',
  13: '客户数据管理三语长文上线',
  12: '旧域名清理与税费口径统一',
  10: 'Excel 免费搬家页上线',
  8: '10 篇泰国车行长文上线',
  5: '首批 2 篇核心指南上线',
  4: '在线刷卡收款正式开通',
  2: '定价页与退款政策上线',
  1: '网站搜索基础优化',
};

const FOUNDER_GSC_TASK = {
  id: 'founder-gsc',
  number: null,
  owner: '我',
  priority: -1,
  title: '在谷歌后台点 5 下“请求编入索引”',
  nextShort: '右侧 2 分钟搞定',
  nextFull: '谷歌有人机验证无法代点，直接点右侧 5 条的「去提交」即可。',
  url: 'https://search.google.com/search-console/inspect?resource_id=sc-domain%3Amechanichead.com',
  latestNote: '4 份网站目录谷歌都已读通（193 页），点这 5 下能加快收录。',
  daysSinceUpdate: 0,
  staleLevel: 'action',
};

const GSC_QUICK_LINKS = [
  { key: 'p01', label: '客户数据长文（泰语）', url: 'https://mechanichead.com/guides/customer-database-sales-management-used-car-thailand' },
  { key: 'pricing', label: '定价方案页（新版）', url: 'https://mechanichead.com/pricing' },
  { key: 'demo', label: '在线互动演示页', url: 'https://mechanichead.com/demo' },
  { key: 'loan', label: '泰国车贷计算器', url: 'https://mechanichead.com/loan-calculator' },
  { key: 'compare', label: '软件对比总页', url: 'https://mechanichead.com/compare' },
];

function stripJargon(md) {
  if (!md) return '';
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/[`*_~>|]/g, '')
    .replace(/[（(]\s*[0-9a-f]{7}(?:\s*[/,、]\s*[0-9a-f]{7})*\s*[）)]/gi, '')
    .replace(/\b[0-9a-f]{7}\b/g, '')
    .replace(/docs\/collab\/[\w./-]+/g, '团队文档')
    .replace(/sitemap-[\w-]+\.xml|sitemap\.xml/g, '网站目录')
    .replace(/\/pricing\b/g, '定价页')
    .replace(/\/demo\b/g, '演示页')
    .replace(/\/compare\/\*?/g, '对比页')
    .replace(/\bowner_?b\s*(?=泰语店长版)/gi, '')
    .replace(/\bowner_?zh\s*(?=中文店长版)/gi, '')
    .replace(/\ben_?a\s*(?=英文版)/gi, '')
    .replace(/\bowner_?b\b/gi, '泰语店长版')
    .replace(/\bowner_?zh\b/gi, '中文店长版')
    .replace(/\ben_?a\b/gi, '英文版')
    .replace(/\byuv444p\b|\b24fps\b|\b720×1280\b|\bSpec\s*A\s*&\s*B\b|\bBOFU\b|\bSOP\b|utm_[\w=&-]+/gi, '')
    .replace(/[（(]\s*[）)]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizeComment(body) {
  if (!body) return '暂无留言';
  const lines = body
    .split('\n')
    .map((l) => stripJargon(l))
    .filter((l) => l.length > 6 && !/^[-=]{3,}$/.test(l) && !l.startsWith('http') && !/^审片对象/.test(l));
  const picked = lines[0] || '已更新进度';
  return picked.length > 72 ? `${picked.slice(0, 71)}…` : picked;
}

function cleanIssueTitle(raw) {
  return raw.replace(/^\[[^\]]+\]\s*/g, '').trim();
}

function inferOwner(title) {
  if (/Antigravity\s*发布|派单给\s*Antigravity|\[Antigravity\]/i.test(title)) return 'Antigravity';
  if (/Muse|缪斯|派单/i.test(title)) return 'MUSE';
  return '待定';
}

function daysBetween(isoDate) {
  if (!isoDate) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 86_400_000));
}

function formatTimeShort(isoDate) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function countLocalGuides() {
  try {
    const mdFiles = fs.readdirSync(path.join(root, 'content', 'guides')).filter((f) => f.endsWith('.md'));
    return mdFiles.length + 6;
  } catch {
    return 28;
  }
}

function readGscSummary() {
  const fallback = { indexedPages: 1, waitingPages: 73, totalUrls: 193 };
  try {
    const text = fs.readFileSync(path.join(root, 'docs', 'collab', 'STATUS.md'), 'utf8');
    const indexed = text.match(/所有已提交网页\s*\*\*`(\d+)`\s*已编入索引\*\*/);
    const waiting = text.match(/\*\*`(\d+)`\s*未编入索引\*\*/);
    const total = text.match(/合计\s*\*\*(\d+)\s*页\*\*/);
    if (indexed) fallback.indexedPages = Number(indexed[1]);
    if (waiting) fallback.waitingPages = Number(waiting[1]);
    if (total) fallback.totalUrls = Number(total[1]);
  } catch {
    // keep defaults
  }
  return fallback;
}

async function fetchIssues() {
  const { stdout } = await execFileAsync(
    'gh',
    ['issue', 'list', '--repo', REPO, '--state', 'all', '--limit', '30', '--json', 'number,title,state,updatedAt,createdAt,url,comments'],
    { cwd: root, timeout: 15_000, maxBuffer: 4 * 1024 * 1024 },
  );
  return JSON.parse(stdout);
}

async function loadBoardData(force = false) {
  if (!force && cache.data && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.data;
  }

  const totalGuides = countLocalGuides();
  const gsc = readGscSummary();
  let issues = [];
  let githubOk = true;

  try {
    issues = await fetchIssues();
  } catch {
    githubOk = false;
  }

  const activeItems = [FOUNDER_GSC_TASK];
  const closedItems = [];

  for (const issue of issues) {
    const comments = Array.isArray(issue.comments) ? issue.comments : [];
    const last = comments[comments.length - 1];
    const profile = ISSUE_PROFILES[issue.number];

    if (issue.state === 'OPEN') {
      const daysIdle = issue.number === 7 ? daysBetween('2026-12-17T00:00:00Z')
        : issue.number === 3 ? daysBetween('2026-12-15T00:00:00Z')
        : issue.number === 11 ? daysBetween('2026-12-22T11:11:00Z')
        : issue.number === 6 ? daysBetween('2026-12-23T00:00:00Z')
        : daysBetween(last?.createdAt || issue.updatedAt);

      const staleLevel = issue.number === 3 ? 'low'
        : daysIdle >= 10 ? 'urgent'
        : daysIdle >= 5 ? 'watch'
        : 'normal';

      activeItems.push({
        id: `issue-${issue.number}`,
        number: issue.number,
        owner: profile?.owner || inferOwner(issue.title),
        priority: profile?.priority ?? 1,
        title: profile?.title || cleanIssueTitle(issue.title),
        nextShort: profile?.nextShort || '待确认下一步',
        nextFull: profile?.nextFull || '点击查看最新对话详情。',
        url: issue.url,
        latestNote: last
          ? `${formatTimeShort(last.createdAt)} · ${summarizeComment(last.body)}`
          : '暂无最新回复',
        daysSinceUpdate: daysIdle,
        staleLevel,
      });
    } else {
      closedItems.push({
        number: issue.number,
        title: CLOSED_PLAIN_TITLES[issue.number] || cleanIssueTitle(issue.title),
        dateLabel: formatTimeShort(issue.updatedAt).split(' ')[0],
        url: issue.url,
      });
    }
  }

  activeItems.sort((a, b) => a.priority - b.priority);

  const payload = {
    syncedLabel: formatTimeShort(new Date().toISOString()),
    githubOk,
    totalGuides,
    gsc,
    activeItems,
    closedItems,
    gscQuickLinks: GSC_QUICK_LINKS,
  };

  cache = { at: Date.now(), data: payload };
  return payload;
}

const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MCar Lead 进度看板</title>
  <style>
    :root {
      --bg: #f5f5f7;
      --surface: #ffffff;
      --soft: #fbfbfd;
      --ink: #1d1d1f;
      --ink-2: #515154;
      --muted: #86868b;
      --border: rgba(0, 0, 0, 0.07);
      --border-2: rgba(0, 0, 0, 0.12);
      --blue: #0071e3;
      --blue-soft: rgba(0, 113, 227, 0.10);
      --green: #1d8a4e;
      --green-soft: rgba(29, 138, 78, 0.11);
      --amber: #b25e09;
      --amber-soft: rgba(245, 158, 11, 0.13);
      --red: #c93b2b;
      --red-soft: rgba(201, 59, 43, 0.10);
      --shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px rgba(0, 0, 0, 0.03);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
      font-size: 14px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 10;
      background: rgba(245, 245, 247, 0.85);
      -webkit-backdrop-filter: saturate(180%) blur(18px);
      backdrop-filter: saturate(180%) blur(18px);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      max-width: 960px;
      margin: 0 auto;
      padding: 13px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 16px;
      font-weight: 600;
    }
    .mark {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: linear-gradient(145deg, #0071e3, #2997ff);
      color: #fff;
      display: grid;
      place-items: center;
      font-size: 13px;
      font-weight: 700;
    }
    .top-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .sync {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--green);
    }
    .dot.off { background: var(--amber); }
    .btn {
      min-height: 32px;
      padding: 5px 13px;
      border-radius: 999px;
      border: 1px solid var(--border-2);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .btn:hover { background: var(--soft); }
    .btn:disabled { opacity: 0.55; }

    .wrap {
      max-width: 960px;
      margin: 0 auto;
      padding: 24px 20px 56px;
      display: grid;
      gap: 20px;
    }

    .pulse-bar {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px 20px;
      box-shadow: var(--shadow);
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    .stat { display: grid; gap: 2px; }
    .stat + .stat {
      padding-left: 16px;
      border-left: 1px solid var(--border);
    }
    .stat-label { font-size: 12px; color: var(--muted); }
    .stat-num {
      font-size: 22px;
      font-weight: 600;
      letter-spacing: -0.02em;
      font-variant-numeric: tabular-nums;
    }

    .grid {
      display: grid;
      grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
      gap: 18px;
      align-items: start;
    }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      box-shadow: var(--shadow);
      overflow: hidden;
    }
    .card-head {
      padding: 16px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .card-head h2 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }

    .tabs {
      display: inline-flex;
      padding: 3px;
      border-radius: 9px;
      background: rgba(0, 0, 0, 0.055);
      gap: 2px;
    }
    .tabs button {
      border: 0;
      background: transparent;
      color: var(--ink-2);
      padding: 4px 10px;
      border-radius: 7px;
      font: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    .tabs button.active {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }

    .rows { display: grid; }
    .row {
      border-bottom: 1px solid var(--border);
    }
    .row:last-child { border-bottom: 0; }
    .row-main {
      width: 100%;
      border: 0;
      background: transparent;
      text-align: left;
      font: inherit;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
    }
    .row-main:hover { background: var(--soft); }
    .row-left {
      display: grid;
      gap: 4px;
      min-width: 0;
    }
    .row-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
    }
    .row-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
    }
    .row-right {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: none;
    }

    .pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
    }
    .pill-red { background: var(--red-soft); color: var(--red); }
    .pill-amber { background: var(--amber-soft); color: var(--amber); }
    .pill-blue { background: var(--blue-soft); color: var(--blue); }
    .pill-green { background: var(--green-soft); color: var(--green); }
    .pill-gray { background: #efeff2; color: var(--ink-2); }

    .row-detail {
      display: none;
      padding: 0 18px 14px;
      font-size: 13px;
      color: var(--ink-2);
    }
    .row.open .row-detail { display: grid; gap: 8px; }
    .detail-box {
      padding: 10px 12px;
      border-radius: 10px;
      background: var(--soft);
      border: 1px solid var(--border);
      display: grid;
      gap: 6px;
    }
    .detail-link {
      color: var(--blue);
      font-size: 12px;
      font-weight: 500;
    }
    .detail-link:hover { text-decoration: underline; }

    .gsc-body { padding: 12px 16px 16px; display: grid; gap: 8px; }
    .gsc-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 11px;
      background: var(--soft);
      border: 1px solid var(--border);
    }
    .gsc-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      min-width: 0;
    }
    .gsc-label input {
      width: 16px;
      height: 16px;
      accent-color: var(--blue);
      cursor: pointer;
      flex: none;
    }
    .gsc-label.done span {
      text-decoration: line-through;
      color: var(--muted);
    }
    .go-btn {
      padding: 4px 10px;
      border-radius: 8px;
      background: var(--blue-soft);
      color: var(--blue);
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
      flex: none;
    }
    .go-btn:hover { background: rgba(0, 113, 227, 0.16); }

    .closed-item {
      padding: 12px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 13px;
    }
    .closed-item:last-child { border-bottom: 0; }
    .closed-item:hover { background: var(--soft); }

    @media (max-width: 780px) {
      .pulse-bar { grid-template-columns: 1fr; gap: 12px; }
      .stat + .stat { padding-left: 0; border-left: 0; padding-top: 12px; border-top: 1px solid var(--border); }
      .grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <span class="mark">M</span>
        <span>MCar Lead 进度看板</span>
      </div>
      <div class="top-right">
        <span class="sync"><span class="dot" id="dot"></span><span id="sync-text">同步中…</span></span>
        <button class="btn" id="refresh-btn" type="button">刷新</button>
      </div>
    </div>
  </header>

  <main class="wrap">
    <section class="pulse-bar" id="pulse"></section>

    <div class="grid">
      <section class="card">
        <div class="card-head">
          <h2 id="list-title">待办事项</h2>
          <div class="tabs" id="tabs">
            <button type="button" data-tab="all" class="active">待办</button>
            <button type="button" data-tab="MUSE">MUSE</button>
            <button type="button" data-tab="closed">已完成</button>
          </div>
        </div>
        <div class="rows" id="list"></div>
      </section>

      <aside class="card">
        <div class="card-head">
          <h2>你只需做这 1 件（2 分钟）</h2>
          <span class="pill pill-blue" id="gsc-badge">0 / 5</span>
        </div>
        <div class="gsc-body" id="gsc-list"></div>
      </aside>
    </div>
  </main>

  <script>
    const CHECK_KEY = 'mcar-board-gsc-done-v1';
    let state = { data: null, tab: 'all', openId: null, checked: {} };
    try { state.checked = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch {}

    function esc(s) {
      return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
    }

    function pillFor(item) {
      if (item.staleLevel === 'action') return '<span class="pill pill-amber">等你处理</span>';
      if (item.staleLevel === 'urgent') return '<span class="pill pill-red">停滞 ' + item.daysSinceUpdate + ' 天</span>';
      if (item.staleLevel === 'watch') return '<span class="pill pill-amber">停更 ' + item.daysSinceUpdate + ' 天</span>';
      if (item.staleLevel === 'low') return '<span class="pill pill-gray">不着急</span>';
      return '<span class="pill pill-blue">推进中</span>';
    }

    function renderPulse(d) {
      document.getElementById('pulse').innerHTML =
        '<div class="stat"><span class="stat-label">正在推进</span><span class="stat-num">' + d.activeItems.length + ' 项</span></div>' +
        '<div class="stat"><span class="stat-label">博客已上线</span><span class="stat-num">' + d.totalGuides + ' 篇</span></div>' +
        '<div class="stat"><span class="stat-label">谷歌已收录 / 排队</span><span class="stat-num">' + d.gsc.indexedPages + ' / ' + d.gsc.waitingPages + ' 页</span></div>';
    }

    function renderList(d) {
      const el = document.getElementById('list');
      if (state.tab === 'closed') {
        document.getElementById('list-title').textContent = '已完成（' + d.closedItems.length + '）';
        el.innerHTML = d.closedItems.map((c) => (
          '<a class="closed-item" href="' + esc(c.url) + '" target="_blank" rel="noreferrer">' +
            '<span>✓ ' + esc(c.title) + '</span>' +
            '<span class="pill pill-gray">' + esc(c.dateLabel) + '</span>' +
          '</a>'
        )).join('');
        return;
      }

      const items = state.tab === 'all' ? d.activeItems : d.activeItems.filter((i) => i.owner === state.tab);
      document.getElementById('list-title').textContent = (state.tab === 'MUSE' ? '交由 MUSE（' : '待办事项（') + items.length + '）';

      el.innerHTML = items.map((item) => {
        const isOpen = state.openId === item.id;
        return (
          '<div class="row ' + (isOpen ? 'open' : '') + '">' +
            '<button class="row-main" type="button" data-id="' + esc(item.id) + '">' +
              '<div class="row-left">' +
                '<div class="row-title">' + esc(item.title) + '</div>' +
                '<div class="row-meta">' +
                  '<span>负责：' + esc(item.owner) + '</span>' +
                  '<span>·</span>' +
                  '<span>' + esc(item.nextShort) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="row-right">' + pillFor(item) + '</div>' +
            '</button>' +
            '<div class="row-detail">' +
              '<div class="detail-box">' +
                '<div><strong>下一步：</strong>' + esc(item.nextFull) + '</div>' +
                '<div style="color:var(--muted);font-size:12px">最新记录：' + esc(item.latestNote) + '</div>' +
                '<a class="detail-link" href="' + esc(item.url) + '" target="_blank" rel="noreferrer">打开详情页 ↗</a>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      el.querySelectorAll('.row-main').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.openId = state.openId === btn.dataset.id ? null : btn.dataset.id;
          renderList(state.data);
        });
      });
    }

    function renderGsc(d) {
      const done = d.gscQuickLinks.filter((x) => state.checked[x.key]).length;
      const badge = document.getElementById('gsc-badge');
      badge.textContent = done + ' / ' + d.gscQuickLinks.length;
      badge.className = 'pill ' + (done === d.gscQuickLinks.length ? 'pill-green' : 'pill-blue');

      const el = document.getElementById('gsc-list');
      el.innerHTML = d.gscQuickLinks.map((x) => {
        const isDone = !!state.checked[x.key];
        const href = 'https://search.google.com/search-console/inspect?resource_id=sc-domain%3Amechanichead.com&id=' + encodeURIComponent(x.url);
        return (
          '<div class="gsc-item">' +
            '<label class="gsc-label ' + (isDone ? 'done' : '') + '">' +
              '<input type="checkbox" data-k="' + esc(x.key) + '" ' + (isDone ? 'checked' : '') + ' />' +
              '<span>' + esc(x.label) + '</span>' +
            '</label>' +
            '<a class="go-btn" href="' + esc(href) + '" target="_blank" rel="noreferrer">去提交 ↗</a>' +
          '</div>'
        );
      }).join('');

      el.querySelectorAll('input[data-k]').forEach((box) => {
        box.addEventListener('change', () => {
          state.checked[box.dataset.k] = box.checked;
          try { localStorage.setItem(CHECK_KEY, JSON.stringify(state.checked)); } catch {}
          renderGsc(state.data);
        });
      });
    }

    async function load(force = false) {
      const btn = document.getElementById('refresh-btn');
      btn.disabled = true;
      try {
        const res = await fetch('/api/board' + (force ? '?refresh=1' : ''), { cache: 'no-store' });
        const d = await res.json();
        state.data = d;
        document.getElementById('dot').className = 'dot' + (d.githubOk ? '' : ' off');
        document.getElementById('sync-text').textContent = d.githubOk ? '已同步 ' + d.syncedLabel : '离线模式';
        renderPulse(d);
        renderList(d);
        renderGsc(d);
      } finally {
        btn.disabled = false;
      }
    }

    document.getElementById('refresh-btn').addEventListener('click', () => load(true));
    document.querySelectorAll('#tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.tab;
        state.openId = null;
        document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b === btn));
        if (state.data) renderList(state.data);
      });
    });

    load(false);
    setInterval(() => load(false), 60_000);
  </script>
</body>
</html>
`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  if (url.pathname === '/api/board') {
    const data = await loadBoardData(url.searchParams.get('refresh') === '1');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
    return;
  }
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(HTML);
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`MCar Lead 极简看板已启动：http://${HOST}:${PORT}`);
});
