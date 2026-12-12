'use client';

import { useId, useMemo, useState } from 'react';
import { clipStep05 } from '@/hooks/useStep05DesiredStateStore';
import type { Step04Theme } from '@/lib/startProgram/step04Constants';
import { emptyDeepDiveEntry } from '@/lib/startProgram/step04DeepDiveConstants';
import type { Step05Context } from '@/lib/startProgram/step05Context';
import type { Step05Theme } from '@/lib/startProgram/step05Constants';
import {
  STEP06_AI_REFRESH_MAX,
  brakeRefChanged,
  buildDummyStep06AiWords,
  draftOf,
  emptyStep06State,
  loosenDraftReady,
  ownBrakeWords,
  poseForReason,
  withReasonDraft,
  workingSummary,
  type Step06AiWordOption,
  type Step06AiWordsData,
} from '@/lib/startProgram/step06Constants';

type Step06LoosenPhaseProps = {
  ctx: Step05Context;
  theme: Step05Theme;
  theme4: Step04Theme;
  onChange: (fn: (t: Step05Theme) => Step05Theme) => void;
  onBack: () => void;
};

function todayKeyJst(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function AiWordsModal({
  working,
  framing,
  data,
  canRefresh,
  onPickFraming,
  onApply,
  onRefresh,
  onClose,
}: {
  working: string;
  framing: string;
  data: Step06AiWordsData;
  canRefresh: boolean;
  onPickFraming: (text: string) => void;
  onApply: (option: Step06AiWordOption, framing: string) => void;
  onRefresh: () => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const [selected, setSelected] = useState(0);
  const [localFraming, setLocalFraming] = useState(data.framing || framing);

  return (
    <div
      className="mandala-modal-overlay"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mandala-modal step06-ai-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="mandala-modal-header">
          <h3 id={titleId} className="mandala-modal-title">
            新しい「こころの言葉」の再設定
          </h3>
          <button type="button" className="mandala-modal-close" onClick={onClose} aria-label="閉じる">
            <span className="material-symbols-outlined" aria-hidden>
              close
            </span>
          </button>
        </header>
        <div className="mandala-modal-input-wrap step06-ai-modal-body">
          <label className="step06-field">
            <span className="step06-field-label">こころの働き</span>
            <textarea className="step04-reason-input" rows={2} value={working} readOnly />
          </label>
          <label className="step06-field">
            <span className="step06-field-label">新しい捉え方</span>
            <textarea
              className="step04-reason-input"
              rows={2}
              value={localFraming}
              maxLength={80}
              onChange={(e) => {
                const v = clipStep05(e.target.value, 'step06Field');
                setLocalFraming(v);
                onPickFraming(v);
              }}
            />
          </label>
          <p className="seven-steps-worksheet-body">
            捉え方を表現する言葉を選んでください（単一選択）。選んだあとも編集できます。
          </p>
          <ul className="step06-ai-options">
            {data.options.map((opt, index) => (
              <li key={opt.category}>
                <label className={`step05-link-option${selected === index ? ' is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="step06-ai-word"
                    checked={selected === index}
                    onChange={() => setSelected(index)}
                  />
                  <span>
                    <strong>{opt.label}</strong>
                    <br />
                    {opt.text}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
        <footer className="mandala-modal-footer step06-ai-modal-footer">
          <button type="button" className="mandala-modal-btn" onClick={onClose}>
            キャンセル
          </button>
          <button type="button" className="mandala-modal-btn" disabled={!canRefresh} onClick={onRefresh}>
            再生成
          </button>
          <button
            type="button"
            className="mandala-modal-btn mandala-modal-btn--primary"
            onClick={() => onApply(data.options[selected], localFraming)}
          >
            反映
          </button>
        </footer>
      </div>
    </div>
  );
}

export default function Step06LoosenPhase({
  ctx,
  theme,
  theme4,
  onChange,
  onBack,
}: Step06LoosenPhaseProps) {
  const reasonId = theme.step06?.selectedReasonId ?? null;
  const reason = ctx.reasons.find((r) => r.id === reasonId) ?? null;
  const dd = reason ? theme4.deepDive[reason.id] ?? emptyDeepDiveEntry(reason.id) : undefined;
  const pose = reason ? poseForReason(theme, reason.id) : null;
  const draft = reason ? draftOf(theme.step06, reason.id) : draftOf(undefined, '');
  const working = workingSummary(dd);
  const words = ownBrakeWords(dd);
  const refChanged = reason ? brakeRefChanged(draft, dd) : false;
  const [aiOpen, setAiOpen] = useState(false);
  const [aiData, setAiData] = useState<Step06AiWordsData | null>(null);

  const step06 = theme.step06 ?? emptyStep06State();
  const today = todayKeyJst();
  const refreshCount = step06.aiRefreshDateKey === today ? step06.aiRefreshCount : 0;
  const canRefresh = refreshCount < STEP06_AI_REFRESH_MAX;

  const patchField = (key: keyof typeof draft, value: string, clipKind: 'step06Field' | 'step06Heart') => {
    if (!reason) return;
    onChange((t) =>
      withReasonDraft(t, reason.id, {
        [key]: clipStep05(value, clipKind),
      })
    );
  };

  const saveSnapshots = (extra: Partial<typeof draft> = {}) => {
    if (!reason) return;
    onChange((t) =>
      withReasonDraft(t, reason.id, {
        ...extra,
        brakeWordsSnapshot: words,
        workingSnapshot: working,
      })
    );
  };

  const openAi = () => {
    if (!reason) return;
    const data = buildDummyStep06AiWords({
      working,
      framing: draft.newFraming,
      scene: draft.scene,
      variant: refreshCount,
    });
    setAiData(data);
    setAiOpen(true);
  };

  const refreshAi = () => {
    if (!canRefresh || !reason) return;
    const nextCount = refreshCount + 1;
    onChange((t) => {
      const s = t.step06 ?? emptyStep06State();
      return {
        ...t,
        step06: { ...s, aiRefreshCount: nextCount, aiRefreshDateKey: today },
      };
    });
    setAiData(
      buildDummyStep06AiWords({
        working,
        framing: draft.newFraming,
        scene: draft.scene,
        variant: nextCount,
      })
    );
  };

  const ready = reason ? loosenDraftReady(draft) : false;
  const reasonLabel = useMemo(() => {
    if (!reason) return '';
    const i = ctx.reasons.findIndex((r) => r.id === reason.id);
    return `課題${i + 1}`;
  }, [ctx.reasons, reason]);

  if (!reason || !pose) {
    return (
      <div className="step06-loosen">
        <p className="step05-summary-empty">先に「ブレーキを確認する」で課題を選んでください。</p>
        <button type="button" className="mandala-modal-btn" onClick={onBack}>
          戻る
        </button>
      </div>
    );
  }

  return (
    <div className="step06-loosen">
      <h2 className="seven-steps-worksheet-heading">
        「こころのブレーキ」を新しいあなたの言葉で塗り替えてみましょう
      </h2>
      <p className="seven-steps-worksheet-body">
        {reasonLabel}を対象に、場面を想定しながら新しい捉え方とこころの言葉を作ります。
      </p>

      {refChanged ? (
        <p className="step06-ref-note" role="status">
          Step4 の「こころの働き／言葉」が、この下書きを書いたあとから変わっています。必要なら場面や新しい言葉を見直してください。
        </p>
      ) : null}

      <section className="step06-card step06-ref-block" aria-label="再認識">
        <h3 className="step06-card-title">目指す姿</h3>
        <p className="step06-ref-text">{pose.have?.target || '（未設定）'}</p>
        <h3 className="step06-card-title">行動（なし方）</h3>
        <p className="step06-ref-text">{pose.doText || '（未設定）'}</p>
        <div className="step06-brake-visual">
          <h3 className="step06-card-title">こころのブレーキ</h3>
          <p className="step06-ref-label">こころの働き</p>
          <p className="step06-ref-text">{working || '（未設定）'}</p>
          <p className="step06-ref-label">いまの「こころの言葉」</p>
          <p className="step06-ref-text">{words || '（未設定）'}</p>
        </div>
      </section>

      <section className="step06-card" aria-label="再設定">
        <label className="step06-field">
          <span className="step06-field-label">場面を想定する</span>
          <span className="seven-steps-worksheet-hint">行動しようとしたとき、ブレーキが現れそうな場面</span>
          <textarea
            className="step04-reason-input"
            rows={2}
            value={draft.scene}
            maxLength={80}
            onChange={(e) => patchField('scene', e.target.value, 'step06Field')}
            onBlur={() => saveSnapshots()}
          />
        </label>
        <label className="step06-field">
          <span className="step06-field-label">可能性を想定してみる</span>
          <span className="seven-steps-worksheet-hint">どのくらいの可能性で起きそうか</span>
          <textarea
            className="step04-reason-input"
            rows={2}
            value={draft.possibility}
            maxLength={80}
            onChange={(e) => patchField('possibility', e.target.value, 'step06Field')}
            onBlur={() => saveSnapshots()}
          />
        </label>
        <label className="step06-field">
          <span className="step06-field-label">影響を想定してみる</span>
          <span className="seven-steps-worksheet-hint">起きたときの影響・立て直しやすさ</span>
          <textarea
            className="step04-reason-input"
            rows={2}
            value={draft.impact}
            maxLength={80}
            onChange={(e) => patchField('impact', e.target.value, 'step06Field')}
            onBlur={() => saveSnapshots()}
          />
        </label>
        <label className="step06-field">
          <span className="step06-field-label">行動することで得られるもの</span>
          <textarea
            className="step04-reason-input"
            rows={2}
            value={draft.benefit}
            maxLength={80}
            onChange={(e) => patchField('benefit', e.target.value, 'step06Field')}
            onBlur={() => saveSnapshots()}
          />
        </label>
        <label className="step06-field">
          <span className="step06-field-label">新しい捉え方</span>
          <textarea
            className="step04-reason-input"
            rows={2}
            value={draft.newFraming}
            maxLength={80}
            onChange={(e) => patchField('newFraming', e.target.value, 'step06Field')}
            onBlur={() => saveSnapshots()}
          />
        </label>
        <label className="step06-field">
          <span className="step06-field-label">新しい「こころの言葉」</span>
          <span className="seven-steps-worksheet-hint">
            いまの自分に役立つ言葉を作ります。Ai作成も利用できます。
          </span>
          <textarea
            className="step04-reason-input"
            rows={3}
            value={draft.newHeartWords}
            maxLength={120}
            onChange={(e) => patchField('newHeartWords', e.target.value, 'step06Heart')}
            onBlur={() => saveSnapshots()}
          />
        </label>
        <div className="step06-card-actions">
          <button type="button" className="mandala-modal-btn mandala-modal-btn--primary" onClick={openAi}>
            Ai作成
          </button>
        </div>
      </section>

      <div className="step03-phase-actions">
        <button type="button" className="mandala-modal-btn" onClick={onBack}>
          戻る
        </button>
        {ready ? (
          <p className="step03-phase-actions-hint">この課題の流れは保存できています。ほかの課題も任意で作成できます。</p>
        ) : (
          <p className="step03-phase-actions-hint">場面・新しい捉え方・新しいこころの言葉を書いてください</p>
        )}
      </div>

      {aiOpen && aiData ? (
        <AiWordsModal
          working={working}
          framing={draft.newFraming}
          data={aiData}
          canRefresh={canRefresh}
          onPickFraming={(text) => patchField('newFraming', text, 'step06Field')}
          onRefresh={refreshAi}
          onClose={() => setAiOpen(false)}
          onApply={(option, framing) => {
            saveSnapshots({
              newFraming: clipStep05(framing, 'step06Field'),
              newHeartWords: clipStep05(option.text, 'step06Heart'),
            });
            setAiOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
