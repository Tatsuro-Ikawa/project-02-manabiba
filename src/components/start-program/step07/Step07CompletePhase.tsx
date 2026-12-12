'use client';

import { useState } from 'react';
import { AffirmationMarkdownView } from '@/components/common/AffirmationMarkdownView';
import { AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH } from '@/lib/affirmationProfile';
import type { Step05Theme } from '@/lib/startProgram/step05Constants';
import { editPublishedStep07, emptyStep07State } from '@/lib/startProgram/step07Constants';

type Step07CompletePhaseProps = {
  theme: Step05Theme;
  onChange: (fn: (t: Step05Theme) => Step05Theme) => void;
  onBackToDeclare: () => void;
};

function formatAt(ms: number): string {
  return new Date(ms).toLocaleString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Step07CompletePhase({ theme, onChange, onBackToDeclare }: Step07CompletePhaseProps) {
  const declare = (theme.step07 ?? emptyStep07State()).declare;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  if (declare.publishedAt == null) {
    return (
      <div className="step07-complete">
        <p className="step05-summary-empty">まだ発行されていません。「行動宣言を作成」で発行してください。</p>
        <button type="button" className="mandala-modal-btn" onClick={onBackToDeclare}>
          行動宣言を作成へ
        </button>
      </div>
    );
  }

  return (
    <div className="step07-complete">
      <h2 className="seven-steps-worksheet-heading">行動宣言を全体を通して声に出して読んでみましょう</h2>
      <p className="seven-steps-worksheet-body">
        作成した行動宣言の全体を通して、しっくりくるように修正できます。編集ボタンを押して、全体に違和感がないように仕上げてみましょう。
      </p>

      <div className="step06-card-actions">
        <button
          type="button"
          className="mandala-modal-btn"
          disabled={editing}
          onClick={() => {
            setDraft(declare.publishedBody);
            setEditing(true);
          }}
        >
          編集
        </button>
        <button type="button" className="mandala-modal-btn" onClick={() => setHistoryOpen(true)}>
          履歴
        </button>
        <button type="button" className="mandala-modal-btn" onClick={onBackToDeclare}>
          穴埋めからやり直す
        </button>
      </div>

      <section className="step06-card step07-complete-card" aria-label="行動宣言">
        <h3 className="step07-complete-title">{declare.publishedTitle}</h3>
        <p className="seven-steps-worksheet-hint">発行：{formatAt(declare.publishedAt)}</p>
        {editing ? (
          <div className="step07-edit">
            <textarea
              className="step04-reason-input step07-edit-body"
              rows={16}
              maxLength={AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH}
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH))}
            />
            <p className="seven-steps-worksheet-hint">
              {draft.length} / {AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH} 文字。保存すると、前の版は履歴に残ります。
            </p>
            <div className="step06-card-actions">
              <button type="button" className="mandala-modal-btn" onClick={() => setEditing(false)}>
                キャンセル
              </button>
              <button
                type="button"
                className="mandala-modal-btn mandala-modal-btn--primary"
                disabled={!draft.trim()}
                onClick={() => {
                  onChange((t) => editPublishedStep07(t, draft, Date.now()));
                  setEditing(false);
                }}
              >
                保存
              </button>
            </div>
          </div>
        ) : (
          <AffirmationMarkdownView markdown={declare.publishedBody} className="affirmation-preview-body" />
        )}
      </section>

      <p className="seven-steps-worksheet-hint">
        気づきノートでこの行動宣言を使う連携は、全体の整備後に追加します。
      </p>

      {historyOpen ? (
        <div
          className="mandala-modal-overlay"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryOpen(false);
          }}
        >
          <div className="mandala-modal step06-ai-modal" role="dialog" aria-modal="true" aria-label="履歴">
            <header className="mandala-modal-header">
              <h3 className="mandala-modal-title">履歴</h3>
              <button
                type="button"
                className="mandala-modal-close"
                onClick={() => setHistoryOpen(false)}
                aria-label="閉じる"
              >
                <span className="material-symbols-outlined" aria-hidden>
                  close
                </span>
              </button>
            </header>
            <div className="mandala-modal-input-wrap step06-ai-modal-body">
              {declare.history.length === 0 ? (
                <p className="step05-summary-empty">まだ履歴はありません。</p>
              ) : (
                declare.history.map((h) => (
                  <section key={h.at} className="step06-card">
                    <h4 className="step06-card-title">
                      {h.title}（{formatAt(h.at)}）
                    </h4>
                    <AffirmationMarkdownView markdown={h.body} className="affirmation-preview-body" />
                  </section>
                ))
              )}
            </div>
            <footer className="mandala-modal-footer">
              <button type="button" className="mandala-modal-btn" onClick={() => setHistoryOpen(false)}>
                閉じる
              </button>
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
}
