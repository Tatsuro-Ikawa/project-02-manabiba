'use client';

import { useEffect, useId, useState } from 'react';
import { clipStep05 } from '@/hooks/useStep05DesiredStateStore';
import type { Step05Context } from '@/lib/startProgram/step05Context';
import type { Step05Theme } from '@/lib/startProgram/step05Constants';
import { poseForReason } from '@/lib/startProgram/step06Constants';
import {
  STEP07_AI_REFRESH_MAX,
  STEP07_LEVEL_COUNT,
  STEP07_MONTH_PARTS,
  STEP07_PRECISIONS,
  STEP07_UNITS,
  buildDummyStep07Ai,
  emptyStep07State,
  formatStep07Target,
  quantifyReady,
  withQuantify,
  type Step07AiData,
  type Step07Level,
  type Step07Metric,
  type Step07Target,
} from '@/lib/startProgram/step07Constants';

type Step07QuantifyPhaseProps = {
  ctx: Step05Context;
  theme: Step05Theme;
  reasonId: string | null;
  onChange: (fn: (t: Step05Theme) => Step05Theme) => void;
  onNext: () => void;
};

function todayKeyJst(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function UnitSelect({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  const options = STEP07_UNITS.includes(value) || !value ? STEP07_UNITS : [value, ...STEP07_UNITS];
  return (
    <select className="step07-select" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)}>
      {options.map((u) => (
        <option key={u} value={u}>
          {u}
        </option>
      ))}
    </select>
  );
}

function AiIndicatorModal({
  data,
  canRefresh,
  onRefresh,
  onApply,
  onClose,
}: {
  data: Step07AiData;
  canRefresh: boolean;
  onRefresh: () => void;
  onApply: (metric: Step07Metric, level: { name: string; levels: string[] }) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const [metrics, setMetrics] = useState<Step07Metric[]>(data.metrics);
  const [selected, setSelected] = useState(0);
  const [levelName, setLevelName] = useState(data.level.name);
  const [levels, setLevels] = useState<string[]>(data.level.levels);

  useEffect(() => {
    setMetrics(data.metrics);
    setLevelName(data.level.name);
    setLevels(data.level.levels);
    setSelected(0);
  }, [data]);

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
            Aiコーチによる指標提案
          </h3>
          <button type="button" className="mandala-modal-close" onClick={onClose} aria-label="閉じる">
            <span className="material-symbols-outlined" aria-hidden>
              close
            </span>
          </button>
        </header>
        <div className="mandala-modal-input-wrap step06-ai-modal-body">
          <p className="seven-steps-worksheet-body">
            達成度合いを確認できる表現例を作成しました。自分にしっくりくる表現を選択してください。数値はご自身で入力してください。内容はこの画面で編集できます。反映ボタンでメイン画面に入力されます。
          </p>
          <h4 className="step06-card-title">数値化できる内容で指標化</h4>
          <ul className="step06-ai-options">
            {metrics.map((m, index) => (
              <li key={index}>
                <div className={`step05-link-option step07-metric-row${selected === index ? ' is-selected' : ''}`}>
                  <input
                    type="radio"
                    name="step07-ai-metric"
                    checked={selected === index}
                    onChange={() => setSelected(index)}
                    aria-label={`指標案${index + 1}`}
                  />
                  <input
                    className="step04-reason-input step07-input-label"
                    value={m.label}
                    maxLength={40}
                    onChange={(e) =>
                      setMetrics((prev) =>
                        prev.map((x, i) => (i === index ? { ...x, label: clipStep05(e.target.value, 'step07Label') } : x))
                      )
                    }
                    aria-label="物差し"
                  />
                  <input
                    className="step04-reason-input step07-input-value"
                    inputMode="numeric"
                    value={m.value}
                    maxLength={8}
                    onChange={(e) =>
                      setMetrics((prev) => prev.map((x, i) => (i === index ? { ...x, value: e.target.value } : x)))
                    }
                    aria-label="目標値"
                  />
                  <UnitSelect
                    value={m.unit}
                    label="単位"
                    onChange={(unit) => setMetrics((prev) => prev.map((x, i) => (i === index ? { ...x, unit } : x)))}
                  />
                </div>
              </li>
            ))}
          </ul>
          <h4 className="step06-card-title">数値化できない内容を指標化</h4>
          <p className="seven-steps-worksheet-hint">
            目指す姿を段階的に表現しました。内容はご自身で変更することもできます（目標のレベルは、メイン画面で選びます）。
          </p>
          <label className="step06-field">
            <span className="step06-field-label">指標名</span>
            <input
              className="step04-reason-input"
              value={levelName}
              maxLength={40}
              onChange={(e) => setLevelName(clipStep05(e.target.value, 'step07Label'))}
            />
          </label>
          <div className="step07-level-list">
            {levels.map((text, index) => (
              <label key={index} className="step06-field">
                <span className="step06-field-label">レベル{index + 1}</span>
                <input
                  className="step04-reason-input"
                  value={text}
                  maxLength={80}
                  onChange={(e) =>
                    setLevels((prev) =>
                      prev.map((x, i) => (i === index ? clipStep05(e.target.value, 'step07Level') : x))
                    )
                  }
                />
              </label>
            ))}
          </div>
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
            onClick={() => onApply(metrics[selected], { name: levelName, levels })}
          >
            反映
          </button>
        </footer>
      </div>
    </div>
  );
}

