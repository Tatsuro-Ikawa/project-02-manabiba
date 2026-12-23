import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import type { NextRequest } from 'next/server';
import { getFirebaseAdminApp } from '@/lib/firebaseAdmin';
import { requireBearerUid } from '@/lib/server/bearerAuth';
import {
  AI_USAGE_RETENTION_OPTIONS,
  AI_USAGE_SETTINGS_DEFAULT,
  emptyAiUsageTotals,
  type AiUsageFeature,
  type AiUsageRetentionDays,
  type AiUsageSettings,
  type AiUsageStatus,
  type AiUsageTokenCounts,
  type AiUsageTotals,
} from '@/lib/aiUsage/types';

const EVENTS = 'ai_usage_events';
const DAILY = 'ai_usage_daily';
const USER_DAILY = 'ai_usage_user_daily';
const SETTINGS_DOC = 'ai_usage_meta/settings';

function db() {
  return getFirebaseAdminApp().firestore();
}

export function jstDateKey(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function addDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d) + days * 86_400_000;
  const dt = new Date(utc);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function eachDateKey(from: string, to: string): string[] {
  const out: string[] = [];
  let cur = from;
  while (cur <= to && out.length < 400) {
    out.push(cur);
    cur = addDateKey(cur, 1);
  }
  return out;
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
}

export function readVertexUsage(usage: unknown): AiUsageTokenCounts {
  const u = (usage ?? {}) as Record<string, unknown>;
  const inputTokens = num(u.promptTokenCount);
  const outputTokens = num(u.candidatesTokenCount);
  const thoughtTokens = num(u.thoughtsTokenCount);
  const total = num(u.totalTokenCount);
  const summed = inputTokens + outputTokens + thoughtTokens;
  return {
    inputTokens,
    outputTokens,
    thoughtTokens,
    totalTokens: total || summed,
  };
}

function estimateYen(tokens: AiUsageTokenCounts, model: string, settings: AiUsageSettings): number {
  const price = settings.modelPrices[model];
  if (!price) return 0;
  const usd =
    (tokens.inputTokens / 1_000_000) * price.inputUsdPerMillion +
    ((tokens.outputTokens + tokens.thoughtTokens) / 1_000_000) * price.outputUsdPerMillion;
  return usd * settings.usdJpy;
}

export async function readAiUsageSettings(): Promise<AiUsageSettings> {
  const snap = await db().doc(SETTINGS_DOC).get();
  const data = snap.data() ?? {};
  const retention = AI_USAGE_RETENTION_OPTIONS.includes(data.retentionDays)
    ? (data.retentionDays as AiUsageRetentionDays)
    : AI_USAGE_SETTINGS_DEFAULT.retentionDays;
  const prices: AiUsageSettings['modelPrices'] = {};
  if (data.modelPrices && typeof data.modelPrices === 'object') {
    for (const [model, raw] of Object.entries(data.modelPrices as Record<string, Record<string, unknown>>)) {
      prices[model] = {
        inputUsdPerMillion: Number(raw?.inputUsdPerMillion) || 0,
        outputUsdPerMillion: Number(raw?.outputUsdPerMillion) || 0,
      };
    }
  }
  return {
    retentionDays: retention,
    usdJpy: Number(data.usdJpy) > 0 ? Number(data.usdJpy) : AI_USAGE_SETTINGS_DEFAULT.usdJpy,
    dailyTokenWarn: typeof data.dailyTokenWarn === 'number' && data.dailyTokenWarn > 0 ? data.dailyTokenWarn : null,
    monthlyBudgetYen:
      typeof data.monthlyBudgetYen === 'number' && data.monthlyBudgetYen > 0 ? data.monthlyBudgetYen : null,
    modelPrices: prices,
  };
}

