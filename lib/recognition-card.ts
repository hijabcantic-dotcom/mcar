import { fillGamificationCopy, gamificationCopy } from './gamification-copy';
import type { Locale, RecognitionEntry, RecognitionMetric, SalesDailyRing, ShowroomRecognition, SpeedStreak } from './types';

const metricLabels = { speed: 'tabSpeed', drives: 'tabDrives', deals: 'tabDeals' } as const;
const blue = '#0066cc';
const green = '#16a34a';
const ink = '#1d1d1f';
const muted = '#52525b';
const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans Thai", Tahoma, sans-serif';
const rankColors = [['#fef3c7', '#92400e'], ['#f1f5f9', '#475569'], ['#ffedd5', '#9a3412']];

export function recognitionWeekLabel(lang: Locale, weekStart: string, weekEnd: string) {
  const format = new Intl.DateTimeFormat(lang, { month: 'short', day: 'numeric', timeZone: 'Asia/Bangkok' });
  return format.formatRange(new Date(weekStart + 'T00:00:00+07:00'), new Date(weekEnd + 'T00:00:00+07:00'));
}

export function recognitionName(lang: Locale, entry: RecognitionEntry) {
  return lang === 'th' && entry.thai ? entry.thai : entry.name;
}

export function recognitionMetricText(lang: Locale, metric: RecognitionMetric, entry: RecognitionEntry) {
  const copy = gamificationCopy[lang];
  const { count, medianResponseMin } = entry;
  if (metric === 'speed' && medianResponseMin != null) {
    return fillGamificationCopy(copy.metricSpeed, { count, min: Math.round(medianResponseMin * 10) / 10 });
  }
  const template = metric === 'speed' ? copy.metricSpeedNoMedian : metric === 'drives' ? copy.metricDrives : copy.metricDeals;
  return fillGamificationCopy(template, { count });
}

export function buildTop3CardData(lang: Locale, workspaceName: string, recognition: ShowroomRecognition, metric: RecognitionMetric) {
  return {
    workspaceName,
    week: recognitionWeekLabel(lang, recognition.weekStart, recognition.weekEnd),
    subtitle: gamificationCopy[lang].cardTop3Subtitle,
    metric: gamificationCopy[lang][metricLabels[metric]],
    rows: recognition.boards[metric].slice(0, 3).map(entry => ({
      name: recognitionName(lang, entry),
      value: recognitionMetricText(lang, metric, entry),
    })),
  };
}

export function buildDailyClearCardData(lang: Locale, salesName: string, ring: SalesDailyRing, streak: SpeedStreak) {
  const copy = gamificationCopy[lang];
  return {
    salesName,
    day: ring.day,
    subtitle: copy.cardDailySubtitle,
    metrics: [
      { label: copy.cardDailyHandled, value: `${ring.totalDone} ${copy.cardItemsUnit}` },
      { label: copy.cardDailyStreak, value: `${streak.streakDays} ${copy.cardDaysUnit}` },
    ],
  };
}

function filenameDay(day: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? '-' + day : '';
}

export function buildTop3CardFilename(metric: RecognitionMetric, weekStart: string) {
  const suffix = Object.hasOwn(metricLabels, metric) ? '-' + metric : '';
  return `mcar-lead-top3${suffix}${filenameDay(weekStart)}.png`;
}

export function buildDailyClearCardFilename(day: string) {
  return `mcar-lead-daily-clear${filenameDay(day)}.png`;
}

function card(canvas: HTMLCanvasElement, accent: string, thaiFont?: string) {
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D context is unavailable');
  const ctx = context;
  const fontStack = thaiFont ? thaiFont + `, ${font}` : font;

  function print(value: string, x: number, y: number, size: number, weight: number, color: string, max: number, align: CanvasTextAlign = 'left') {
    ctx.font = `${weight} ${size}px ${fontStack}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, max);
  }

  function box(x: number, y: number, width: number, height: number, radius: number, fill: string) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  ctx.fillStyle = '#f5f5f7';
  ctx.fillRect(0, 0, 1080, 1350);
  box(64, 60, 952, 1228, 38, '#ffffff');
  box(112, 116, 42, 8, 4, accent);
  ctx.fillStyle = '#e5e5ea';
  ctx.fillRect(112, 1163, 856, 2);
  print('MCar Lead', 112, 1227, 24, 500, muted, 856);
  return { ctx, print, box };
}

export function renderTop3CardPng(canvas: HTMLCanvasElement, data: ReturnType<typeof buildTop3CardData>, thaiFont?: string) {
  const { print, box } = card(canvas, blue, thaiFont);
  print(data.subtitle, 172, 130, 30, 600, blue, 796);
  print(data.workspaceName, 112, 250, 58, 600, ink, 856);
  print(data.week, 112, 330, 35, 400, muted, 856);
  box(112, 412, 856, 126, 26, '#edf5ff');
  print(data.metric, 146, 493, 42, 600, blue, 788);
  data.rows.forEach(({ name, value }, index) => {
    const y = 605 + index * 166;
    const [background, color] = rankColors[index];
    box(112, y, 856, 134, 22, '#f5f5f7');
    box(142, y + 33, 68, 68, 34, background);
    print(String(index + 1), 176, y + 79, 32, 600, color, 52, 'center');
    print(name, 236, y + 80, 38, 600, ink, 360);
    print(value, 936, y + 79, 30, 500, muted, 310, 'right');
  });
  return canvas.toDataURL('image/png');
}

export function renderDailyClearCardPng(canvas: HTMLCanvasElement, data: ReturnType<typeof buildDailyClearCardData>, thaiFont?: string) {
  const { ctx, print, box } = card(canvas, green, thaiFont);
  print(data.subtitle, 172, 130, 30, 600, green, 796);
  print(data.salesName, 112, 250, 58, 600, ink, 856);
  print(data.day, 112, 330, 35, 400, muted, 856);

  ctx.beginPath();
  ctx.arc(540, 594, 172, 0, Math.PI * 2);
  ctx.strokeStyle = green;
  ctx.lineWidth = 22;
  ctx.stroke();
  print('100%', 540, 629, 92, 600, green, 286, 'center');

  data.metrics.forEach(({ label, value }, i) => {
    const x = 112 + i * 436;
    box(x, 858, 420, 196, 24, '#f5f5f7');
    print(label, x + 28, 927, 31, 500, muted, 364);
    print(value, x + 28, 1003, 49, 600, ink, 364);
  });
  return canvas.toDataURL('image/png');
}
