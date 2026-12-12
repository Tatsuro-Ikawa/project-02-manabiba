/** Step7 — 数値化する／行動宣言を作成／行動宣言完成 */

import {
  AFFIRMATION_PROFILE_V1,
  AFFIRMATION_SLOT_MAX_LENGTH,
  buildAffirmationMarkdown,
} from '@/lib/affirmationProfile';
import type { Step05Theme } from '@/lib/startProgram/step05Constants';
import { draftOf, poseForReason, reasonFlowReady, step06Progress } from '@/lib/startProgram/step06Constants';

export const STEP07_VISION_MAX_CHARS = 120;
export const STEP07_LABEL_MAX_CHARS = 40;
export const STEP07_LEVEL_MAX_CHARS = 80;
export const STEP07_TITLE_MAX_CHARS = 60;
export const STEP07_AI_REFRESH_MAX = 3;
export const STEP07_LEVEL_COUNT = 5;

export type Step07Phase = 'quantify' | 'declare' | 'complete';

export const STEP07_PHASES: { id: Step07Phase; label: string }[] = [
  { id: 'quantify', label: '数値化する' },
  { id: 'declare', label: '行動宣言を作成' },
  { id: 'complete', label: '行動宣言完成' },
];

export function parseStep07Phase(raw: string | null): Step07Phase | null {
  if (raw === 'quantify' || raw === 'declare' || raw === 'complete') return raw;
  return null;
}

/* ---------- 達成時期 ---------- */

export type Step07Precision = 'date' | 'monthPart' | 'quarter' | 'half';
export type Step07MonthPart = 'early' | 'mid' | 'late';

export const STEP07_PRECISIONS: { id: Step07Precision; label: string }[] = [
  { id: 'date', label: '月日' },
  { id: 'monthPart', label: '月（上旬・中旬・下旬）' },
  { id: 'quarter', label: '四半期' },
  { id: 'half', label: '半期' },
];

export const STEP07_MONTH_PARTS: { id: Step07MonthPart; label: string }[] = [
  { id: 'early', label: '上旬' },
  { id: 'mid', label: '中旬' },
  { id: 'late', label: '下旬' },
];

export type Step07Target = {
  precision: Step07Precision;
  year: string;
  month: string;
  day: string;
  part: Step07MonthPart;
  quarter: '1' | '2' | '3' | '4';
  half: '1' | '2';
};

export function emptyStep07Target(): Step07Target {
  return { precision: 'quarter', year: '', month: '', day: '', part: 'early', quarter: '1', half: '1' };
}

function validYear(y: string): number | null {
  return /^\d{4}$/.test(y.trim()) ? Number(y.trim()) : null;
}

function validMonth(m: string): number | null {
  const n = Number(m);
  return /^\d{1,2}$/.test(m.trim()) && n >= 1 && n <= 12 ? n : null;
}

function validDay(y: number, m: number, d: string): number | null {
  const n = Number(d);
  if (!/^\d{1,2}$/.test(d.trim()) || n < 1) return null;
  const last = new Date(y, m, 0).getDate();
  return n <= last ? n : null;
}

/** 「2027年第2四半期」「2027年7月」などの表示用文字列。未入力・不正は空 */
export function formatStep07Target(t: Step07Target): string {
  const y = validYear(t.year);
  if (y == null) return '';
  if (t.precision === 'date') {
    const m = validMonth(t.month);
    if (m == null) return '';
    const d = validDay(y, m, t.day);
    return d == null ? '' : `${y}年${m}月${d}日`;
  }
  if (t.precision === 'monthPart') {
    const m = validMonth(t.month);
    if (m == null) return '';
    const part = STEP07_MONTH_PARTS.find((p) => p.id === t.part)?.label ?? '';
    return `${y}年${m}月${part}`;
  }
  if (t.precision === 'quarter') return `${y}年第${t.quarter}四半期`;
  return `${y}年${t.half === '1' ? '上半期' : '下半期'}`;
}