export async function writeAiUsageSettings(next: AiUsageSettings): Promise<void> {
  await db().doc(SETTINGS_DOC).set({ ...next, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

export async function recordAiUsage(params: {
  uid: string;
  feature: AiUsageFeature;
  model: string;
  status: AiUsageStatus;
  usage?: unknown;
  durationMs: number;
  inputChars?: number;
  outputChars?: number;
}): Promise<void> {
  try {
    const settings = await readAiUsageSettings();
    const tokens = readVertexUsage(params.usage);
    const yen = estimateYen(tokens, params.model, settings);
    const now = new Date();
    const dateKey = jstDateKey(now);
    const ok = params.status === 'success';
    const inc = {
      calls: FieldValue.increment(1),
      successCalls: FieldValue.increment(ok ? 1 : 0),
      failedCalls: FieldValue.increment(ok ? 0 : 1),
      inputTokens: FieldValue.increment(tokens.inputTokens),
      outputTokens: FieldValue.increment(tokens.outputTokens),
      thoughtTokens: FieldValue.increment(tokens.thoughtTokens),
      totalTokens: FieldValue.increment(tokens.totalTokens),
      estimatedYen: FieldValue.increment(yen),
      [`byFeature.${params.feature}.calls`]: FieldValue.increment(1),
      [`byFeature.${params.feature}.totalTokens`]: FieldValue.increment(tokens.totalTokens),
      [`byFeature.${params.feature}.estimatedYen`]: FieldValue.increment(yen),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const batch = db().batch();
    batch.set(db().collection(EVENTS).doc(), {
      uid: params.uid,
      feature: params.feature,
      model: params.model,
      status: params.status,
      ...tokens,
      estimatedYen: yen,
      durationMs: Math.max(0, Math.floor(params.durationMs)),
      inputChars: params.inputChars ?? null,
      outputChars: params.outputChars ?? null,
      dateKey,
      createdAt: Timestamp.fromDate(now),
    });
    batch.set(db().collection(DAILY).doc(dateKey), { dateKey, ...inc }, { merge: true });
    batch.set(
      db().collection(USER_DAILY).doc(`${params.uid}_${dateKey}`),
      { uid: params.uid, dateKey, ...inc },
      { merge: true }
    );
    await batch.commit();
  } catch (e) {
    console.error('ai usage record failed', e);
  }
}

/** API から呼ぶ。記録の失敗で利用者の応答を止めない */
export async function recordAiUsageFromRequest(
  request: NextRequest,
  params: Omit<Parameters<typeof recordAiUsage>[0], 'uid'>
): Promise<void> {
  try {
    const auth = await requireBearerUid(request);
    if (!auth.ok) return;
    await recordAiUsage({ ...params, uid: auth.uid });
  } catch (e) {
    console.error('ai usage record from request failed', e);
  }
}

/** 保存期間を過ぎた個々の記録だけを消す。集計は残す */
export async function purgeExpiredAiUsageEvents(limit = 300): Promise<number> {
  const settings = await readAiUsageSettings();
  if (settings.retentionDays === 0) return 0;
  const cutoff = Timestamp.fromMillis(Date.now() - settings.retentionDays * 86_400_000);
  const snap = await db().collection(EVENTS).where('createdAt', '<', cutoff).limit(limit).get();
  if (snap.empty) return 0;
  const batch = db().batch();
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  return snap.size;
}

function addTotals(target: AiUsageTotals, data: FirebaseFirestore.DocumentData | undefined) {
  if (!data) return;
  target.calls += num(data.calls);
  target.successCalls += num(data.successCalls);
  target.failedCalls += num(data.failedCalls);
  target.inputTokens += num(data.inputTokens);
  target.outputTokens += num(data.outputTokens);
  target.thoughtTokens += num(data.thoughtTokens);
  target.totalTokens += num(data.totalTokens);
  target.estimatedYen += typeof data.estimatedYen === 'number' ? data.estimatedYen : 0;
}

export async function loadAiUsagePeriodTotals(from: string, to: string): Promise<AiUsageTotals> {
  const days = eachDateKey(from, to);
  const dailySnaps = await db().getAll(...days.map((d) => db().collection(DAILY).doc(d)));
  const totals = emptyAiUsageTotals();
  dailySnaps.forEach((snap) => addTotals(totals, snap.data()));
  return totals;
}

export async function loadAiUsageOverview(from: string, to: string) {
  const days = eachDateKey(from, to);
  const dailySnaps = await db().getAll(...days.map((d) => db().collection(DAILY).doc(d)));
  const totals = emptyAiUsageTotals();
  const byFeature: Record<string, { calls: number; totalTokens: number; estimatedYen: number }> = {};
  const daily = days.map((dateKey, i) => {
    const data = dailySnaps[i]?.data();
    addTotals(totals, data);
    const features = (data?.byFeature ?? {}) as Record<string, { calls?: number; totalTokens?: number; estimatedYen?: number }>;
    for (const [feature, row] of Object.entries(features)) {
      const cur = byFeature[feature] ?? { calls: 0, totalTokens: 0, estimatedYen: 0 };
      cur.calls += num(row.calls);
      cur.totalTokens += num(row.totalTokens);
      cur.estimatedYen += typeof row.estimatedYen === 'number' ? row.estimatedYen : 0;
      byFeature[feature] = cur;
    }
    return {
      dateKey,
      calls: num(data?.calls),
      totalTokens: num(data?.totalTokens),
      estimatedYen: typeof data?.estimatedYen === 'number' ? data.estimatedYen : 0,
      failedCalls: num(data?.failedCalls),
    };
  });

  const userSnap = await db().collection(USER_DAILY).where('dateKey', '>=', from).where('dateKey', '<=', to).get();
  const users = new Map<string, AiUsageTotals & { uid: string; lastDateKey: string; peakDayTokens: number }>();
  const dayByUser = new Map<string, number>();
  userSnap.docs.forEach((doc) => {
    const data = doc.data();
    const uid = String(data.uid ?? '');
    if (!uid) return;
    const cur = users.get(uid) ?? { uid, lastDateKey: '', peakDayTokens: 0, ...emptyAiUsageTotals() };
    addTotals(cur, data);
    const dateKey = String(data.dateKey ?? '');
    if (dateKey >= cur.lastDateKey) cur.lastDateKey = dateKey;
    cur.peakDayTokens = Math.max(cur.peakDayTokens, num(data.totalTokens));
    users.set(uid, cur);
    dayByUser.set(`${uid}_${dateKey}`, num(data.totalTokens));
  });

  const profiles = await Promise.all(
    [...users.keys()].map(async (uid) => {
      const snap = await db().doc(`users/${uid}`).get();
      const data = snap.data() ?? {};
      return {
        uid,
        displayName: typeof data.displayName === 'string' && data.displayName ? data.displayName : '（名称なし）',
        email: typeof data.email === 'string' ? data.email : '',
        plan: typeof data.subscription?.plan === 'string' ? data.subscription.plan : '',
      };
    })
  );
  const profileByUid = new Map(profiles.map((p) => [p.uid, p]));

  const ranking = [...users.values()]
    .map((u) => ({ ...u, ...(profileByUid.get(u.uid) ?? { displayName: '（不明）', email: '', plan: '' }) }))
    .sort((a, b) => b.totalTokens - a.totalTokens);

  return { totals, daily, byFeature, ranking, userCount: ranking.length };
}

export async function loadAiUsageUserDetail(uid: string, from: string, to: string) {
  const days = eachDateKey(from, to);
  const snaps = await db().getAll(...days.map((d) => db().collection(USER_DAILY).doc(`${uid}_${d}`)));
  const totals = emptyAiUsageTotals();
  const daily = days.map((dateKey, i) => {
    const data = snaps[i]?.data();
    addTotals(totals, data);
    return {
      dateKey,
      calls: num(data?.calls),
      totalTokens: num(data?.totalTokens),
      estimatedYen: typeof data?.estimatedYen === 'number' ? data.estimatedYen : 0,
    };
  });

  const profileSnap = await db().doc(`users/${uid}`).get();
  const profile = profileSnap.data() ?? {};
  const eventsSnap = await db()
    .collection(EVENTS)
    .where('uid', '==', uid)
    .orderBy('createdAt', 'desc')
    .limit(80)
    .get();
  const events = eventsSnap.docs
    .map((doc) => {
      const d = doc.data();
      const created = d.createdAt instanceof Timestamp ? d.createdAt.toDate().toISOString() : null;
      return {
        id: doc.id,
        createdAt: created,
        dateKey: typeof d.dateKey === 'string' ? d.dateKey : '',
        feature: d.feature,
        model: d.model,
        status: d.status,
        totalTokens: num(d.totalTokens),
        inputTokens: num(d.inputTokens),
        outputTokens: num(d.outputTokens),
        thoughtTokens: num(d.thoughtTokens),
        estimatedYen: typeof d.estimatedYen === 'number' ? d.estimatedYen : 0,
        durationMs: num(d.durationMs),
      };
    })
    .filter((e) => !e.dateKey || (e.dateKey >= from && e.dateKey <= to))
    .slice(0, 50);

  return {
    uid,
    displayName: typeof profile.displayName === 'string' ? profile.displayName : '（名称なし）',
    email: typeof profile.email === 'string' ? profile.email : '',
    totals,
    daily,
    events,
  };
}
