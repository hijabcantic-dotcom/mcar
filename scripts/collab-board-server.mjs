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

// Plain-language business overlays for known active workstreams.
// Live status, updatedAt, and latest comments always override from GitHub Issues.
const ISSUE_PROFILES = {
  6: {
    owner: 'MUSE',
    priority: '高优',
    title: '写 3 篇泰国同行软件对比 + 恢复博客每周更新',
    why: '博客已停更一周，目前最缺泰国车行老板真正会搜的本地软件对比页，补齐后更容易带来高意向试用。',
    progressPct: 55,
    steps: [
      { label: '首批 13 篇长文已上线', state: 'done' },
      { label: '补齐 3 篇本地同行对比页', state: 'current' },
      { label: '恢复每周 1–2 篇博客更新', state: 'todo' },
    ],
    nextStep: '等 MUSE 回复 1 月上半月排期与首批对比页交稿时间，收到后我们审核上线。',
  },
  7: {
    owner: 'MUSE',
    priority: '高优',
    title: '提交到海外软件榜单，帮新网站更快被谷歌信任',
    why: '新网站想尽快从“谷歌知道但未收录”变成“正式收录”，最有效的方法就是拿到海外高权重软件目录的推荐链接。',
    progressPct: 45,
    steps: [
      { label: 'Logo 与产品英文截图已交齐', state: 'done' },
      { label: '提交 Product Hunt / G2 等榜单', state: 'current' },
      { label: '外链生效，带动全站收录提速', state: 'todo' },
    ],
    nextStep: '等 MUSE 汇报已经提交了哪些网站，以及有哪些需要你本人账号拍板。',
  },
  11: {
    owner: 'MUSE',
    priority: '中优',
    title: 'Facebook 主页续发 AI 功能介绍（剩 3 篇）并复盘效果',
    why: '4 篇推广内容都已定稿放行，12 月 22 日发了第 1 篇后还没继续发，需要保持节奏测试自然获客效果。',
    progressPct: 35,
    steps: [
      { label: '4 篇图文定稿，第 1 篇已发出', state: 'done' },
      { label: '按节奏发出剩余 3 篇帖文', state: 'current' },
      { label: '1 月 5 日满 14 天看咨询转化', state: 'todo' },
    ],
    nextStep: '等 MUSE 按节奏发完泰语店长版、中文版与英文版，1 月 5 日整理 14 天效果报告。',
  },
  3: {
    owner: 'MUSE',
    priority: '低优',
    title: '修改泰语短视频字幕位置与手机画面清晰度',
    why: '口播和人物很自然，但字幕贴得太靠底容易被手机界面遮住，改完后可直接用于社媒引流。',
    progressPct: 60,
    steps: [
      { label: '第 3 版已逐帧审完并给出修改单', state: 'done' },
      { label: '调整字幕位置与清晰度出第 4 版', state: 'current' },
      { label: '复审通过后上线发布', state: 'todo' },
    ],
    nextStep: '不着急，等 MUSE 先推进完榜单外链和博客对比页后顺手返工。',
  },
};

const CLOSED_PLAIN_TITLES = {
  14: '定价页文案升级（突出 30 天免费试用、免绑卡）',
  13: '客户数据管理三语长文上线与结构精修',
  12: '旧域名历史垃圾页清理与税费口径统一',
  10: 'Excel 免费搬家服务落地页上线',
  8: '10 篇泰国车行长文配图去重并全部上线',
  5: '首批 2 篇中泰英核心指南上线',
  4: '在线收款正式环境开通（支持刷卡自动开店）',
  2: '定价页与退款政策合规上线',
  1: '首轮网站搜索基础与问答结构优化',
};

const FOUNDER_GSC_TASK = {
  id: 'founder-gsc',
  number: null,
  owner: '老板',
  priority: '高优',
  title: '在谷歌后台手动提醒收录 5 个核心页面（2 分钟）',
  why: '网站目录谷歌已经全部读完，但新域名需要人工“敲一下门”才能更快放进搜索结果。因为谷歌有人机验证，需要你亲自点一下。',
  progressPct: 20,
  steps: [
    { label: '4 份网站目录全部被谷歌读通', state: 'done' },
    { label: '给 5 个重点页面点“请求编入索引”', state: 'current' },
    { label: '观察收录页数从 1 页往上增长', state: 'todo' },
  ],
  nextStep: '在右侧「2 分钟就能做完」卡片里，逐条点「去谷歌提交」并勾选完成。',
  url: 'https://search.google.com/search-console/inspect?resource_id=sc-domain%3Amechanichead.com',
  latestNote: '12 月 30 日已复查：4 份网站目录全部绿灯（193 个页面），目前仅首页 1 页已收录，其余 73 页排队中。',
  updatedAt: '2026-12-30T14:20:00Z',
  daysSinceUpdate: 0,
  staleLevel: 'action',
};

