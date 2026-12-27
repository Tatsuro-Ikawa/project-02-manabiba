'use client';

import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { AutosizeTextarea } from '@/components/trial/AutosizeTextarea';
import type { Trial4wDailyPlain } from '@/lib/firestore';
import { buildJsonAuthHeaders } from '@/lib/clientAuthHeaders';
import { messageFromApiErrorPayload } from '@/lib/apiErrorMessage';
import { FREE_WRITE_AI_DAILY_LIMIT } from '@/lib/eveningAiImprovementInput';
import {
  countFreeWriteChars,
  FREE_WRITE_FIELDS,
  FREE_WRITE_MAX_CHARS,
  FREE_WRITE_MIN_CHARS,
  type FreeWriteDraft,
  type FreeWriteFieldKey,
} from '@/lib/eveningFreeWriteAi';
import { useJournalEveningApplySetting } from '@/hooks/useJournalEveningApplySetting';
import { mergeJournalApplyText, type JournalApplyMode } from '@/lib/journalEveningApply';
import {
  journalShowEveningEmotionThought,
  journalShowEveningInsightFollowUp,
  journalShowEveningReflectionThought,
  journalShowEveningSpecificActions,
  type JournalDetailLevel,
} from '@/lib/journalDetailLevel';

type EveningFreeWritePanelProps = {
  data: Trial4wDailyPlain;
  setData: React.Dispatch<React.SetStateAction<Trial4wDailyPlain | null>>;
  savePatch: (patch: Partial<Trial4wDailyPlain>) => Promise<void>;
  user: User | null;
  canEdit: boolean;
  inputDisabled: boolean;
  level: JournalDetailLevel;
  actionReferenceText: string;
  freeWriteRunCount: number;
};

/** 現在の表示レベルで反映先の欄が見えない場合の注記 */
function hiddenFieldNote(key: FreeWriteFieldKey, level: JournalDetailLevel): string | null {
  if (key === 'emotion' && !journalShowEveningEmotionThought(level)) return '表示レベル「普通」以上で表示される欄です';
  if (key === 'thought' && !journalShowEveningReflectionThought(level)) return '表示レベル「普通」以上で表示される欄です';
  if (key === 'awareness' && !journalShowEveningInsightFollowUp(level)) return '表示レベル「普通」以上で表示される欄です';
  if (key === 'action' && !journalShowEveningSpecificActions(level)) return '表示レベル「詳細」で表示される欄です';
  return null;
}

function buildApplyPatch(
  data: Trial4wDailyPlain,
  drafts: FreeWriteDraft,
  mode: JournalApplyMode,
  checked?: Record<FreeWriteFieldKey, boolean>
): Partial<Trial4wDailyPlain> {
  const patch: Partial<Trial4wDailyPlain> = {};
  for (const f of FREE_WRITE_FIELDS) {
    if (checked && !checked[f.key]) continue;
    // 確認あり＋記入済みなら上書きしない：チェックした欄は本人が上書きを選んだものとして書く
    const fieldMode = checked && mode === 'skip_if_filled' ? 'overwrite' : mode;
    const merged = mergeJournalApplyText(data[f.target], drafts[f.key], fieldMode);
    if (merged != null) (patch as Record<string, string>)[f.target] = merged;
  }
  return patch;
}

function defaultChecked(
  data: Trial4wDailyPlain,
  drafts: FreeWriteDraft,
  mode: JournalApplyMode
): Record<FreeWriteFieldKey, boolean> {
  const next = {} as Record<FreeWriteFieldKey, boolean>;
  for (const f of FREE_WRITE_FIELDS) {
    const draft = drafts[f.key]?.trim();
    const existing = (data[f.target] ?? '').trim();
    if (!draft) {
      next[f.key] = false;
      continue;
    }
    next[f.key] = mode === 'skip_if_filled' ? !existing : true;
  }
  return next;
}

function applyFlag(existing: string, mode: JournalApplyMode): string | null {
  if (!existing) return null;
  if (mode === 'append') return '入力あり（追加）';
  if (mode === 'overwrite') return '入力あり（上書き）';
  return '入力あり（そのまま）';
}

