import { NextRequest, NextResponse } from 'next/server';
import {
  AI_USAGE_RETENTION_OPTIONS,
  type AiUsageRetentionDays,
  type AiUsageSettings,
} from '@/lib/aiUsage/types';
import {
  addDateKey,
  jstDateKey,
  loadAiUsageOverview,
  loadAiUsagePeriodTotals,
  loadAiUsageUserDetail,
  purgeExpiredAiUsageEvents,
  readAiUsageSettings,
  writeAiUsageSettings,
} from '@/lib/server/aiUsageStore';
import { requireAdmin } from '@/lib/server/requireAdmin';

export const runtime = 'nodejs';

function rangeFromQuery(params: URLSearchParams): { from: string; to: string } {
  const today = jstDateKey();
  const preset = params.get('range') ?? 'month';
  if (preset === 'today') return { from: today, to: today };
  if (preset === '7d') return { from: addDateKey(today, -6), to: today };
  if (preset === '30d') return { from: addDateKey(today, -29), to: today };
  if (preset === 'prevMonth') {
    const [y, m] = today.split('-').map(Number);
    const prev = m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
    const from = `${prev.y}-${String(prev.m).padStart(2, '0')}-01`;
    const last = addDateKey(`${today.slice(0, 8)}01`, -1);
    return { from, to: last };
  }
  if (preset === 'custom') {
    const dateKey = /^\d{4}-\d{2}-\d{2}$/;
    const from = dateKey.test(params.get('from') || '') ? (params.get('from') as string) : today;
    const to = dateKey.test(params.get('to') || '') ? (params.get('to') as string) : today;
    return from <= to ? { from, to } : { from: to, to: from };
  }
  return { from: `${today.slice(0, 8)}01`, to: today };
}

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin.ok) return admin.response;

  const params = request.nextUrl.searchParams;
  const { from, to } = rangeFromQuery(params);
  await purgeExpiredAiUsageEvents();
  const settings = await readAiUsageSettings();
  const today = jstDateKey();
  const monthFrom = `${today.slice(0, 8)}01`;
  const [todayTotals, monthTotals] = await Promise.all([
    loadAiUsagePeriodTotals(today, today),
    loadAiUsagePeriodTotals(monthFrom, today),
  ]);
  const watch = { today: todayTotals, month: monthTotals };
  const uid = params.get('uid');
  if (uid) {
    const detail = await loadAiUsageUserDetail(uid, from, to);
    return NextResponse.json({ from, to, settings, detail, watch });
  }
  const overview = await loadAiUsageOverview(from, to);
  return NextResponse.json({ from, to, settings, overview, watch });
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin.ok) return admin.response;

  let body: Partial<AiUsageSettings>;
  try {
    body = (await request.json()) as Partial<AiUsageSettings>;
  } catch {
    return NextResponse.json({ error: 'リクエスト形式が不正です。' }, { status: 400 });
  }

  const current = await readAiUsageSettings();
  const retention = AI_USAGE_RETENTION_OPTIONS.includes(body.retentionDays as AiUsageRetentionDays)
    ? (body.retentionDays as AiUsageRetentionDays)
    : current.retentionDays;
  const modelPrices: AiUsageSettings['modelPrices'] = {};
  const priceSource =
    body.modelPrices && typeof body.modelPrices === 'object' ? body.modelPrices : current.modelPrices;
  for (const [model, price] of Object.entries(priceSource)) {
    const name = model.trim();
    if (!name) continue;
    modelPrices[name] = {
      inputUsdPerMillion: Math.max(0, Number(price?.inputUsdPerMillion) || 0),
      outputUsdPerMillion: Math.max(0, Number(price?.outputUsdPerMillion) || 0),
    };
  }
  const next: AiUsageSettings = {
    retentionDays: retention,
    usdJpy: Number(body.usdJpy) > 0 ? Number(body.usdJpy) : current.usdJpy,
    dailyTokenWarn:
      body.dailyTokenWarn == null || Number(body.dailyTokenWarn) <= 0 ? null : Math.floor(Number(body.dailyTokenWarn)),
    monthlyBudgetYen:
      body.monthlyBudgetYen == null || Number(body.monthlyBudgetYen) <= 0
        ? null
        : Math.floor(Number(body.monthlyBudgetYen)),
    modelPrices,
  };
  await writeAiUsageSettings(next);
  return NextResponse.json({ settings: next });
}
