'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { buildJsonAuthHeaders } from '@/lib/clientAuthHeaders';
import {
  AI_USAGE_FEATURE_LABELS,
  AI_USAGE_FEATURES,
  AI_USAGE_RETENTION_OPTIONS,
  AI_USAGE_SETTINGS_DEFAULT,
  AI_USAGE_STATUS_LABELS,
  type AiUsageFeature,
  type AiUsageRetentionDays,
  type AiUsageSettings,
  type AiUsageStatus,
  type AiUsageTotals,
} from '@/lib/aiUsage/types';

type RangePreset = 'today' | '7d' | '30d' | 'month' | 'prevMonth' | 'custom';

type DailyRow = {
  dateKey: string;
  calls: number;
  totalTokens: number;
  estimatedYen: number;
  failedCalls: number;
};

type RankingRow = AiUsageTotals & {
  uid: string;
  displayName: string;
  email: string;
  plan: string;
  lastDateKey: string;
  peakDayTokens: number;
};

type Overview = {
  totals: AiUsageTotals;
  daily: DailyRow[];
  byFeature: Record<string, { calls: number; totalTokens: number; estimatedYen: number }>;
  ranking: RankingRow[];
  userCount: number;
};

type EventRow = {
  id: string;
  createdAt: string | null;
  feature: string;
  model: string;
  status: string;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  estimatedYen: number;
  durationMs: number;
};

type UserDetail = {
  uid: string;
  displayName: string;
  email: string;
  totals: AiUsageTotals;
  daily: Array<{ dateKey: string; calls: number; totalTokens: number; estimatedYen: number }>;
  events: EventRow[];
};

type PriceRow = { model: string; inputUsdPerMillion: string; outputUsdPerMillion: string };

const DEFAULT_MODEL = 'gemini-3.8-flash';

function formatInt(n: number): string {
  return Math.round(n).toLocaleString('ja-JP');
}

function formatYen(n: number): string {
  return `${n.toLocaleString('ja-JP', { maximumFractionDigits: 2 })} 円`;
}

function retentionLabel(days: AiUsageRetentionDays): string {
  return days === 0 ? '削除しない' : `${days}日`;
}

function featureLabel(feature: string): string {
  return AI_USAGE_FEATURE_LABELS[feature as AiUsageFeature] ?? feature;
}

function statusLabel(status: string): string {
  return AI_USAGE_STATUS_LABELS[status as AiUsageStatus] ?? status;
}