/** 晩：今日のこと（自由に書く）→ Ai 整理 → 記入欄へ反映 */
export default function EveningFreeWritePanel({
  data,
  setData,
  savePatch,
  user,
  canEdit,
  inputDisabled,
  level,
  actionReferenceText,
  freeWriteRunCount,
}: EveningFreeWritePanelProps) {
  const { confirmMode, organizeMode } = useJournalEveningApplySetting();
  const [drafts, setDrafts] = useState<FreeWriteDraft | null>(null);
  const [checked, setChecked] = useState<Record<FreeWriteFieldKey, boolean>>({} as Record<FreeWriteFieldKey, boolean>);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDrafts(null);
    setError(null);
    setNotice(null);
  }, [data.dateKey]);

  const freeText = data.eveningFreeWriteText ?? '';
  const chars = countFreeWriteChars(freeText.trim());
  const limitReached = freeWriteRunCount >= FREE_WRITE_AI_DAILY_LIMIT;
  const canRun = canEdit && !loading && !limitReached && chars >= FREE_WRITE_MIN_CHARS && chars <= FREE_WRITE_MAX_CHARS;

  const draftRows = useMemo(
    () => (drafts ? FREE_WRITE_FIELDS.filter((f) => drafts[f.key].trim().length > 0) : []),
    [drafts]
  );
  const emptyLabels = useMemo(
    () => (drafts ? FREE_WRITE_FIELDS.filter((f) => !drafts[f.key].trim()).map((f) => f.label) : []),
    [drafts]
  );

  const applyPatchNow = async (patch: Partial<Trial4wDailyPlain>, message: string) => {
    if (Object.keys(patch).length === 0) {
      setNotice('反映する内容がありませんでした。空いている欄がないか、整理できた項目がありません。');
      setDrafts(null);
      return;
    }
    setApplying(true);
    try {
      setData((prev) => (prev ? { ...prev, ...patch } : prev));
      await savePatch(patch);
      setNotice(message);
      setDrafts(null);
    } finally {
      setApplying(false);
    }
  };

  const runAi = async () => {
    if (!canRun) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    setDrafts(null);
    try {
      await savePatch({ eveningFreeWriteText: freeText });
      const authHeaders = await buildJsonAuthHeaders(user);
      const res = await fetch('/api/ai/evening-free-write', {
        method: 'POST',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          freeText,
          ...(actionReferenceText ? { actionReferenceText } : {}),
        }),
      });
      const raw = await res.text();
      let json: { fields?: FreeWriteDraft; error?: string | { message?: string } } = {};
      if (raw.trim()) {
        try {
          json = JSON.parse(raw) as typeof json;
        } catch {
          throw new Error('Aiの整理に失敗しました（サーバー応答の解析に失敗）。');
        }
      }
      if (!res.ok) throw new Error(messageFromApiErrorPayload(json) || 'Aiの整理に失敗しました。');
      if (!json.fields) throw new Error('Aiの整理結果の形式が不正です。');

      const next = json.fields;
      await savePatch({ eveningFreeWriteAiRunCount: freeWriteRunCount + 1 });
      if (confirmMode === 'direct') {
        const patch = buildApplyPatch(data, next, organizeMode);
        await applyPatchNow(patch, 'Aiが整理した内容を記入欄に反映しました。各欄で編集できます。');
        return;
      }
      setDrafts(next);
      setChecked(defaultChecked(data, next, organizeMode));
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'Aiの整理に失敗しました。時間をおいて再実行してください。');
    } finally {
      setLoading(false);
    }
  };

  const applyDrafts = async () => {
    if (!drafts || !canEdit) return;
    const patch = buildApplyPatch(data, drafts, organizeMode, checked);
    if (Object.keys(patch).length === 0) {
      setNotice('反映する項目にチェックを入れてください。');
      return;
    }
    await applyPatchNow(patch, 'チェックした項目を記入欄に反映しました。各欄で編集できます。');
  };

  const confirmHint =
    organizeMode === 'append'
      ? 'チェックした項目を記入欄へ書きます。すでに入力がある欄は、（Ai追加）を付けてあとに足します。'
      : organizeMode === 'overwrite'
        ? 'チェックした項目を記入欄へ書きます。すでに入力がある欄は上書きします。'
        : '反映したい項目にチェックを入れてください。すでに入力がある欄は、既定ではチェックが外れています（チェックすると上書きします）。';

  return (
    <div className="evening-free-write">
      <div className="form-row">
        <span className="trial-l3-label">今日の振り返り（自由に書く）</span>
        <p className="text-xs text-gray-600 evening-free-write-hint">
          今日の出来事、感じたこと、考えたこと、学んだことを、明日への改善など思いつくままに書いてください。順番や形式は自由です。
          「Aiで整理する」を押すと、下の記入欄へ内容を整理します。コメントは「Aiコーチへ送信」で受け取れます。
        </p>
        <AutosizeTextarea
          className="w-full text-sm border border-gray-300 rounded p-2"
          minHeightPx={160}
          value={freeText}
          disabled={inputDisabled}
          onChange={(e) =>
            setData((prev) => (prev ? { ...prev, eveningFreeWriteText: e.target.value } : prev))
          }
          onBlur={() => void savePatch({ eveningFreeWriteText: data.eveningFreeWriteText })}
          placeholder="例：今日は会議で自分の意見を言えた。最初は緊張したけれど…"
        />
        <p
          className={`text-xs evening-free-write-count${chars >= FREE_WRITE_MIN_CHARS ? ' is-ready' : ''}`}
          aria-live="polite"
        >
          {chars}
          {' 文字'}
          {chars < FREE_WRITE_MIN_CHARS
            ? `（あと ${FREE_WRITE_MIN_CHARS - chars} 文字で Ai 整理できます）`
            : chars > FREE_WRITE_MAX_CHARS
              ? `（${FREE_WRITE_MAX_CHARS} 文字以内にしてください）`
              : '（Ai 整理できます）'}
        </p>
      </div>

      {canEdit ? (
        <div className="form-row">
          <button
            type="button"
            className={`trial-action-btn ${canRun && !inputDisabled ? 'ai-action-btn-ready' : ''}`}
            disabled={!canRun || inputDisabled || applying}
            onClick={() => void runAi()}
          >
            {loading ? 'Aiで整理しています…' : 'Aiで整理する'}
          </button>
          {limitReached ? (
            <p className="text-xs text-amber-700">
              本日の Ai 整理の上限（{FREE_WRITE_AI_DAILY_LIMIT}回）に達したため、明日再度ご利用ください。
            </p>
          ) : null}
          {error ? (
            <p className="text-xs text-red-600" role="alert">
              {error}
            </p>
          ) : null}
          {notice ? <p className="text-xs text-gray-700">{notice}</p> : null}
        </div>
      ) : null}

      {drafts ? (
        <section className="evening-free-write-drafts" aria-label="Aiが整理した下書き">
          <p className="evening-free-write-drafts-title">Aiが整理した下書き</p>
          <p className="text-xs text-gray-600">
            {confirmHint}
            「（考察）」は、書かれた内容から Ai が考えた部分です。
          </p>
          {draftRows.length === 0 ? (
            <p className="text-sm text-gray-700">記入欄に整理できる内容は見つかりませんでした。</p>
          ) : (
            <ul className="evening-free-write-draft-list">
              {draftRows.map((f) => {
                const existing = (data[f.target] ?? '').trim();
                const note = hiddenFieldNote(f.key, level);
                const flag = applyFlag(existing, organizeMode);
                return (
                  <li key={f.key} className="evening-free-write-draft">
                    <label className="evening-free-write-draft-head">
                      <input
                        type="checkbox"
                        checked={!!checked[f.key]}
                        onChange={(e) => setChecked((prev) => ({ ...prev, [f.key]: e.target.checked }))}
                      />
                      <span className="evening-free-write-draft-group">{f.group}</span>
                      <span className="evening-free-write-draft-label">{f.label}</span>
                      {flag ? <span className="evening-free-write-draft-flag">{flag}</span> : null}
                    </label>
                    <p className="evening-free-write-draft-body">{drafts[f.key]}</p>
                    {note ? <p className="text-xs text-gray-500">{note}</p> : null}
                  </li>
                );
              })}
            </ul>
          )}
          {emptyLabels.length > 0 ? (
            <p className="text-xs text-gray-600">
              整理できなかった項目：{emptyLabels.join('・')}（無理に埋めず、空のままにしています）
            </p>
          ) : null}
          <div className="evening-free-write-draft-actions">
            <button
              type="button"
              className="trial-action-btn"
              disabled={applying || inputDisabled || draftRows.length === 0}
              onClick={() => void applyDrafts()}
            >
              {applying ? '反映中…' : 'チェックした項目を記入欄に反映'}
            </button>
            <button type="button" className="trial-action-btn" disabled={applying} onClick={() => setDrafts(null)}>
              閉じる
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
