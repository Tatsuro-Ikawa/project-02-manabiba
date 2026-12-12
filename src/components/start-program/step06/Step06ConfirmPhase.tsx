'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Step04Theme } from '@/lib/startProgram/step04Constants';
import { emptyDeepDiveEntry } from '@/lib/startProgram/step04DeepDiveConstants';
import type { Step05Context } from '@/lib/startProgram/step05Context';
import type { Step05Theme } from '@/lib/startProgram/step05Constants';
import {
  hasBrake,
  ownBrakeWords,
  poseForReason,
  selectStep06Reason,
  workingSummary,
} from '@/lib/startProgram/step06Constants';
import { stepUrl } from '@/lib/startProgram/sevenStepsConstants';

type Step06ConfirmPhaseProps = {
  ctx: Step05Context;
  theme: Step05Theme;
  theme4: Step04Theme;
  onChange: (fn: (t: Step05Theme) => Step05Theme) => void;
  onLoosen: () => void;
};

export default function Step06ConfirmPhase({
  ctx,
  theme,
  theme4,
  onChange,
  onLoosen,
}: Step06ConfirmPhaseProps) {
  const router = useRouter();
  const reasons = ctx.reasons;
  const selectedId = theme.step06?.selectedReasonId ?? null;
  const [noBrakeOpen, setNoBrakeOpen] = useState(false);

  useEffect(() => {
    if (selectedId && reasons.some((r) => r.id === selectedId)) return;
    const fromHave = theme.selectedHaveId
      ? theme.items.find((i) => i.id === theme.selectedHaveId)?.reasonId
      : null;
    const initial =
      (fromHave && reasons.some((r) => r.id === fromHave) ? fromHave : null) ?? reasons[0]?.id ?? null;
    if (initial) onChange((t) => selectStep06Reason(t, initial));
  }, [onChange, reasons, selectedId, theme.items, theme.selectedHaveId]);

  const reason = reasons.find((r) => r.id === selectedId) ?? null;
  const dd = reason ? theme4.deepDive[reason.id] ?? emptyDeepDiveEntry(reason.id) : undefined;
  const brakeOn = hasBrake(dd);
  const pose = reason ? poseForReason(theme, reason.id) : null;
  const working = workingSummary(dd);
  const words = ownBrakeWords(dd);

  const goDeepDive = (reasonId: string) => {
    router.push(`${stepUrl(4, 'worksheet')}&phase=deepdive&reason=${encodeURIComponent(reasonId)}`);
  };

  const tryLoosen = () => {
    if (!reason) return;
    if (!brakeOn) {
      setNoBrakeOpen(true);
      return;
    }
    onLoosen();
  };

  return (
    <div className="step06-confirm">
      <h2 className="seven-steps-worksheet-heading">
        満足度 {theme.targetScore} をより確実にすることを考えてみましょう
      </h2>
      <p className="seven-steps-worksheet-body">
        実際に行動するときに発動する「こころのブレーキ」を緩めるフレーズを言語化します。まずは、ここまで設定してきた内容を課題ごとに俯瞰しましょう。
      </p>

      <section className="step06-card" aria-label="課題">
        <h3 className="step06-card-title">【課題】満足度 {ctx.score ?? '—'} の理由（課題）</h3>
        <p className="seven-steps-worksheet-hint">
          課題を選ぶと、紐づく目指す姿とこころのブレーキを表示します。本線は「ブレーキあり」の課題がおすすめです。ラベルを押すと
          Step4 の深掘りへ戻れます。
        </p>
        <ul className="step06-reason-list">
          {reasons.map((r, index) => {
            const entry = theme4.deepDive[r.id];
            const on = hasBrake(entry);
            const selected = r.id === selectedId;
            return (
              <li key={r.id} className={`step06-reason-row${selected ? ' is-selected' : ''}`}>
                <label className="step06-reason-pick">
                  <input
                    type="radio"
                    name="step06-reason"
                    checked={selected}
                    onChange={() => onChange((t) => selectStep06Reason(t, r.id))}
                  />
                  <span>
                    課題{index + 1}：{r.text}
                  </span>
                </label>
                <button
                  type="button"
                  className={`step06-brake-pill${on ? ' is-on' : ''}`}
                  onClick={() => goDeepDive(r.id)}
                >
                  {on ? 'ブレーキあり' : 'ブレーキなし'}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="step06-card" aria-label="目指す姿">
        <h3 className="step06-card-title">【目指す姿】満足度 {theme.targetScore} の状態</h3>
        {!reason || !pose?.have ? (
          <p className="step05-summary-empty">この課題の持ち方がまだありません。Step5 で設定してください。</p>
        ) : (
          <dl className="step06-pose-dl">
            <div>
              <dt>持ち方</dt>
              <dd>{pose.have.target}</dd>
            </div>
            <div>
              <dt>なし方</dt>
              <dd>{pose.doText || '（未設定）'}</dd>
            </div>
            <div>
              <dt>あり方</dt>
              <dd>
                {pose.beTexts.length > 0
                  ? pose.beTexts.map((b) => b.text).join('／')
                  : '（未設定）'}
              </dd>
            </div>
          </dl>
        )}
        <div className="step06-card-actions">
          <button
            type="button"
            className="mandala-modal-btn"
            onClick={() => router.push(`${stepUrl(5, 'worksheet')}&phase=layers`)}
          >
            戻って修正（持ち方）
          </button>
          <button
            type="button"
            className="mandala-modal-btn"
            onClick={() => router.push(`${stepUrl(5, 'worksheet')}&phase=summary`)}
          >
            戻って修正（なし方・あり方）
          </button>
        </div>
      </section>

      <section className="step06-card" aria-label="こころのブレーキ">
        <h3 className="step06-card-title">【こころのブレーキ】</h3>
        {!reason ? (
          <p className="step05-summary-empty">課題を選んでください。</p>
        ) : !brakeOn ? (
          <div className="step06-link-guide">
            <p>この課題には、まだこころのブレーキ（深掘りの気づき）がありません。</p>
            <p className="seven-steps-worksheet-hint">
              なくても進められますが、緩める言葉を作るには深掘りがあると効果的です。
            </p>
            <button type="button" className="mandala-modal-btn mandala-modal-btn--primary" onClick={() => goDeepDive(reason.id)}>
              Step4 で深掘りする
            </button>
          </div>
        ) : (
          <dl className="step06-pose-dl">
            <div>
              <dt>こころの働き</dt>
              <dd>{working || '（未記入）'}</dd>
            </div>
            <div>
              <dt>あなたの言葉</dt>
              <dd>{words || '（未記入）'}</dd>
            </div>
          </dl>
        )}
        {reason ? (
          <div className="step06-card-actions">
            <button type="button" className="mandala-modal-btn" onClick={() => goDeepDive(reason.id)}>
              戻って修正
            </button>
          </div>
        ) : null}
      </section>

      <div className="step03-phase-actions">
        <button
          type="button"
          className="mandala-modal-btn mandala-modal-btn--primary"
          disabled={!reason}
          onClick={tryLoosen}
        >
          ブレーキを緩める
        </button>
      </div>

      {noBrakeOpen && reason ? (
        <div className="mandala-modal-overlay" role="presentation">
          <div className="mandala-modal" role="dialog" aria-modal="true" aria-label="ブレーキなしの確認">
            <header className="mandala-modal-header">
              <h3 className="mandala-modal-title">こころのブレーキがまだありません</h3>
              <button type="button" className="mandala-modal-close" onClick={() => setNoBrakeOpen(false)} aria-label="閉じる">
                <span className="material-symbols-outlined" aria-hidden>
                  close
                </span>
              </button>
            </header>
            <div className="mandala-modal-input-wrap">
              <p className="seven-steps-worksheet-body">
                先に Step4 で深掘りすると、緩める言葉が作りやすくなります。このまま進むこともできます。
              </p>
            </div>
            <footer className="mandala-modal-footer step05-have-modal-footer">
              <button
                type="button"
                className="mandala-modal-btn"
                onClick={() => {
                  setNoBrakeOpen(false);
                  goDeepDive(reason.id);
                }}
              >
                先に深掘りする
              </button>
              <button
                type="button"
                className="mandala-modal-btn mandala-modal-btn--primary"
                onClick={() => {
                  setNoBrakeOpen(false);
                  onLoosen();
                }}
              >
                このまま進む
              </button>
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
}