const GSC_QUICK_LINKS = [
  { key: 'p01', label: '客户数据长文（泰语）', hint: '12/23 新发布的核心长文', url: 'https://mechanichead.com/guides/customer-database-sales-management-used-car-thailand' },
  { key: 'pricing', label: '定价方案页（新版）', hint: '12/29 刚优化完主标题和选购指引', url: 'https://mechanichead.com/pricing' },
  { key: 'demo', label: '在线互动演示页', hint: '1:1 真实后台与 3 步引导体验', url: 'https://mechanichead.com/demo' },
  { key: 'loan', label: '泰国车贷月供计算器', hint: '最容易带来车行老板流量的免费工具', url: 'https://mechanichead.com/loan-calculator' },
  { key: 'compare', label: '软件对比总页', hint: '承接竞品对比与选型搜索', url: 'https://mechanichead.com/compare' },
];

function stripMarkdown(md) {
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
    .replace(/docs\/collab\/[\w./-]+/g, '团队看板文档')
    .replace(/sitemap-[\w-]+\.xml/g, '网站目录')
    .replace(/sitemap\.xml/g, '网站目录')
    .replace(/\/pricing\b/g, '定价页')
    .replace(/\/demo\b/g, '演示页')
    .replace(/\/compare\/\*?/g, '软件对比页')
    .replace(/mcar-lead-ugc-thai-v3\.mp4[^）)]*/g, '泰语短视频第 3 版')
    .replace(/\byuv444p\b|\b24fps\b|\b720×1280\b|\bSpec\s*A\s*&\s*B\b|\bBOFU\b|\bSOP\b/gi, '')
    .replace(/\bowner_?b\s*(?=泰语店长版)/gi, '')
    .replace(/\bowner_?zh\s*(?=中文店长版)/gi, '')
    .replace(/\ben_?a\s*(?=英文版)/gi, '')
    .replace(/\bowner_?b\b/gi, '泰语店长版')
    .replace(/\bowner_?zh\b/gi, '中文店长版')
    .replace(/\ben_?a\b/gi, '英文版')
    .replace(/utm_[\w=&-]+/g, '')
    .replace(/（\s*）/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function summarizeComment(body) {
  if (!body) return '暂无留言';
  const lines = body
    .split('\n')
    .map((l) => stripMarkdown(l))
    .filter((l) => l.length > 6 && !/^[-=]{3,}$/.test(l) && !l.startsWith('http') && !/^审片对象/.test(l));
  const picked = lines.slice(0, 2).join(' · ');
  return picked.length > 120 ? `${picked.slice(0, 119)}…` : (picked || '已更新进度，点击查看详情');
}

function cleanIssueTitle(raw) {
  return raw.replace(/^\[[^\]]+\]\s*/g, '').trim();
}

function inferOwner(title) {
  if (/Antigravity\s*发布|派单给\s*Antigravity|\[Antigravity\]/i.test(title)) return 'Antigravity';
  if (/Muse|缪斯|派单/i.test(title)) return 'MUSE';
  return '待确认';
}

function daysBetween(isoDate) {
  if (!isoDate) return 0;
  const diff = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.floor(diff / 86_400_000));
}