export default function Step07QuantifyPhase({ ctx, theme, reasonId, onChange, onNext }: Step07QuantifyPhaseProps) {
  const step07 = theme.step07 ?? emptyStep07State();
  const q = step07.quantify;
  const pose = reasonId ? poseForReason(theme, reasonId) : null;
  const [aiOpen, setAiOpen] = useState(false);
  const [aiData, setAiData] = useState<Step07AiData | null>(null);

  const today = todayKeyJst();
  const refreshCount = step07.aiRefreshDateKey === today ? step07.aiRefreshCount : 0;
  const canRefresh = refreshCount < STEP07_AI_REFRESH_MAX;

  /** 目指す姿の初期値：Step5 の持ち方（初回のみ） */
  const haveTarget = pose?.have?.target.trim() ?? '';
  useEffect(() => {
    if (q.visionSeeded) return;
    if (!haveTarget && !reasonId) return;
    onChange((t) => {
      const cur = t.step07 ?? emptyStep07State();
      if (cur.quantify.visionSeeded) return t;
      return withQuantify(t, {
        vision: cur.quantify.vision.trim() ? cur.quantify.vision : haveTarget.slice(0, 120),
        visionSeeded: true,
      });
    });
  }, [haveTarget, onChange, q.visionSeeded, reasonId]);

  const patchQ = (patch: Parameters<typeof withQuantify>[1]) => onChange((t) => withQuantify(t, patch));
  const patchMetric = (patch: Partial<Step07Metric>) => patchQ({ metric: { ...q.metric, ...patch } });
  const patchLevel = (patch: Partial<Step07Level>) => patchQ({ level: { ...q.level, ...patch } });
  const patchTarget = (patch: Partial<Step07Target>) => patchQ({ target: { ...q.target, ...patch } });

  const buildAi = (variant: number) =>
    buildDummyStep07Ai({ domainLabel: ctx.domainLabel, doText: pose?.doText ?? '', variant });

  const openAi = () => {
    setAiData(buildAi(refreshCount));
    setAiOpen(true);
  };

  const refreshAi = () => {
    if (!canRefresh) return;
    const next = refreshCount + 1;
    onChange((t) => {
      const s = t.step07 ?? emptyStep07State();
      return { ...t, step07: { ...s, aiRefreshCount: next, aiRefreshDateKey: today } };
    });
    setAiData(buildAi(next));
  };

  const ready = quantifyReady(q);
  const targetLabel = formatStep07Target(q.target);
  const score = theme.targetScore;

  return (
    <div className="step07-quantify">
      <h2 className="seven-steps-worksheet-heading">
        目指す満足度「{score}」の姿をより具体的な形（数値化）してみよう。
      </h2>
      <p className="seven-steps-worksheet-body">
        この姿を、物差し（数値・レベル）と達成時期で見える形にします。数値やレベルは、入力しなくても進めます（宣言文には入りません）。
      </p>

      <section className="step06-card" aria-label="目指す姿">
        <label className="step06-field">
          <span className="step06-field-label">目指す姿</span>
          <textarea
            className="step04-reason-input"
            rows={2}
            maxLength={120}
            value={q.vision}
            placeholder="例：パン作りの販売経験があり、自分の腕に自信を持って話せる"
            onChange={(e) => patchQ({ vision: clipStep05(e.target.value, 'step07Vision') })}
          />
        </label>
      </section>

      <section className="step06-card" aria-label="物差し">
        <div className="step07-card-head">
          <div>
            <h3 className="step06-card-title">満足度 {score} を示す物差し</h3>
            <p className="seven-steps-worksheet-hint">
              目指したい姿をより明確にして、達成の度合いを見える化できる指標（物差し）を設定します。
            </p>
          </div>
          <button type="button" className="mandala-modal-btn mandala-modal-btn--primary" onClick={openAi}>
            Ai 指標作成
          </button>
        </div>

        <h4 className="step06-card-title">数値化できる内容で目指す姿</h4>
        <div className="step07-metric-form">
          <label className="step07-inline">
            <span className="step06-field-label">物差し</span>
            <input
              className="step04-reason-input step07-input-label"
              value={q.metric.label}
              maxLength={40}
              placeholder="例：販売実績"
              onChange={(e) => patchMetric({ label: clipStep05(e.target.value, 'step07Label') })}
            />
          </label>
          <label className="step07-inline">
            <span className="step06-field-label">目標値</span>
            <input
              className="step04-reason-input step07-input-value"
              inputMode="numeric"
              value={q.metric.value}
              maxLength={8}
              placeholder="20"
              onChange={(e) => patchMetric({ value: e.target.value })}
            />
          </label>
          <UnitSelect value={q.metric.unit} label="単位" onChange={(unit) => patchMetric({ unit })} />
        </div>

        <h4 className="step06-card-title">数値化できない内容をレベル分けで設定</h4>
        <label className="step07-inline">
          <span className="step06-field-label">レベル名</span>
          <input
            className="step04-reason-input step07-input-label"
            value={q.level.name}
            maxLength={40}
            placeholder="例：パンづくり自信度"
            onChange={(e) => patchLevel({ name: clipStep05(e.target.value, 'step07Label') })}
          />
        </label>
        <p className="seven-steps-worksheet-hint">レベル度合い（目指すレベルを1つ選びます）</p>
        <ul className="step06-ai-options">
          {Array.from({ length: STEP07_LEVEL_COUNT }, (_, i) => i + 1).map((n) => (
            <li key={n}>
              <div className={`step05-link-option step07-level-row${q.level.targetLevel === n ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="step07-level-target"
                  checked={q.level.targetLevel === n}
                  onChange={() => patchLevel({ targetLevel: n })}
                  aria-label={`目標レベル${n}`}
                />
                <span className="step07-level-no">レベル{n}</span>
                <input
                  className="step04-reason-input"
                  value={q.level.levels[n - 1] ?? ''}
                  maxLength={80}
                  placeholder={n === 1 ? '例：「食パン・ロールパンについては美味しい」と話せる' : ''}
                  onChange={(e) =>
                    patchLevel({
                      levels: q.level.levels.map((x, i) => (i === n - 1 ? clipStep05(e.target.value, 'step07Level') : x)),
                    })
                  }
                />
              </div>
            </li>
          ))}
        </ul>
        {q.level.targetLevel != null ? (
          <button type="button" className="mandala-modal-btn" onClick={() => patchLevel({ targetLevel: null })}>
            目標レベルの選択を外す
          </button>
        ) : null}
      </section>

      <section className="step06-card" aria-label="達成時期">
        <h3 className="step06-card-title">達成時期の設定</h3>
        <p className="seven-steps-worksheet-hint">
          目指す姿を達成する時期を設定してみましょう。1年以下の時期については範囲を設定できます。
        </p>
        <div className="step07-target">
          <ul className="step07-precision-list">
            {STEP07_PRECISIONS.map((p) => (
              <li key={p.id}>
                <label className="step07-radio">
                  <input
                    type="radio"
                    name="step07-precision"
                    checked={q.target.precision === p.id}
                    onChange={() => patchTarget({ precision: p.id })}
                  />
                  <span>{p.label}</span>
                </label>
              </li>
            ))}
          </ul>
          <div className="step07-target-fields">
            <label className="step07-inline">
              <input
                className="step04-reason-input step07-input-year"
                inputMode="numeric"
                maxLength={4}
                value={q.target.year}
                placeholder="2027"
                aria-label="年"
                onChange={(e) => patchTarget({ year: e.target.value.replace(/\D/g, '') })}
              />
              <span>年</span>
            </label>
            {q.target.precision === 'date' || q.target.precision === 'monthPart' ? (
              <label className="step07-inline">
                <input
                  className="step04-reason-input step07-input-short"
                  inputMode="numeric"
                  maxLength={2}
                  value={q.target.month}
                  aria-label="月"
                  onChange={(e) => patchTarget({ month: e.target.value.replace(/\D/g, '') })}
                />
                <span>月</span>
              </label>
            ) : null}
            {q.target.precision === 'date' ? (
              <label className="step07-inline">
                <input
                  className="step04-reason-input step07-input-short"
                  inputMode="numeric"
                  maxLength={2}
                  value={q.target.day}
                  aria-label="日"
                  onChange={(e) => patchTarget({ day: e.target.value.replace(/\D/g, '') })}
                />
                <span>日</span>
              </label>
            ) : null}
            {q.target.precision === 'monthPart' ? (
              <select
                className="step07-select"
                value={q.target.part}
                aria-label="上旬・中旬・下旬"
                onChange={(e) => patchTarget({ part: e.target.value as Step07Target['part'] })}
              >
                {STEP07_MONTH_PARTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            ) : null}
            {q.target.precision === 'quarter' ? (
              <select
                className="step07-select"
                value={q.target.quarter}
                aria-label="四半期"
                onChange={(e) => patchTarget({ quarter: e.target.value as Step07Target['quarter'] })}
              >
                {(['1', '2', '3', '4'] as const).map((n) => (
                  <option key={n} value={n}>
                    第{n}四半期
                  </option>
                ))}
              </select>
            ) : null}
            {q.target.precision === 'half' ? (
              <select
                className="step07-select"
                value={q.target.half}
                aria-label="半期"
                onChange={(e) => patchTarget({ half: e.target.value as Step07Target['half'] })}
              >
                <option value="1">上半期</option>
                <option value="2">下半期</option>
              </select>
            ) : null}
          </div>
          {targetLabel ? <p className="step07-target-preview">→ {targetLabel}</p> : null}
        </div>
      </section>

      <div className="step03-phase-actions">
        <button type="button" className="mandala-modal-btn mandala-modal-btn--primary" disabled={!ready} onClick={onNext}>
          行動宣言を作成する
        </button>
        {!ready ? (
          <p className="step03-phase-actions-hint">目指す姿と達成時期（年など）を入力してください</p>
        ) : null}
      </div>

      {aiOpen && aiData ? (
        <AiIndicatorModal
          data={aiData}
          canRefresh={canRefresh}
          onRefresh={refreshAi}
          onClose={() => setAiOpen(false)}
          onApply={(metric, level) => {
            onChange((t) => {
              const cur = (t.step07 ?? emptyStep07State()).quantify;
              const keepTarget =
                cur.level.targetLevel != null &&
                (level.levels[cur.level.targetLevel - 1] ?? '').trim().length > 0
                  ? cur.level.targetLevel
                  : null;
              return withQuantify(t, {
                metric,
                level: { name: level.name, levels: level.levels, targetLevel: keepTarget },
              });
            });
            setAiOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