export function step07TargetReady(t: Step07Target): boolean {
  return formatStep07Target(t) !== '';
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** 将来の計画（plans）へ写すための代表日（期間の末日）。YYYY-MM-DD。不正は null */
export function step07TargetDate(t: Step07Target): string | null {
  const y = validYear(t.year);
  if (y == null || !step07TargetReady(t)) return null;
  const endOfMonth = (m: number) => new Date(y, m, 0).getDate();
  if (t.precision === 'date') {
    return `${y}-${pad2(Number(t.month))}-${pad2(Number(t.day))}`;
  }
  if (t.precision === 'monthPart') {
    const m = Number(t.month);
    const day = t.part === 'early' ? 10 : t.part === 'mid' ? 20 : endOfMonth(m);
    return `${y}-${pad2(m)}-${pad2(day)}`;
  }
  if (t.precision === 'quarter') {
    const m = Number(t.quarter) * 3;
    return `${y}-${pad2(m)}-${pad2(endOfMonth(m))}`;
  }
  const m = t.half === '1' ? 6 : 12;
  return `${y}-${pad2(m)}-${pad2(endOfMonth(m))}`;
}

/* ---------- 指標（数値・レベル） ---------- */

export type Step07Metric = { label: string; value: string; unit: string };
export type Step07Level = { name: string; levels: string[]; targetLevel: number | null };

export const STEP07_UNITS = ['個/月', '回/月', '件/月', '時間/月', '人/月', '万円/月', '冊/月'];

export function emptyStep07Metric(): Step07Metric {
  return { label: '', value: '', unit: STEP07_UNITS[0] };
}

export function emptyStep07Level(): Step07Level {
  return { name: '', levels: Array.from({ length: STEP07_LEVEL_COUNT }, () => ''), targetLevel: null };
}

export function metricReady(m: Step07Metric): boolean {
  return m.label.trim().length > 0 && m.value.trim().length > 0;
}

export function levelReady(l: Step07Level): boolean {
  return (
    l.name.trim().length > 0 &&
    l.targetLevel != null &&
    (l.levels[l.targetLevel - 1] ?? '').trim().length > 0
  );
}

/** 「達成している」の指標文。数値・レベルの両方なし → 空（宣言文ではその行を省略） */
export function composeAchieved(q: Step07Quantify): string {
  const parts: string[] = [];
  if (metricReady(q.metric)) parts.push(`${q.metric.label.trim()} ${q.metric.value.trim()}${q.metric.unit}`);
  if (levelReady(q.level)) parts.push(`「${q.level.name.trim()}」レベル${q.level.targetLevel}`);
  return parts.join(' と ');
}

/* ---------- 状態 ---------- */

export type Step07Quantify = {
  vision: string;
  /** Step5 の持ち方で初期投入済みか */
  visionSeeded: boolean;
  metric: Step07Metric;
  level: Step07Level;
  target: Step07Target;
};

export type Step07HistoryEntry = { at: number; title: string; body: string };

export type Step07Declare = {
  slots: Record<string, string>;
  title: string;
  /** 参照（7-1／Step5／Step6）から初回プリフィル済みか */
  prefilled: boolean;
  /** プリフィル時点の参照（変更の弱い注意用） */
  refSnapshot: string | null;
  savedAt: number | null;
  /** 発行（今回はローカル確定。気づきノートへの書き込みは別途） */
  publishedAt: number | null;
  publishedTitle: string;
  publishedBody: string;
  /** 将来、気づきノートの affirmations ID を持つ */
  publishedId: string | null;
  history: Step07HistoryEntry[];
};

export type Step07State = {
  quantify: Step07Quantify;
  declare: Step07Declare;
  aiRefreshCount: number;
  aiRefreshDateKey: string | null;
};

export function emptyStep07Quantify(): Step07Quantify {
  return {
    vision: '',
    visionSeeded: false,
    metric: emptyStep07Metric(),
    level: emptyStep07Level(),
    target: emptyStep07Target(),
  };
}

export function emptyStep07Declare(): Step07Declare {
  return {
    slots: {},
    title: '',
    prefilled: false,
    refSnapshot: null,
    savedAt: null,
    publishedAt: null,
    publishedTitle: '',
    publishedBody: '',
    publishedId: null,
    history: [],
  };
}

export function emptyStep07State(): Step07State {
  return {
    quantify: emptyStep07Quantify(),
    declare: emptyStep07Declare(),
    aiRefreshCount: 0,
    aiRefreshDateKey: null,
  };
}

function s07(theme: Step05Theme): Step07State {
  return theme.step07 ?? emptyStep07State();
}

export function withQuantify(theme: Step05Theme, patch: Partial<Step07Quantify>): Step05Theme {
  const s = s07(theme);
  return { ...theme, step07: { ...s, quantify: { ...s.quantify, ...patch } } };
}

export function withDeclare(theme: Step05Theme, patch: Partial<Step07Declare>): Step05Theme {
  const s = s07(theme);
  return { ...theme, step07: { ...s, declare: { ...s.declare, ...patch } } };
}

export function withDeclareSlot(theme: Step05Theme, slotId: string, value: string): Step05Theme {
  const s = s07(theme);
  return withDeclare(theme, { slots: { ...s.declare.slots, [slotId]: value } });
}

/* ---------- 進捗・解禁 ---------- */

export function quantifyReady(q: Step07Quantify): boolean {
  return q.vision.trim().length > 0 && step07TargetReady(q.target);
}

export const STEP07_REQUIRED_SLOTS = [
  'oneYear.self',
  'oneYear.byWhen',
  'do.action',
  'be.statement',
  'final.declaration',
] as const;

export function declareReady(d: Step07Declare): boolean {
  return (
    d.title.trim().length > 0 && STEP07_REQUIRED_SLOTS.every((id) => (d.slots[id] ?? '').trim().length > 0)
  );
}

export function step07Progress(theme: Step05Theme | undefined) {
  const s = theme?.step07 ?? emptyStep07State();
  const quantifyDone = quantifyReady(s.quantify);
  const published = s.declare.publishedAt != null;
  return {
    quantifyDone,
    declareUnlocked: quantifyDone,
    declareDone: published,
    completeUnlocked: published,
    completeDone: published,
    completed: published,
  };
}

/** Step7 入場：Step6 で最低1課題の流れができている */
export function step07Entry(theme: Step05Theme | undefined, reasonIds: string[]): boolean {
  return step06Progress(theme, reasonIds).completed;
}

/** 本線課題：Step6 で選択中かつ流れ完成 → 流れ完成の先頭 → 選択中 */
export function mainReasonId(theme: Step05Theme, reasonIds: string[]): string | null {
  const selected = theme.step06?.selectedReasonId ?? null;
  if (selected && reasonIds.includes(selected) && reasonFlowReady(theme, selected, theme.step06)) {
    return selected;
  }
  const ready = reasonIds.find((id) => reasonFlowReady(theme, id, theme.step06));
  return ready ?? (selected && reasonIds.includes(selected) ? selected : null);
}

/* ---------- プリフィル ---------- */

function stripPeriod(s: string): string {
  return s.trim().replace(/[。.]+$/, '');
}

/** 参照（Step5／Step6／7-1）から宣言スロットの初期値を作る */
export function buildStep07Prefill(theme: Step05Theme, reasonId: string): Record<string, string> {
  const q = s07(theme).quantify;
  const pose = poseForReason(theme, reasonId);
  const draft = draftOf(theme.step06, reasonId);
  const be = pose.beTexts
    .map((b) => stripPeriod(b.text))
    .filter(Boolean)
    .join('。');
  return {
    'oneYear.byWhen': formatStep07Target(q.target),
    'oneYear.self': q.vision.trim(),
    'oneYear.achieved': composeAchieved(q),
    'do.action': stripPeriod(pose.doText),
    'be.statement': be ? `${be}。` : '',
    'rebuttal.scene': draft.scene.trim(),
    'rebuttal.words': draft.newHeartWords.trim(),
  };
}

export function defaultDeclarationTitle(domainLabel: string): string {
  return `${domainLabel} 行動宣言`;
}

function clipSlot(s: string): string {
  return [...s].slice(0, AFFIRMATION_SLOT_MAX_LENGTH).join('');
}

/** force=false: 初回のみ。force=true: 「参照を入れ直す」（最終宣言・タイトルは保持） */
export function applyStep07Prefill(
  theme: Step05Theme,
  reasonId: string,
  domainLabel: string,
  force: boolean
): Step05Theme {
  const d = s07(theme).declare;
  if (d.prefilled && !force) return theme;
  const prefill = buildStep07Prefill(theme, reasonId);
  const slots = { ...d.slots };
  for (const [k, v] of Object.entries(prefill)) slots[k] = clipSlot(v);
  return withDeclare(theme, {
    slots,
    title: d.title.trim() ? d.title : defaultDeclarationTitle(domainLabel),
    prefilled: true,
    refSnapshot: JSON.stringify(prefill),
  });
}

export function step07RefChanged(theme: Step05Theme, reasonId: string): boolean {
  const d = s07(theme).declare;
  if (!d.prefilled || d.refSnapshot == null) return false;
  return d.refSnapshot !== JSON.stringify(buildStep07Prefill(theme, reasonId));
}

/* ---------- 発行（ローカル確定） ---------- */

export function step07Markdown(slots: Record<string, string>): string {
  return buildAffirmationMarkdown(AFFIRMATION_PROFILE_V1, slots);
}

export function publishStep07(theme: Step05Theme, now: number): Step05Theme {
  const d = s07(theme).declare;
  const body = step07Markdown(d.slots);
  const history =
    d.publishedAt != null && d.publishedBody && (d.publishedBody !== body || d.publishedTitle !== d.title)
      ? [{ at: d.publishedAt, title: d.publishedTitle, body: d.publishedBody }, ...d.history]
      : d.history;
  return withDeclare(theme, {
    publishedAt: now,
    publishedTitle: d.title.trim(),
    publishedBody: body,
    savedAt: now,
    history,
  });
}

/** 発行後の本文を直接編集して保存（前版は履歴へ） */
export function editPublishedStep07(theme: Step05Theme, body: string, now: number): Step05Theme {
  const d = s07(theme).declare;
  if (d.publishedAt == null) return theme;
  const text = body.trim();
  if (!text || text === d.publishedBody) return theme;
  return withDeclare(theme, {
    publishedBody: text,
    publishedAt: now,
    history: [{ at: d.publishedAt, title: d.publishedTitle, body: d.publishedBody }, ...d.history],
  });
}

/* ---------- ダミー Ai（指標案） ---------- */

export type Step07AiData = {
  metrics: Step07Metric[];
  level: { name: string; levels: string[] };
};

export function buildDummyStep07Ai(input: { domainLabel: string; doText: string; variant?: number }): Step07AiData {
  const v = (input.variant ?? 0) % 2;
  const metrics: Step07Metric[] =
    v === 0
      ? [
          { label: '行動の実施回数', value: '4', unit: '回/月' },
          { label: '取り組んだ時間', value: '10', unit: '時間/月' },
          { label: '成果の件数', value: '3', unit: '件/月' },
        ]
      : [
          { label: '人に共有した回数', value: '2', unit: '回/月' },
          { label: '試した数', value: '5', unit: '個/月' },
          { label: '学びに使った時間', value: '8', unit: '時間/月' },
        ];
  const levels =
    v === 0
      ? [
          '基本的なことなら自分でできる、と話せる',
          '身近な場面で一通りできる、と話せる',
          '難しいことにも落ち着いて取り組める、と話せる',
          '自分なりの工夫を加えて続けられる、と話せる',
          '周りから認められる成果がある、と話せる',
        ]
      : [
          'まず一歩を踏み出せた、と話せる',
          '小さく試して振り返れている、と話せる',
          '自分のやり方が見えてきた、と話せる',
          '人に勧められる形になってきた、と話せる',
          '自信を持って続けている、と話せる',
        ];
  return { metrics, level: { name: `${input.domainLabel}の自信度`, levels } };
}
