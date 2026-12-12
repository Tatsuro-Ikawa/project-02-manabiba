'use client';

import { Fragment, useEffect, useState } from 'react';
import { AffirmationMarkdownView } from '@/components/common/AffirmationMarkdownView';
import { clipStep05 } from '@/hooks/useStep05DesiredStateStore';
import { AFFIRMATION_PROFILE_V1, type AffirmationBlock } from '@/lib/affirmationProfile';
import type { Step05Theme } from '@/lib/startProgram/step05Constants';
import { draftOf } from '@/lib/startProgram/step06Constants';
import {
  applyStep07Prefill,
  declareReady,
  emptyStep07State,
  publishStep07,
  step07Markdown,
  step07RefChanged,
  withDeclare,
  withDeclareSlot,
} from '@/lib/startProgram/step07Constants';

type Step07DeclarePhaseProps = {
  domainLabel: string;
  theme: Step05Theme;
  reasonId: string | null;
  onChange: (fn: (t: Step05Theme) => Step05Theme) => void;
  onBack: () => void;
  onPublished: () => void;
};

export default function Step07DeclarePhase({
  domainLabel,
  theme,
  reasonId,
  onChange,
  onBack,
  onPublished,
}: Step07DeclarePhaseProps) {
  const declare = (theme.step07 ?? emptyStep07State()).declare;
  const [message, setMessage] = useState<string | null>(null);
  const draft = reasonId ? draftOf(theme.step06, reasonId) : null;

  useEffect(() => {
    if (!reasonId || declare.prefilled) return;
    onChange((t) => applyStep07Prefill(t, reasonId, domainLabel, false));
  }, [declare.prefilled, domainLabel, onChange, reasonId]);

  const refChanged = reasonId ? step07RefChanged(theme, reasonId) : false;
  const ready = declareReady(declare);
  const preview = step07Markdown(declare.slots);

  const save = () => {
    onChange((t) => withDeclare(t, { savedAt: Date.now() }));
    setMessage('保存しました。');
  };

  const publish = () => {
    if (!ready) return;
    onChange((t) => publishStep07(t, Date.now()));
    setMessage(null);
    onPublished();
  };

  return (
    <div className="step07-declare">
      <h2 className="seven-steps-worksheet-heading">
        目指す満足度「{theme.targetScore}」に向けた行動宣言を作成しましょう
      </h2>
      <p className="seven-steps-worksheet-body">
        ここで、実際に行動する内容を明確にするため、行動プログラムを言語化した宣言文を作ります。
      </p>

      {refChanged ? (
        <p className="step06-ref-note" role="status">
          参照（数値化・Step5・Step6）が、この宣言を作ったあとから変わっています。必要なら、内容を見直すか「参照を入れ直す」を押してください。
          <button
            type="button"
            className="mandala-modal-btn step07-reprefill"
            onClick={() => reasonId && onChange((t) => applyStep07Prefill(t, reasonId, domainLabel, true))}
          >
            参照を入れ直す
          </button>
        </p>
      ) : null}

      <div className="affirmation-create-modal-body step07-declare-body">
        {AFFIRMATION_PROFILE_V1.sections.map((section) => (
          <div key={section.heading} className="affirmation-section">
            <h4 className="affirmation-section-heading">{section.heading}</h4>
            {section.heading.includes('最終宣言') ? (
              <p className="seven-steps-worksheet-hint">
                あなたの行動を肯定し、モチベーションを高める短いフレーズを作ってみましょう。
                {draft?.newFraming.trim() ? `（参考：新しい捉え方「${draft.newFraming.trim()}」）` : ''}
              </p>
            ) : null}
            <div className="affirmation-section-body">
              {section.blocks.map((block: AffirmationBlock, idx: number) =>
                block.type === 'text' ? (
                  <span
                    key={`${section.heading}-t-${idx}`}
                    className={
                      'affirmation-text' + (block.text.startsWith('\n') ? ' affirmation-text--row-break' : '')
                    }
                  >
                    {block.text.split('\n').map((line, li) => (
                      <Fragment key={li}>
                        {li > 0 ? <br /> : null}
                        {line}
                      </Fragment>
                    ))}
                  </span>
                ) : (
                  <input
                    key={`${section.heading}-s-${block.slotId}`}
                    className="affirmation-slot"
                    value={declare.slots[block.slotId] ?? ''}
                    maxLength={block.maxLength}
                    placeholder={block.slotId === 'oneYear.achieved' || block.slotId === 'rebuttal.scene' ? '（空でも可）' : ''}
                    onChange={(e) => {
                      const v = clipStep05(e.target.value, 'step07Slot');
                      onChange((t) => withDeclareSlot(t, block.slotId, v));
                    }}
                  />
                )
              )}
            </div>
          </div>
        ))}

        <div className="affirmation-section">
          <h4 className="affirmation-section-heading">行動宣言に名前を付ける</h4>
          <input
            className="affirmation-slot step07-title-input"
            value={declare.title}
            maxLength={60}
            onChange={(e) => {
              const v = clipStep05(e.target.value, 'step07Title');
              onChange((t) => withDeclare(t, { title: v }));
            }}
          />
        </div>

        <div className="affirmation-preview affirmation-create-modal-preview">
          <div className="affirmation-preview-title">プレビュー</div>
          <AffirmationMarkdownView markdown={preview} className="affirmation-preview-body" />
        </div>
      </div>

      <div className="step03-phase-actions">
        <button type="button" className="mandala-modal-btn" onClick={onBack}>
          数値化に戻る
        </button>
        <button type="button" className="mandala-modal-btn" onClick={save}>
          保存
        </button>
        <button type="button" className="mandala-modal-btn mandala-modal-btn--primary" disabled={!ready} onClick={publish}>
          発行
        </button>
        {message ? <p className="step03-phase-actions-hint">{message}</p> : null}
        {!ready ? (
          <p className="step03-phase-actions-hint">
            未来宣言（時期・姿）・行動・あり方・最終宣言・名前を入力すると発行できます
          </p>
        ) : null}
      </div>
    </div>
  );
}
