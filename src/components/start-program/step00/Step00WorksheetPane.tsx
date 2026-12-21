'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  STEP00_EMOTION_MAX_CHARS,
  STEP00_EPISODE_MAX_CHARS,
  STEP00_LIFE_MAX_CHARS,
  STEP00_SENTENCE_MAX_CHARS,
  STEP00_WORD_MAX_CHARS,
  clipStep00,
  countStep00Chars,
  draftLifeSentence,
  emptyStep00Store,
  readStep00Store,
  step00Complete,
  step00LifeReady,
  step00MovedReady,
  step00PraiseReady,
  writeStep00Store,
  type Step00Store,
} from '@/lib/startProgram/step00Constants';

function Count({ value, max }: { value: string; max: number }) {
  return (
    <p className="seven-steps-char-count" aria-live="polite">
      {countStep00Chars(value)}/{max}
    </p>
  );
}

/** Step0：言語化のウォーミングアップ（一画面・localStorage） */
export default function Step00WorksheetPane() {
  const [store, setStore] = useState<Step00Store>(() => emptyStep00Store());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setStore(readStep00Store());
    setReady(true);
  }, []);

  const patch = useCallback((partial: Partial<Step00Store>) => {
    setStore((prev) => {
      const next = { ...prev, ...partial };
      if (!next.lifeSentenceEdited) {
        next.lifeSentence = draftLifeSentence(next);
      }
      writeStep00Store(next);
      return next;
    });
  }, []);

  const setText = (key: keyof Step00Store, value: string, max: number) => {
    patch({ [key]: clipStep00(value, max) } as Partial<Step00Store>);
  };

  if (!ready) {
    return (
      <div className="seven-steps-worksheet seven-steps-worksheet--step00">
        <p className="seven-steps-worksheet-hint">読み込み中...</p>
      </div>
    );
  }

  const done = step00Complete(store);

  return (
    <div className="seven-steps-worksheet seven-steps-worksheet--step00">
      <h2 className="seven-steps-worksheet-heading">こころの声　聞いていますか？</h2>
      <p className="seven-steps-worksheet-lead">言葉にする練習をしてみましょう</p>
      <p className="seven-steps-worksheet-body">
        言語化とは、まだ言葉になっていない感じや気づきを、自分の言葉にしてみることです。正解はありません。短くて大丈夫です。ここで書いた言葉は、次の Step1 と Step2 の出発点になります。
      </p>

      <section className="step00-block" aria-label="どんな人生を送りたい">
        <h3 className="seven-steps-worksheet-subheading">1. どんな人生を送りたい</h3>
        <p className="seven-steps-worksheet-hint">いくつかの問いに答えて、一文にしてみましょう。</p>
        <label className="step00-field">
          <span>いま、どんな自分でいたいですか？</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.lifeSelf}
            onChange={(e) => setText('lifeSelf', e.target.value, STEP00_LIFE_MAX_CHARS)}
          />
          <Count value={store.lifeSelf} max={STEP00_LIFE_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>どんな毎日だと、少しうれしいですか？</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.lifeDay}
            onChange={(e) => setText('lifeDay', e.target.value, STEP00_LIFE_MAX_CHARS)}
          />
          <Count value={store.lifeDay} max={STEP00_LIFE_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>そのとき、誰と、どこで、何をしていますか？</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.lifeScene}
            onChange={(e) => setText('lifeScene', e.target.value, STEP00_LIFE_MAX_CHARS)}
          />
          <Count value={store.lifeScene} max={STEP00_LIFE_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>上の答えから、一文にしてみましょう</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.lifeSentence}
            onChange={(e) =>
              patch({
                lifeSentence: clipStep00(e.target.value, STEP00_SENTENCE_MAX_CHARS),
                lifeSentenceEdited: true,
              })
            }
          />
          <Count value={store.lifeSentence} max={STEP00_SENTENCE_MAX_CHARS} />
        </label>
        {step00LifeReady(store) ? (
          <p className="step00-preview">いまの一文：{store.lifeSentence.trim()}</p>
        ) : null}
      </section>

      <section className="step00-block" aria-label="感動したこと">
        <h3 className="seven-steps-worksheet-subheading">2. 感動したこと</h3>
        <p className="seven-steps-worksheet-hint">
          一つ選んで書いてください。価値観は、いちばん近い言葉を一つ書いてください。Step2 では、あとから足せます。
        </p>
        <label className="step00-field">
          <span>1. 感動した出来事</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.movedEpisode}
            onChange={(e) => setText('movedEpisode', e.target.value, STEP00_EPISODE_MAX_CHARS)}
          />
          <Count value={store.movedEpisode} max={STEP00_EPISODE_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>そのときどんな感情・気持ち・感覚でしたか</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.movedEmotion}
            onChange={(e) => setText('movedEmotion', e.target.value, STEP00_EMOTION_MAX_CHARS)}
          />
          <Count value={store.movedEmotion} max={STEP00_EMOTION_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>2. 出来事と感情から見える「価値観」を、一つ書いてください</span>
          <input
            className="seven-steps-question-input step00-word"
            value={store.movedWord}
            onChange={(e) => setText('movedWord', e.target.value, STEP00_WORD_MAX_CHARS)}
          />
          <Count value={store.movedWord} max={STEP00_WORD_MAX_CHARS} />
        </label>
        {step00MovedReady(store) ? (
          <p className="step00-preview">選んだ価値観：{store.movedWord.trim()}</p>
        ) : null}
      </section>

      <section className="step00-block" aria-label="いいねと言われたこと">
        <h3 className="seven-steps-worksheet-subheading">3. いいねと言われたこと</h3>
        <p className="seven-steps-worksheet-hint">
          一つ選んで書いてください。得意・強みは、いちばん近い言葉を一つ書いてください。Step2 では、あとから足せます。
        </p>
        <label className="step00-field">
          <span>1. いつ・誰から・何と言われたか（場面）</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.praiseEpisode}
            onChange={(e) => setText('praiseEpisode', e.target.value, STEP00_EPISODE_MAX_CHARS)}
          />
          <Count value={store.praiseEpisode} max={STEP00_EPISODE_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>そのときどんな感情・気持ち・感覚でしたか</span>
          <textarea
            className="seven-steps-question-input"
            rows={2}
            value={store.praiseEmotion}
            onChange={(e) => setText('praiseEmotion', e.target.value, STEP00_EMOTION_MAX_CHARS)}
          />
          <Count value={store.praiseEmotion} max={STEP00_EMOTION_MAX_CHARS} />
        </label>
        <label className="step00-field">
          <span>2. その言葉から見える「得意・強み」を、一つ書いてください</span>
          <input
            className="seven-steps-question-input step00-word"
            value={store.praiseWord}
            onChange={(e) => setText('praiseWord', e.target.value, STEP00_WORD_MAX_CHARS)}
          />
          <Count value={store.praiseWord} max={STEP00_WORD_MAX_CHARS} />
        </label>
        {step00PraiseReady(store) ? (
          <p className="step00-preview">選んだ得意・強み：{store.praiseWord.trim()}</p>
        ) : null}
      </section>

      <section className="step00-block step00-close" aria-label="書いた言葉">
        <h3 className="seven-steps-worksheet-subheading">書いた言葉</h3>
        <ul className="step00-summary">
          <li>人生の一文：{store.lifeSentence.trim() || '（まだ）'}</li>
          <li>価値観：{store.movedWord.trim() || '（まだ）'}</li>
          <li>得意・強み：{store.praiseWord.trim() || '（まだ）'}</li>
        </ul>
        <p className="seven-steps-worksheet-footer">
          {done
            ? 'ここまで言葉にできました。次は、この言葉を使って望む人生と自分らしさを書いていきます。'
            : '書けるところからで大丈夫です。3つとも言葉にすると、次の Step の出発点になります。'}
        </p>
      </section>
    </div>
  );
}