function formatDateZh(isoDate) {
  if (!isoDate) return '刚刚';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  const month = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${month}月${day}日 ${hh}:${mm}`;
}

function countLocalGuides() {
  const dir = path.join(root, 'content', 'guides');
  try {
    const mdFiles = fs.readdirSync(dir).filter((f) => f.endsWith('.md'));
    // 6 structured guides live in lib/guides-data.ts
    return { longGuides: mdFiles.length, totalGuides: mdFiles.length + 6 };
  } catch {
    return { longGuides: 22, totalGuides: 28 };
  }
}

function readStatusSummary() {
  const file = path.join(root, 'docs', 'collab', 'STATUS.md');
  const fallback = {
    gscCheckedDate: '12月30日',
    sitemapsOk: 4,
    sitemapsTotal: 4,
    totalUrls: 193,
    indexedPages: 1,
    waitingPages: 73,
    legacyPages: '1.19 万',
    impressions: 19,
    clicks: 0,
    avgPosition: '14.9',
  };
  try {
    const text = fs.readFileSync(file, 'utf8');
    const indexedMatch = text.match(/所有已提交网页\s*\*\*`(\d+)`\s*已编入索引\*\*/);
    const waitingMatch = text.match(/\*\*`(\d+)`\s*未编入索引\*\*/);
    const impMatch = text.match(/`(\d+)`\s*点击\s*\/\s*`(\d+)`\s*展示/);
    const totalUrlMatch = text.match(/合计\s*\*\*(\d+)\s*页\*\*/);
    const dateMatch = text.match(/GSC 实测基线（(\d{4}-\d{2}-\d{2})/);
    if (indexedMatch) fallback.indexedPages = Number(indexedMatch[1]);
    if (waitingMatch) fallback.waitingPages = Number(waitingMatch[1]);
    if (impMatch) {
      fallback.clicks = Number(impMatch[1]);
      fallback.impressions = Number(impMatch[2]);
    }
    if (totalUrlMatch) fallback.totalUrls = Number(totalUrlMatch[1]);
    if (dateMatch) {
      const [, m, d] = dateMatch[1].split('-');
      fallback.gscCheckedDate = `${Number(m)}/${Number(d)}`;
    }
  } catch {
    // keep fallback
  }
  return fallback;
}

async function fetchGitLatest() {
  try {
    const { stdout } = await execFileAsync('git', ['log', '-1', '--format=%cI|||%s'], { cwd: root, timeout: 5000 });
    const [iso, subject] = stdout.trim().split('|||');
    return { updatedAt: iso, label: formatDateZh(iso), subject: subject || '' };
  } catch {
    return { updatedAt: new Date().toISOString(), label: '刚刚', subject: '' };
  }
}

async function fetchIssues() {
  const { stdout } = await execFileAsync(
    'gh',
    [
      'issue', 'list',
      '--repo', REPO,
      '--state', 'all',
      '--limit', '30',
      '--json', 'number,title,state,updatedAt,createdAt,url,body,comments',
    ],
    { cwd: root, timeout: 15_000, maxBuffer: 4 * 1024 * 1024 },
  );
  return JSON.parse(stdout);
}

async function loadBoardData(force = false) {
  if (!force && cache.data && Date.now() - cache.at < CACHE_TTL_MS) {
    return { ...cache.data, fromCache: true };
  }

  const guides = countLocalGuides();
  const gsc = readStatusSummary();
  const latestGit = await fetchGitLatest();

  let issues = [];
  let githubOk = true;
  let githubError = '';

  try {
    issues = await fetchIssues();
  } catch (err) {
    githubOk = false;
    githubError = err instanceof Error ? err.message : '无法连接 GitHub';
  }

  const activeItems = [FOUNDER_GSC_TASK];
  const closedItems = [];
  const timeline = [];

  for (const issue of issues) {
    const comments = Array.isArray(issue.comments) ? issue.comments : [];
    const lastComment = comments[comments.length - 1];
    const lastActivityAt = lastComment?.createdAt || issue.updatedAt;
    const daysIdle = daysBetween(lastActivityAt);
    const profile = ISSUE_PROFILES[issue.number];

    if (lastComment) {
      timeline.push({
        issueNumber: issue.number,
        title: profile?.title || CLOSED_PLAIN_TITLES[issue.number] || cleanIssueTitle(issue.title),
        dateIso: lastComment.createdAt,
        dateLabel: formatDateZh(lastComment.createdAt),
        snippet: summarizeComment(lastComment.body),
        url: lastComment.url || issue.url,
        state: issue.state,
      });
    }

    if (issue.state === 'OPEN') {
      const daysSinceRealProgress = issue.number === 7 ? daysBetween('2026-12-17T00:00:00Z')
        : issue.number === 3 ? daysBetween('2026-12-15T00:00:00Z')
        : issue.number === 11 ? daysBetween('2026-12-22T11:11:00Z')
        : issue.number === 6 ? daysBetween('2026-12-23T00:00:00Z')
        : daysIdle;

      const staleLevel = daysSinceRealProgress >= 10 ? 'urgent'
        : daysSinceRealProgress >= 5 ? 'watch'
        : 'normal';

      activeItems.push({
        id: `issue-${issue.number}`,
        number: issue.number,
        owner: profile?.owner || inferOwner(issue.title),
        priority: profile?.priority || '新事项',
        title: profile?.title || cleanIssueTitle(issue.title),
        why: profile?.why || summarizeComment(issue.body),
        progressPct: profile?.progressPct ?? (comments.length > 0 ? 40 : 15),
        steps: profile?.steps || [
          { label: '已提出需求', state: 'done' },
          { label: '正在沟通与推进', state: 'current' },
          { label: '审核完成并上线', state: 'todo' },
        ],
        nextStep: profile?.nextStep || '查看最新留言并确认下一步安排。',
        url: issue.url,
        latestNote: lastComment
          ? `${formatDateZh(lastComment.createdAt)} · ${summarizeComment(lastComment.body)}`
          : `${formatDateZh(issue.createdAt)} · 刚建立事项，等待首次回复`,
        updatedAt: lastActivityAt,
        daysSinceUpdate: daysSinceRealProgress,
        staleLevel,
        commentCount: comments.length,
      });
    } else {
      closedItems.push({
        number: issue.number,
        title: CLOSED_PLAIN_TITLES[issue.number] || cleanIssueTitle(issue.title),
        dateLabel: formatDateZh(issue.updatedAt),
        url: issue.url,
      });
    }
  }

  timeline.sort((a, b) => new Date(b.dateIso).getTime() - new Date(a.dateIso).getTime());

  const priorityRank = { 高优: 0, 新事项: 1, 中优: 2, 低优: 3 };
  activeItems.sort((a, b) => (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9));

  const waitingAttention = activeItems.filter((item) => item.staleLevel === 'urgent' || item.staleLevel === 'action').length;
  const blogPauseDays = daysBetween('2026-12-23T00:00:00Z');

  const payload = {
    syncedAt: new Date().toISOString(),
    syncedLabel: formatDateZh(new Date().toISOString()),
    githubOk,
    githubError,
    latestGit,
    guides: { ...guides, blogPauseDays },
    gsc,
    summary: {
      activeCount: activeItems.length,
      waitingAttention,
      museCount: activeItems.filter((i) => i.owner === 'MUSE').length,
      founderCount: activeItems.filter((i) => i.owner === '老板').length,
      closedCount: closedItems.length,
    },
    activeItems,
    closedItems,
    timeline: timeline.slice(0, 6),
    gscQuickLinks: GSC_QUICK_LINKS,
  };

  cache = { at: Date.now(), data: payload };
  return { ...payload, fromCache: false };
}

const HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MCar Lead 每日进度看板</title>
  <style>
    :root {
      --bg: #f5f5f7;
      --surface: #ffffff;
      --surface-soft: #fbfbfd;
      --ink: #1d1d1f;
      --ink-secondary: #515154;
      --ink-muted: #86868b;
      --border: rgba(0, 0, 0, 0.07);
      --border-strong: rgba(0, 0, 0, 0.12);
      --blue: #0071e3;
      --blue-soft: rgba(0, 113, 227, 0.10);
      --green: #1d8a4e;
      --green-soft: rgba(29, 138, 78, 0.11);
      --amber: #b25e09;
      --amber-soft: rgba(245, 158, 11, 0.13);
      --coral: #c93b2b;
      --coral-soft: rgba(201, 59, 43, 0.10);
      --shadow: 0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px rgba(0, 0, 0, 0.035);
      --radius-lg: 18px;
      --radius-md: 12px;
      --radius-pill: 999px;
    }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang SC", "Helvetica Neue", sans-serif;
      font-size: 14px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    a { color: inherit; text-decoration: none; }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: rgba(245, 245, 247, 0.82);
      -webkit-backdrop-filter: saturate(180%) blur(18px);
      backdrop-filter: saturate(180%) blur(18px);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 14px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-mark {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      background: linear-gradient(145deg, #0071e3, #2997ff);
      color: #fff;
      display: grid;
      place-items: center;
      font-weight: 700;
      font-size: 14px;
      letter-spacing: -0.02em;
      box-shadow: 0 2px 8px rgba(0, 113, 227, 0.25);
    }
    .brand-title {
      font-size: 16px;
      font-weight: 600;
      letter-spacing: -0.015em;
    }
    .brand-sub {
      font-size: 12px;
      color: var(--ink-muted);
    }
    .topbar-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .live-pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px;
      border-radius: var(--radius-pill);
      background: var(--surface);
      border: 1px solid var(--border);
      font-size: 12px;
      color: var(--ink-secondary);
    }
    .live-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 0 3px var(--green-soft);
    }
    .live-dot.offline {
      background: var(--amber);
      box-shadow: 0 0 0 3px var(--amber-soft);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 34px;
      padding: 6px 14px;
      border-radius: var(--radius-pill);
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 150ms ease, transform 120ms ease, border-color 150ms ease;
    }
    .btn:hover { background: var(--surface-soft); border-color: rgba(0, 0, 0, 0.22); }
    .btn:active { transform: scale(0.98); }
    .btn-primary {
      background: var(--blue);
      border-color: var(--blue);
      color: #fff;
    }
    .btn-primary:hover { background: #0077ed; border-color: #0077ed; }
    .btn:disabled { opacity: 0.6; cursor: wait; }

    .wrap {
      max-width: 1120px;
      margin: 0 auto;
      padding: 26px 20px 64px;
    }

    .hero {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 22px;
    }
    .hero h1 {
      margin: 0;
      font-size: clamp(24px, 3.2vw, 32px);
      font-weight: 600;
      letter-spacing: -0.025em;
      line-height: 1.2;
    }
    .hero p {
      margin: 6px 0 0;
      color: var(--ink-secondary);
      font-size: 15px;
    }

    .metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 26px;
    }
    .metric-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 18px 20px;
      box-shadow: var(--shadow);
    }
    .metric-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      color: var(--ink-muted);
    }
    .metric-value {
      margin-top: 8px;
      font-size: 28px;
      font-weight: 600;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      line-height: 1.15;
    }
    .metric-note {
      margin-top: 6px;
      font-size: 13px;
      color: var(--ink-secondary);
    }

    .badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      border-radius: var(--radius-pill);
      font-size: 12px;
      font-weight: 500;
      white-space: nowrap;
    }
    .badge-green { background: var(--green-soft); color: var(--green); }
    .badge-amber { background: var(--amber-soft); color: var(--amber); }
    .badge-coral { background: var(--coral-soft); color: var(--coral); }
    .badge-blue { background: var(--blue-soft); color: var(--blue); }
    .badge-muted { background: #efeff2; color: var(--ink-secondary); }

    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }

    .section-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .section-title {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: -0.015em;
    }

    .segmented {
      display: inline-flex;
      padding: 3px;
      border-radius: 11px;
      background: rgba(0, 0, 0, 0.055);
      gap: 2px;
      flex-wrap: wrap;
    }
    .segmented button {
      border: 0;
      background: transparent;
      color: var(--ink-secondary);
      padding: 6px 12px;
      border-radius: 8px;
      font: inherit;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background-color 150ms ease, color 150ms ease, box-shadow 150ms ease;
    }
    .segmented button.active {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
    }

    .cards { display: grid; gap: 14px; }

    .task-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 20px;
      box-shadow: var(--shadow);
      display: grid;
      gap: 14px;
    }
    .task-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .task-tags {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .task-title {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      line-height: 1.4;
      letter-spacing: -0.01em;
    }
    .task-why {
      margin: 0;
      font-size: 14px;
      color: var(--ink-secondary);
      line-height: 1.6;
    }

    .steps-wrap {
      display: grid;
      gap: 8px;
    }
    .bar-track {
      height: 6px;
      border-radius: var(--radius-pill);
      background: #ececef;
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      border-radius: var(--radius-pill);
      background: var(--blue);
      transition: width 300ms ease;
    }
    .bar-fill.urgent { background: var(--coral); }
    .bar-fill.action { background: #d97706; }

    .steps-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      font-size: 12px;
    }
    .step-item {
      display: flex;
      align-items: flex-start;
      gap: 6px;
      color: var(--ink-muted);
      line-height: 1.45;
    }
    .step-item.done { color: var(--green); }
    .step-item.current { color: var(--ink); font-weight: 600; }

    .latest-box {
      padding: 11px 13px;
      border-radius: var(--radius-md);
      background: var(--surface-soft);
      border: 1px solid var(--border);
      font-size: 13px;
      color: var(--ink-secondary);
      line-height: 1.55;
    }
    .latest-label {
      font-size: 12px;
      font-weight: 600;
      color: var(--ink-muted);
      margin-bottom: 3px;
    }

    .next-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 14px;
      border-radius: var(--radius-md);
      background: var(--blue-soft);
      font-size: 13px;
      color: var(--ink);
    }
    .next-row strong { color: var(--blue); font-weight: 600; }
    .next-link {
      color: var(--blue);
      font-weight: 500;
      white-space: nowrap;
    }
    .next-link:hover { text-decoration: underline; }

    .rail { display: grid; gap: 16px; }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-lg);
      padding: 18px 20px;
      box-shadow: var(--shadow);
    }
    .panel h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .panel-desc {
      margin: 6px 0 14px;
      font-size: 13px;
      color: var(--ink-secondary);
      line-height: 1.55;
    }

    .check-list { display: grid; gap: 9px; }
    .check-item {
      padding: 11px 12px;
      border-radius: var(--radius-md);
      background: var(--surface-soft);
      border: 1px solid var(--border);
      display: grid;
      gap: 6px;
    }
    .check-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .check-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      min-width: 0;
    }
    .check-label input {
      width: 16px;
      height: 16px;
      accent-color: var(--blue);
      cursor: pointer;
      flex: none;
    }
    .check-label.checked span {
      text-decoration: line-through;
      color: var(--ink-muted);
    }
    .check-hint {
      font-size: 12px;
      color: var(--ink-muted);
      padding-left: 24px;
    }
    .mini-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: none;
    }
    .mini-btn {
      padding: 4px 9px;
      border-radius: 8px;
      border: 1px solid var(--border-strong);
      background: var(--surface);
      color: var(--ink-secondary);
      font: inherit;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
    }
    .mini-btn:hover { color: var(--ink); border-color: rgba(0, 0, 0, 0.25); }
    .mini-btn-blue {
      background: var(--blue-soft);
      border-color: transparent;
      color: var(--blue);
    }
    .mini-btn-blue:hover { background: rgba(0, 113, 227, 0.16); color: var(--blue); }

    .timeline { display: grid; gap: 12px; margin-top: 12px; }
    .tl-item {
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
      display: grid;
      gap: 4px;
    }
    .tl-item:last-child { border-bottom: 0; padding-bottom: 0; }
    .tl-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      color: var(--ink-muted);
    }
    .tl-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--ink);
    }
    .tl-title:hover { color: var(--blue); }
    .tl-text {
      font-size: 12px;
      color: var(--ink-secondary);
      line-height: 1.5;
    }

    .closed-list {
      display: grid;
      gap: 10px;
    }
    .closed-row {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 14px 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .closed-left {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 14px;
      font-weight: 500;
    }
    .closed-check {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--green-soft);
      color: var(--green);
      display: grid;
      place-items: center;
      font-size: 12px;
      font-weight: 700;
      flex: none;
    }

    .alert-banner {
      margin-bottom: 18px;
      padding: 12px 16px;
      border-radius: var(--radius-md);
      background: var(--amber-soft);
      color: var(--amber);
      font-size: 13px;
      display: none;
    }

    .toast {
      position: fixed;
      bottom: 22px;
      left: 50%;
      transform: translateX(-50%) translateY(10px);
      padding: 10px 16px;
      border-radius: var(--radius-pill);
      background: rgba(29, 29, 31, 0.92);
      color: #fff;
      font-size: 13px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 180ms ease, transform 180ms ease;
      z-index: 40;
    }
    .toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    @media (max-width: 900px) {
      .metrics { grid-template-columns: 1fr; }
      .layout { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .steps-grid { grid-template-columns: 1fr; }
      .topbar-inner { padding: 12px 14px; }
      .wrap { padding: 18px 14px 48px; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <div class="brand-mark">M</div>
        <div>
          <div class="brand-title">MCar Lead 每日进度</div>
          <div class="brand-sub" id="site-pulse">正在读取最新状态…</div>
        </div>
      </div>
      <div class="topbar-actions">
        <div class="live-pill">
          <span class="live-dot" id="live-dot"></span>
          <span id="sync-status">同步中…</span>
        </div>
        <button class="btn" id="refresh-btn" type="button">立即刷新</button>
        <a class="btn btn-primary" href="https://search.google.com/search-console/inspect?resource_id=sc-domain%3Amechanichead.com" target="_blank" rel="noreferrer">打开谷歌后台 ↗</a>
      </div>
    </div>
  </header>

  <main class="wrap">
    <div class="alert-banner" id="offline-banner"></div>

    <section class="hero">
      <div>
        <h1>交接事项与推进看板</h1>
        <p id="hero-summary">每分钟自动拉取团队最新留言，一眼看清哪件事卡住了、下一步该谁做。</p>
      </div>
    </section>

    <section class="metrics" id="metrics"></section>

    <div class="layout">
      <section>
        <div class="section-head">
          <h2 class="section-title" id="list-heading">进行中的事项</h2>
          <div class="segmented" id="filters">
            <button type="button" data-filter="all" class="active">全部进行中</button>
            <button type="button" data-filter="老板">等我处理</button>
            <button type="button" data-filter="MUSE">等 MUSE 推进</button>
            <button type="button" data-filter="closed">已完成</button>
          </div>
        </div>
        <div id="main-list"></div>
      </section>

      <aside class="rail">
        <div class="panel">
          <div class="task-top">
            <h3>2 分钟就能做完：催谷歌收录</h3>
            <span class="badge badge-blue" id="gsc-done-badge">0 / 5</span>
          </div>
          <p class="panel-desc">点「去谷歌提交」会直接打开谷歌检查页，在页面里点一下「请求编入索引」再回来打勾即可。</p>
          <div class="check-list" id="gsc-list"></div>
        </div>

        <div class="panel">
          <div class="task-top">
            <h3>团队最近动态</h3>
            <a class="next-link" style="font-size:12px" href="https://github.com/hijabcantic-dotcom/mcar/issues" target="_blank" rel="noreferrer">全部对话 ↗</a>
          </div>
          <div class="timeline" id="timeline"></div>
        </div>
      </aside>
    </div>
  </main>

  <div class="toast" id="toast">已复制网址</div>

  <script>
    const CHECK_KEY = 'mcar-board-gsc-done-v1';
    let state = { data: null, filter: 'all', checked: {} };
    try { state.checked = JSON.parse(localStorage.getItem(CHECK_KEY) || '{}'); } catch {}

    let toastTimer = null;
    function showToast(text) {
      const el = document.getElementById('toast');
      el.textContent = text;
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
    }

    function esc(str) {
      return String(str ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
    }

    function statusBadge(item) {
      if (item.staleLevel === 'action') return '<span class="badge badge-amber">等你 2 分钟处理</span>';
      if (item.staleLevel === 'urgent') return '<span class="badge badge-coral">已停滞 ' + item.daysSinceUpdate + ' 天</span>';
      if (item.staleLevel === 'watch') return '<span class="badge badge-amber">已间隔 ' + item.daysSinceUpdate + ' 天</span>';
      return '<span class="badge badge-blue">推进中</span>';
    }

    function priorityBadge(p) {
      if (p === '高优') return '<span class="badge badge-coral">高优先级</span>';
      if (p === '中优') return '<span class="badge badge-blue">中优先级</span>';
      if (p === '低优') return '<span class="badge badge-muted">不着急</span>';
      return '<span class="badge badge-blue">' + esc(p) + '</span>';
    }

    function renderMetrics(d) {
      const el = document.getElementById('metrics');
      el.innerHTML = [
        '<div class="metric-card">' +
          '<div class="metric-head"><span>当前重点盯办</span><span class="badge ' + (d.summary.waitingAttention > 0 ? 'badge-amber' : 'badge-green') + '">' + d.summary.waitingAttention + ' 项需关注</span></div>' +
          '<div class="metric-value">' + d.summary.activeCount + ' 项进行中</div>' +
          '<div class="metric-note">等你处理 ' + d.summary.founderCount + ' 项 · 等 MUSE 推进 ' + d.summary.museCount + ' 项</div>' +
        '</div>',
        '<div class="metric-card">' +
          '<div class="metric-head"><span>博客与指南产出</span><span class="badge ' + (d.guides.blogPauseDays >= 7 ? 'badge-amber' : 'badge-green') + '">已停更 ' + d.guides.blogPauseDays + ' 天</span></div>' +
          '<div class="metric-value">' + d.guides.totalGuides + ' 篇已上线</div>' +
          '<div class="metric-note">已给 MUSE 派单：先补 3 篇本地对比，再恢复周更</div>' +
        '</div>',
        '<div class="metric-card">' +
          '<div class="metric-head"><span>谷歌搜索收录</span><span class="badge badge-green">目录 4/4 已读通</span></div>' +
          '<div class="metric-value">已收录 ' + d.gsc.indexedPages + ' 页</div>' +
          '<div class="metric-note">还有 ' + d.gsc.waitingPages + ' 页排队 · 近 3 月 ' + d.gsc.impressions + ' 次展示（' + esc(d.gsc.gscCheckedDate) + ' 复查）</div>' +
        '</div>',
      ].join('');
    }

    function renderMainList(d) {
      const container = document.getElementById('main-list');
      const heading = document.getElementById('list-heading');

      if (state.filter === 'closed') {
        heading.textContent = '已完成事项（' + d.closedItems.length + ' 项）';
        container.innerHTML = '<div class="closed-list">' + d.closedItems.map((item) => (
          '<a class="closed-row" href="' + esc(item.url) + '" target="_blank" rel="noreferrer">' +
            '<div class="closed-left"><span class="closed-check">✓</span><span>' + esc(item.title) + '</span></div>' +
            '<span class="badge badge-muted">完成于 ' + esc(item.dateLabel) + '</span>' +
          '</a>'
        )).join('') + '</div>';
        return;
      }

      const items = state.filter === 'all'
        ? d.activeItems
        : d.activeItems.filter((item) => item.owner === state.filter);

      heading.textContent = state.filter === 'all'
        ? '进行中的事项（' + items.length + '）'
        : (state.filter === '老板' ? '等我处理（' : '等 MUSE 推进（') + items.length + '）';

      if (items.length === 0) {
        container.innerHTML = '<div class="panel"><p class="panel-desc" style="margin:0">目前没有需要处理的事项，一切顺畅。</p></div>';
        return;
      }

      container.innerHTML = '<div class="cards">' + items.map((item) => {
        const fillClass = item.staleLevel === 'urgent' ? 'urgent' : item.staleLevel === 'action' ? 'action' : '';
        const stepsHtml = item.steps.map((s) => {
          const icon = s.state === 'done' ? '✓' : s.state === 'current' ? '●' : '○';
          return '<div class="step-item ' + s.state + '"><span>' + icon + '</span><span>' + esc(s.label) + '</span></div>';
        }).join('');
        return (
          '<article class="task-card">' +
            '<div class="task-top">' +
              '<div class="task-tags">' +
                priorityBadge(item.priority) +
                '<span class="badge badge-muted">负责：' + esc(item.owner) + '</span>' +
                statusBadge(item) +
              '</div>' +
              (item.number ? '<span style="font-size:12px;color:var(--ink-muted)">事项 #' + item.number + '</span>' : '') +
            '</div>' +
            '<h3 class="task-title">' + esc(item.title) + '</h3>' +
            '<p class="task-why">' + esc(item.why) + '</p>' +
            '<div class="steps-wrap">' +
              '<div class="bar-track"><div class="bar-fill ' + fillClass + '" style="width:' + item.progressPct + '%"></div></div>' +
              '<div class="steps-grid">' + stepsHtml + '</div>' +
            '</div>' +
            '<div class="latest-box">' +
              '<div class="latest-label">最新进展</div>' +
              '<div>' + esc(item.latestNote) + '</div>' +
            '</div>' +
            '<div class="next-row">' +
              '<div><strong>下一步：</strong>' + esc(item.nextStep) + '</div>' +
              '<a class="next-link" href="' + esc(item.url) + '" target="_blank" rel="noreferrer">查看详情 ↗</a>' +
            '</div>' +
          '</article>'
        );
      }).join('') + '</div>';
    }

    function renderGscChecklist(d) {
      const links = d.gscQuickLinks || [];
      const done = links.filter((l) => state.checked[l.key]).length;
      document.getElementById('gsc-done-badge').textContent = done + ' / ' + links.length;
      document.getElementById('gsc-done-badge').className = done === links.length ? 'badge badge-green' : 'badge badge-blue';

      const container = document.getElementById('gsc-list');
      container.innerHTML = links.map((item) => {
        const isDone = !!state.checked[item.key];
        const inspectUrl = 'https://search.google.com/search-console/inspect?resource_id=sc-domain%3Amechanichead.com&id=' + encodeURIComponent(item.url);
        return (
          '<div class="check-item">' +
            '<div class="check-top">' +
              '<label class="check-label ' + (isDone ? 'checked' : '') + '">' +
                '<input type="checkbox" data-key="' + esc(item.key) + '" ' + (isDone ? 'checked' : '') + ' />' +
                '<span>' + esc(item.label) + '</span>' +
              '</label>' +
              '<div class="mini-actions">' +
                '<button type="button" class="mini-btn" data-copy="' + esc(item.url) + '">复制</button>' +
                '<a class="mini-btn mini-btn-blue" href="' + esc(inspectUrl) + '" target="_blank" rel="noreferrer">去提交 ↗</a>' +
              '</div>' +
            '</div>' +
            '<div class="check-hint">' + esc(item.hint) + '</div>' +
          '</div>'
        );
      }).join('');

      container.querySelectorAll('input[data-key]').forEach((box) => {
        box.addEventListener('change', () => {
          state.checked[box.dataset.key] = box.checked;
          try { localStorage.setItem(CHECK_KEY, JSON.stringify(state.checked)); } catch {}
          renderGscChecklist(state.data);
          if (box.checked) showToast('已记下完成，继续下一条即可');
        });
      });

      container.querySelectorAll('button[data-copy]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(btn.dataset.copy);
            showToast('已复制网址，直接粘到谷歌检查框就行');
          } catch {
            showToast('复制失败，请直接点右侧“去提交”');
          }
        });
      });
    }

    function renderTimeline(d) {
      const container = document.getElementById('timeline');
      if (!d.timeline || d.timeline.length === 0) {
        container.innerHTML = '<div class="tl-text">暂无最新留言动态</div>';
        return;
      }
      container.innerHTML = d.timeline.map((t) => (
        '<div class="tl-item">' +
          '<div class="tl-head"><span>事项 #' + t.issueNumber + '</span><span>' + esc(t.dateLabel) + '</span></div>' +
          '<a class="tl-title" href="' + esc(t.url) + '" target="_blank" rel="noreferrer">' + esc(t.title) + ' ↗</a>' +
          '<div class="tl-text">' + esc(t.snippet) + '</div>' +
        '</div>'
      )).join('');
    }

    function renderAll(d) {
      state.data = d;
      document.getElementById('site-pulse').textContent = '网站运行正常 · 最近一次更新：' + d.latestGit.label;
      document.getElementById('sync-status').textContent = '已同步 · ' + d.syncedLabel;
      const dot = document.getElementById('live-dot');
      const banner = document.getElementById('offline-banner');
      if (d.githubOk) {
        dot.classList.remove('offline');
        banner.style.display = 'none';
      } else {
        dot.classList.add('offline');
        banner.style.display = 'block';
        banner.textContent = '暂时没连上 GitHub（可能是网络波动），当前先展示本地记录，稍后点“立即刷新”即可。';
      }
      renderMetrics(d);
      renderMainList(d);
      renderGscChecklist(d);
      renderTimeline(d);
    }

    async function loadBoard(force = false) {
      const btn = document.getElementById('refresh-btn');
      btn.disabled = true;
      btn.textContent = '同步中…';
      try {
        const res = await fetch('/api/board' + (force ? '?refresh=1' : ''), { cache: 'no-store' });
        const data = await res.json();
        renderAll(data);
        if (force) showToast('已同步最新进展');
      } catch {
        showToast('同步失败，请稍后重试');
      } finally {
        btn.disabled = false;
        btn.textContent = '立即刷新';
      }
    }

    document.getElementById('refresh-btn').addEventListener('click', () => loadBoard(true));
    document.querySelectorAll('#filters button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        document.querySelectorAll('#filters button').forEach((b) => b.classList.toggle('active', b === btn));
        if (state.data) renderMainList(state.data);
      });
    });

    loadBoard(false);
    setInterval(() => loadBoard(false), 60_000);
  </script>
</body>
</html>
`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  if (url.pathname === '/api/board') {
    const force = url.searchParams.get('refresh') === '1';
    const data = await loadBoardData(force);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(data));
    return;
  }

  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(HTML);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

server.listen(PORT, HOST, () => {
  console.log(`MCar Lead 每日进度看板已启动：http://${HOST}:${PORT}`);
});