function pricesToRows(prices: AiUsageSettings['modelPrices']): PriceRow[] {
  const entries = Object.entries(prices);
  if (entries.length === 0) {
    return [{ model: DEFAULT_MODEL, inputUsdPerMillion: '', outputUsdPerMillion: '' }];
  }
  return entries.map(([model, price]) => ({
    model,
    inputUsdPerMillion: String(price.inputUsdPerMillion || ''),
    outputUsdPerMillion: String(price.outputUsdPerMillion || ''),
  }));
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export default function AiUsageAdmin() {
  const { user } = useAuth();
  const [range, setRange] = useState<RangePreset>('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [settings, setSettings] = useState<AiUsageSettings>(AI_USAGE_SETTINGS_DEFAULT);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [watch, setWatch] = useState<{ today: AiUsageTotals; month: AiUsageTotals } | null>(null);
  const [rangeLabel, setRangeLabel] = useState('');
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  const [retentionDays, setRetentionDays] = useState<AiUsageRetentionDays>(90);
  const [usdJpy, setUsdJpy] = useState('150');
  const [dailyTokenWarn, setDailyTokenWarn] = useState('');
  const [monthlyBudgetYen, setMonthlyBudgetYen] = useState('');
  const [priceRows, setPriceRows] = useState<PriceRow[]>(pricesToRows({}));

  const applySettingsToForm = useCallback((next: AiUsageSettings) => {
    setRetentionDays(next.retentionDays);
    setUsdJpy(String(next.usdJpy));
    setDailyTokenWarn(next.dailyTokenWarn == null ? '' : String(next.dailyTokenWarn));
    setMonthlyBudgetYen(next.monthlyBudgetYen == null ? '' : String(next.monthlyBudgetYen));
    setPriceRows(pricesToRows(next.modelPrices));
  }, []);

  const load = useCallback(
    async (uid?: string | null) => {
      if (!user) return;
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ range });
        if (range === 'custom') {
          if (from) params.set('from', from);
          if (to) params.set('to', to);
        }
        if (uid) params.set('uid', uid);
        const headers = await buildJsonAuthHeaders(user);
        const res = await fetch(`/api/admin/ai-usage?${params.toString()}`, { headers, cache: 'no-store' });
        const json = (await res.json()) as {
          error?: string;
          from?: string;
          to?: string;
          settings?: AiUsageSettings;
          overview?: Overview;
          watch?: { today: AiUsageTotals; month: AiUsageTotals };
          detail?: UserDetail;
        };
        if (!res.ok) {
          setError(json.error || '利用状況を取得できませんでした。');
          return;
        }
        if (json.settings) {
          setSettings(json.settings);
          applySettingsToForm(json.settings);
        }
        if (json.from && json.to) setRangeLabel(`${json.from} 〜 ${json.to}`);
        if (json.overview) setOverview(json.overview);
        if (json.watch) setWatch(json.watch);
        if (json.detail) setDetail(json.detail);
        else if (!uid) setDetail(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : '利用状況を取得できませんでした。');
      } finally {
        setLoading(false);
      }
    },
    [user, range, from, to, applySettingsToForm]
  );

  useEffect(() => {
    void load(selectedUid);
  }, [load, selectedUid]);

  const pricesUnset = useMemo(
    () => Object.values(settings.modelPrices).every((p) => !p.inputUsdPerMillion && !p.outputUsdPerMillion),
    [settings.modelPrices]
  );

  const filteredRanking = useMemo(() => {
    const rows = overview?.ranking ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.displayName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.uid.toLowerCase().includes(q)
    );
  }, [overview, query]);

  const maxDailyTokens = Math.max(1, ...(overview?.daily.map((d) => d.totalTokens) ?? [1]));

  const saveSettings = async () => {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const modelPrices: AiUsageSettings['modelPrices'] = {};
      for (const row of priceRows) {
        const model = row.model.trim();
        if (!model) continue;
        modelPrices[model] = {
          inputUsdPerMillion: Math.max(0, Number(row.inputUsdPerMillion) || 0),
          outputUsdPerMillion: Math.max(0, Number(row.outputUsdPerMillion) || 0),
        };
      }
      const headers = {
        ...(await buildJsonAuthHeaders(user)),
        'Content-Type': 'application/json',
      };
      const res = await fetch('/api/admin/ai-usage', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          retentionDays,
          usdJpy: Number(usdJpy) || settings.usdJpy,
          dailyTokenWarn: dailyTokenWarn.trim() === '' ? null : Number(dailyTokenWarn),
          monthlyBudgetYen: monthlyBudgetYen.trim() === '' ? null : Number(monthlyBudgetYen),
          modelPrices,
        }),
      });
      const json = (await res.json()) as { error?: string; settings?: AiUsageSettings };
      if (!res.ok) {
        setError(json.error || '設定を保存できませんでした。');
        return;
      }
      if (json.settings) {
        setSettings(json.settings);
        applySettingsToForm(json.settings);
      }
      setMessage('設定を保存しました。単価の変更は、これ以降の記録から概算に使います。');
      await load(selectedUid);
    } catch (e) {
      setError(e instanceof Error ? e.message : '設定を保存できませんでした。');
    } finally {
      setSaving(false);
    }
  };

  const downloadCsv = () => {
    const rows = overview?.ranking ?? [];
    const header = ['表示名', 'メール', 'UID', 'プラン', '呼び出し', '成功', '失敗', '合計トークン', '概算円', '期間内の1日最大トークン'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          csvEscape(r.displayName),
          csvEscape(r.email),
          csvEscape(r.uid),
          csvEscape(r.plan),
          String(r.calls),
          String(r.successCalls),
          String(r.failedCalls),
          String(r.totalTokens),
          String(r.estimatedYen),
          String(r.peakDayTokens),
        ].join(',')
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-usage_${rangeLabel.replace(/\s/g, '') || 'range'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const monthOverBudget =
    settings.monthlyBudgetYen != null && (watch?.month.estimatedYen ?? 0) > settings.monthlyBudgetYen;

  return (
    <div className="morning-evening-container">
      <div className="trial-tab-heading-row">
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>AI 利用状況</h1>
      </div>
      <p className="text-sm text-gray-600 mb-4">
        Vertex AI の呼び出しごとにトークンと概算円を記録します。気づきノートやコメントの本文は保存しません。記録はこの機能の実装以降です。コーチ画面には出しません。
      </p>

      {message ? (
        <p className="text-sm text-gray-800 mb-3" role="status">
          {message}
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-700 mb-3">{error}</p> : null}

      {monthOverBudget ? (
        <p className="text-sm mb-3 p-2 bg-red-50 border border-red-200 rounded">
          今月の概算 {formatYen(watch?.month.estimatedYen ?? 0)} が、月の予算 {formatYen(settings.monthlyBudgetYen ?? 0)} を超えています。
        </p>
      ) : null}
      {pricesUnset ? (
        <p className="text-sm mb-3 p-2 bg-amber-50 border border-amber-200 rounded">
          モデル単価が未設定のため、概算円は 0 のままです。下の設定で入力 100 万トークンあたりの USD を入れてください。
        </p>
      ) : null}

      <div className="action-sub-section">
        <h3>いまの目安</h3>
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))' }}>
          <Metric label="今日のトークン" value={formatInt(watch?.today.totalTokens ?? 0)} />
          <Metric label="今日の概算" value={formatYen(watch?.today.estimatedYen ?? 0)} />
          <Metric label="今月のトークン" value={formatInt(watch?.month.totalTokens ?? 0)} />
          <Metric label="今月の概算" value={formatYen(watch?.month.estimatedYen ?? 0)} />
          <Metric
            label="月の予算"
            value={settings.monthlyBudgetYen == null ? '未設定' : formatYen(settings.monthlyBudgetYen)}
          />
        </div>
      </div>

      <div className="action-sub-section">
        <h3>集計期間</h3>
        <div className="flex flex-wrap gap-2 mb-3">
          {(
            [
              ['today', '今日'],
              ['7d', '7日'],
              ['30d', '30日'],
              ['month', '今月'],
              ['prevMonth', '先月'],
              ['custom', '期間指定'],
            ] as Array<[RangePreset, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className="border rounded px-2 py-1 text-sm"
              style={{ background: range === id ? 'var(--color-primary)' : '#fff', color: range === id ? '#fff' : 'inherit' }}
              onClick={() => {
                setSelectedUid(null);
                setRange(id);
                if (id === 'custom' && (!from || !to)) {
                  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tokyo' });
                  setFrom((prev) => prev || today);
                  setTo((prev) => prev || today);
                }
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {range === 'custom' ? (
          <div className="flex flex-wrap gap-2 mb-3 items-center">
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded px-2 py-1 text-sm" />
            <span>〜</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="border rounded px-2 py-1 text-sm" />
          </div>
        ) : null}
        <p className="text-xs text-gray-500 mb-3">{rangeLabel || '読み込み中…'}</p>
        {loading ? <p className="text-sm text-gray-600">読み込み中…</p> : null}

        {overview && !selectedUid ? (
          <>
            <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))' }}>
              <Metric label="呼び出し" value={formatInt(overview.totals.calls)} />
              <Metric label="失敗" value={formatInt(overview.totals.failedCalls)} />
              <Metric label="合計トークン" value={formatInt(overview.totals.totalTokens)} />
              <Metric label="概算" value={formatYen(overview.totals.estimatedYen)} />
              <Metric label="利用者" value={formatInt(overview.userCount)} />
            </div>

            <h3>日ごとのトークン</h3>
            <div className="mb-4" style={{ display: 'flex', alignItems: 'flex-end', gap: 4, minHeight: 120, overflowX: 'auto' }}>
              {overview.daily.map((d) => (
                <div key={d.dateKey} title={`${d.dateKey} ${formatInt(d.totalTokens)} トークン / ${formatYen(d.estimatedYen)}`} style={{ width: 18, flex: '0 0 auto' }}>
                  <div
                    style={{
                      height: `${Math.max(2, (d.totalTokens / maxDailyTokens) * 100)}px`,
                      background: d.failedCalls > 0 ? '#b45309' : 'var(--color-primary)',
                    }}
                  />
                  <div className="text-[10px] text-gray-500" style={{ writingMode: 'vertical-rl', height: 52 }}>
                    {d.dateKey.slice(5)}
                  </div>
                </div>
              ))}
            </div>

            <h3>機能別</h3>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-1">機能</th>
                  <th>呼び出し</th>
                  <th>トークン</th>
                  <th>概算</th>
                </tr>
              </thead>
              <tbody>
                {AI_USAGE_FEATURES.map((feature) => {
                  const row = overview.byFeature[feature];
                  return (
                    <tr key={feature} className="border-b">
                      <td className="py-1">{featureLabel(feature)}</td>
                      <td>{formatInt(row?.calls ?? 0)}</td>
                      <td>{formatInt(row?.totalTokens ?? 0)}</td>
                      <td>{formatYen(row?.estimatedYen ?? 0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="flex flex-wrap gap-2 items-center mb-2">
              <h3 style={{ margin: 0 }}>利用者</h3>
              <input
                type="text"
                className="border rounded px-2 py-1 text-sm"
                placeholder="表示名・メール・UID"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="button" className="border rounded px-2 py-1 text-sm" onClick={downloadCsv}>
                CSV
              </button>
            </div>
            {settings.dailyTokenWarn != null ? (
              <p className="text-xs text-gray-500 mb-2">
                1日の合計トークンが {formatInt(settings.dailyTokenWarn)} を超えた人は強調します。
              </p>
            ) : null}
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-1">表示名</th>
                  <th>メール</th>
                  <th>呼び出し</th>
                  <th>トークン</th>
                  <th>概算</th>
                </tr>
              </thead>
              <tbody>
                {filteredRanking.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-2 text-gray-500">
                      この期間の記録はありません。
                    </td>
                  </tr>
                ) : (
                  filteredRanking.map((r) => {
                    const warn = settings.dailyTokenWarn != null && r.peakDayTokens > settings.dailyTokenWarn;
                    return (
                      <tr key={r.uid} className="border-b" style={{ background: warn ? '#fff7ed' : undefined }}>
                        <td className="py-1">
                          <button type="button" className="underline" onClick={() => setSelectedUid(r.uid)}>
                            {r.displayName}
                          </button>
                        </td>
                        <td>{r.email || '—'}</td>
                        <td>{formatInt(r.calls)}</td>
                        <td>{formatInt(r.totalTokens)}</td>
                        <td>{formatYen(r.estimatedYen)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </>
        ) : null}

        {selectedUid && detail ? (
          <div>
            <button type="button" className="border rounded px-2 py-1 text-sm mb-3" onClick={() => setSelectedUid(null)}>
              一覧に戻る
            </button>
            <h3>
              {detail.displayName}
              <span className="text-sm font-normal text-gray-600"> {detail.email}</span>
            </h3>
            <div className="grid gap-3 mb-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))' }}>
              <Metric label="呼び出し" value={formatInt(detail.totals.calls)} />
              <Metric label="トークン" value={formatInt(detail.totals.totalTokens)} />
              <Metric label="概算" value={formatYen(detail.totals.estimatedYen)} />
            </div>
            <h3>この人の日次</h3>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-1">日付</th>
                  <th>呼び出し</th>
                  <th>トークン</th>
                  <th>概算</th>
                </tr>
              </thead>
              <tbody>
                {detail.daily
                  .filter((d) => d.calls > 0)
                  .map((d) => {
                    const warn = settings.dailyTokenWarn != null && d.totalTokens > settings.dailyTokenWarn;
                    return (
                      <tr key={d.dateKey} className="border-b" style={{ background: warn ? '#fff7ed' : undefined }}>
                        <td className="py-1">{d.dateKey}</td>
                        <td>{formatInt(d.calls)}</td>
                        <td>{formatInt(d.totalTokens)}</td>
                        <td>{formatYen(d.estimatedYen)}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            <h3>残っている個々の呼び出し</h3>
            <p className="text-xs text-gray-500 mb-2">保存期間を過ぎた記録は消えます。日次の合計は残ります。</p>
            <table className="w-full text-sm mb-4">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-1">日時</th>
                  <th>機能</th>
                  <th>結果</th>
                  <th>トークン</th>
                  <th>概算</th>
                </tr>
              </thead>
              <tbody>
                {detail.events.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-2 text-gray-500">
                      残っている個々の記録はありません。
                    </td>
                  </tr>
                ) : (
                  detail.events.map((e) => (
                    <tr key={e.id} className="border-b">
                      <td className="py-1">
                        {e.createdAt ? new Date(e.createdAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' }) : '—'}
                      </td>
                      <td>{featureLabel(e.feature)}</td>
                      <td>{statusLabel(e.status)}</td>
                      <td>{formatInt(e.totalTokens)}</td>
                      <td>{formatYen(e.estimatedYen)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      <div className="action-sub-section">
        <h3>設定</h3>
        <div className="mb-3">
          <p className="text-sm font-medium mb-1">個々の記録の保存期間</p>
          <div className="flex flex-wrap gap-3">
            {AI_USAGE_RETENTION_OPTIONS.map((days) => (
              <label key={days} className="text-sm">
                <input
                  type="radio"
                  name="ai-usage-retention"
                  checked={retentionDays === days}
                  onChange={() => setRetentionDays(days)}
                />{' '}
                {retentionLabel(days)}
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-1">初期値は 90 日です。期限を過ぎた個々の記録だけを消し、日次と利用者ごとの集計は残します。</p>
        </div>
        <div className="mb-3">
          <label className="block text-sm font-medium mb-1" htmlFor="ai-usage-usdjpy">
            ドル円
          </label>
          <input
            id="ai-usage-usdjpy"
            type="number"
            min={1}
            step="0.1"
            className="border rounded px-2 py-1 text-sm"
            value={usdJpy}
            onChange={(e) => setUsdJpy(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="block text-sm font-medium mb-1" htmlFor="ai-usage-daily-warn">
            1日のトークン注意（空欄は未設定）
          </label>
          <input
            id="ai-usage-daily-warn"
            type="number"
            min={1}
            className="border rounded px-2 py-1 text-sm"
            value={dailyTokenWarn}
            onChange={(e) => setDailyTokenWarn(e.target.value)}
          />
        </div>
        <div className="mb-3">
          <label className="block text-sm font-medium mb-1" htmlFor="ai-usage-budget">
            月の予算（円・空欄は未設定）
          </label>
          <input
            id="ai-usage-budget"
            type="number"
            min={1}
            className="border rounded px-2 py-1 text-sm"
            value={monthlyBudgetYen}
            onChange={(e) => setMonthlyBudgetYen(e.target.value)}
          />
        </div>
        <p className="text-sm font-medium mb-1">モデル単価（100 万トークンあたり USD）</p>
        <p className="text-xs text-gray-500 mb-2">出力単価には思考トークンも含めて掛けます。概算であり、Google の請求額そのものではありません。</p>
        {priceRows.map((row, i) => (
          <div key={i} className="flex flex-wrap gap-2 mb-2">
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="モデル名"
              value={row.model}
              onChange={(e) =>
                setPriceRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, model: e.target.value } : r)))
              }
            />
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="入力 USD"
              value={row.inputUsdPerMillion}
              onChange={(e) =>
                setPriceRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, inputUsdPerMillion: e.target.value } : r)))
              }
            />
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="出力 USD"
              value={row.outputUsdPerMillion}
              onChange={(e) =>
                setPriceRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, outputUsdPerMillion: e.target.value } : r)))
              }
            />
          </div>
        ))}
        <button
          type="button"
          className="border rounded px-2 py-1 text-sm mb-3"
          onClick={() => setPriceRows((rows) => [...rows, { model: '', inputUsdPerMillion: '', outputUsdPerMillion: '' }])}
        >
          モデルを追加
        </button>
        <div>
          <button type="button" className="border rounded px-3 py-1 text-sm" disabled={saving} onClick={() => void saveSettings()}>
            {saving ? '保存中…' : '設定を保存'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border rounded p-2">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-base font-semibold">{value}</div>
    </div>
  );
}
