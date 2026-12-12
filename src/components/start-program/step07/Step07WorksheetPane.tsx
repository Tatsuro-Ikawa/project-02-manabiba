'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  AccessNotice,
  SaveStatusBadge,
  SubscribeModal,
} from '@/components/start-program/access/StartProgramAccessParts';
import Step07CompletePhase from '@/components/start-program/step07/Step07CompletePhase';
import Step07DeclarePhase from '@/components/start-program/step07/Step07DeclarePhase';
import Step07QuantifyPhase from '@/components/start-program/step07/Step07QuantifyPhase';
import { useMandalaLocalStore } from '@/hooks/useMandalaLocalStore';
import { useSaveStatusMock } from '@/hooks/useSaveStatusMock';
import { useStartProgramAccess } from '@/hooks/useStartProgramAccess';
import { useStartProgramAppSettings } from '@/hooks/useStartProgramAppSettings';
import { useStep03SatisfactionStore } from '@/hooks/useStep03SatisfactionStore';
import { useStep04BrakeExploreStore } from '@/hooks/useStep04BrakeExploreStore';
import { newStep05Theme, useStep05DesiredStateStore } from '@/hooks/useStep05DesiredStateStore';
import { stepUrl } from '@/lib/startProgram/sevenStepsConstants';
import { step04Progress } from '@/lib/startProgram/step04Constants';
import { step05Progress, type Step05Theme } from '@/lib/startProgram/step05Constants';
import { buildStep05Context, readSelfSentences, seedItems, type SelfSentences } from '@/lib/startProgram/step05Context';
import {
  STEP07_PHASES,
  mainReasonId,
  parseStep07Phase,
  step07Entry,
  step07Progress,
  type Step07Phase,
} from '@/lib/startProgram/step07Constants';

/**
 * Step7：数値化する → 行動宣言を作成 → 行動宣言完成
 * 発行は今回ローカル確定（気づきノートへの書き込みは全体整備後）
 */
export default function Step07WorksheetPane() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawPhase = searchParams.get('phase');

  const { store: step01, hydrated: step01Hydrated } = useMandalaLocalStore();
  const { store: step03, hydrated: step03Hydrated } = useStep03SatisfactionStore();
  const { activeTheme: theme4, hydrated: step04Hydrated } = useStep04BrakeExploreStore();
  const { settings, hydrated: settingsHydrated } = useStartProgramAppSettings();
  const { store, hydrated, ensureTheme, patchTheme } = useStep05DesiredStateStore();
  const [self, setSelf] = useState<SelfSentences | null>(null);
  const accessHook = useStartProgramAccess();
  const { access } = accessHook;
  const [subscribeOpen, setSubscribeOpen] = useState(false);

  useEffect(() => {
    setSelf(readSelfSentences());
  }, []);

  const ready =
    hydrated &&
    step01Hydrated &&
    step03Hydrated &&
    step04Hydrated &&
    settingsHydrated &&
    self != null &&
    access != null;
  const readOnly = access?.status === 'expired';
  const step4Done = step04Progress(theme4, settings.step04ReasonMin).completed;
  const ctx = useMemo(
    () => (theme4 && self ? buildStep05Context(step01, step03, theme4, self) : null),
    [self, step01, step03, theme4]
  );
  const domainId = ctx?.domainId ?? null;
  const theme = domainId ? store.themes[domainId] : undefined;
  const reasonIds = useMemo(() => (ctx?.reasons ?? []).map((r) => r.id), [ctx]);
  const s5 = step05Progress(theme, ctx?.reasons ?? []);
  const entryOk = step07Entry(theme, reasonIds);
  const progress = step07Progress(theme);
  const reasonId = theme ? mainReasonId(theme, reasonIds) : null;
  const saveStatus = useSaveStatusMock(theme);

  useEffect(() => {
    if (!ready || readOnly || !ctx || !step4Done || theme) return;
    ensureTheme(ctx.domainId, () => newStep05Theme(ctx.domainId, seedItems(ctx)));
  }, [ctx, ensureTheme, readOnly, ready, step4Done, theme]);

  const unlocked: Record<Step07Phase, boolean> = {
    quantify: entryOk,
    declare: entryOk && progress.declareUnlocked,
    complete: entryOk && progress.completeUnlocked,
  };
  const done: Record<Step07Phase, boolean> = {
    quantify: progress.quantifyDone,
    declare: progress.declareDone,
    complete: progress.completeDone,
  };
  const defaultPhase: Step07Phase = 'quantify';
  const phase: Step07Phase = parseStep07Phase(rawPhase) ?? defaultPhase;

  const setPhase = useCallback(
    (next: Step07Phase) => {
      if (searchParams.get('pane') === 'worksheet' && searchParams.get('phase') === next) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set('pane', 'worksheet');
      params.set('phase', next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const hasTheme = theme != null;
  const phaseUnlocked = unlocked[phase];

  useEffect(() => {
    if (!ready || !hasTheme || !entryOk || phaseUnlocked) return;
    if (rawPhase === defaultPhase) return;
    setPhase(defaultPhase);
  }, [ready, hasTheme, entryOk, phaseUnlocked, rawPhase, defaultPhase, setPhase]);

  const patch = useCallback(
    (fn: (t: Step05Theme) => Step05Theme) => {
      if (domainId) patchTheme(domainId, fn);
    },
    [domainId, patchTheme]
  );

  if (!ready) {
    return (
      <div className="seven-steps-worksheet seven-steps-worksheet--step07">
        <p className="seven-steps-worksheet-hint">読み込み中...</p>
      </div>
    );
  }

  if (!ctx || !step4Done) {
    return (
      <div className="seven-steps-worksheet seven-steps-worksheet--step07">
        <section className="step04-theme-note step05-locked" role="status">
          <p>Step7 は、Step4 の「こころの深掘り」で、どれか1つの課題の気づきを保存すると始められます。</p>
          <button
            type="button"
            className="mandala-modal-btn"
            onClick={() => router.push(`${stepUrl(4, 'worksheet')}&phase=deepdive`)}
          >
            Step4 に戻る
          </button>
        </section>
      </div>
    );
  }

  if (!s5.layersReady) {
    return (
      <div className="seven-steps-worksheet seven-steps-worksheet--step07">
        <section className="step04-theme-note step05-locked" role="status">
          <p>Step7 は、Step5 で持ち方・なし方・あり方の紐づけまで進むと始められます。</p>
          <button
            type="button"
            className="mandala-modal-btn"
            onClick={() => router.push(`${stepUrl(5, 'worksheet')}&phase=summary`)}
          >
            Step5 に戻る
          </button>
        </section>
      </div>
    );
  }

  const accessUi = access ? (
    <>
      <AccessNotice
        access={access}
        noticeSeen={accessHook.state?.step05NoticeSeenAt != null}
        onNoticeSeen={accessHook.markNoticeSeen}
        onSubscribe={() => setSubscribeOpen(true)}
        includeIntro={false}
      />
      {subscribeOpen ? (
        <SubscribeModal
          onClose={() => setSubscribeOpen(false)}
          onConfirm={() => {
            accessHook.subscribe();
            setSubscribeOpen(false);
          }}
        />
      ) : null}
    </>
  ) : null;

  if (!theme) {
    return (
      <div className="seven-steps-worksheet seven-steps-worksheet--step07">
        {readOnly ? accessUi : <p className="seven-steps-worksheet-hint">準備しています...</p>}
      </div>
    );
  }

  if (!entryOk) {
    return (
      <div className="seven-steps-worksheet seven-steps-worksheet--step07">
        <section className="step04-theme-note step05-locked" role="status">
          <p>
            Step7 は、Step6 で、課題を1つ選び「目指す姿・行動・あり方」と「ブレーキを緩める言葉」を作ると始められます。
          </p>
          <button
            type="button"
            className="mandala-modal-btn"
            onClick={() => router.push(`${stepUrl(6, 'worksheet')}&phase=confirm`)}
          >
            Step6 に戻る
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="seven-steps-worksheet seven-steps-worksheet--step07">
      <nav className="step02-phase-nav step04-phase-nav step05-phase-nav" aria-label="Step7のプロセス">
        <ol className="step02-phase-nav-list">
          {STEP07_PHASES.map((item) => {
            const locked = !unlocked[item.id];
            const isActive = phase === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`step02-phase-nav-btn${isActive ? ' is-active' : ''}${locked ? ' is-locked' : ''}`}
                  disabled={locked}
                  aria-current={isActive ? 'step' : undefined}
                  title={
                    locked
                      ? item.id === 'declare'
                        ? '目指す姿と達成時期を入力してから進めます'
                        : '行動宣言を発行すると開きます'
                      : undefined
                  }
                  onClick={() => setPhase(item.id)}
                >
                  {item.label}
                  {done[item.id] ? <span className="step02-phase-nav-check">✓</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {accessUi}

      <div className="step04-context" aria-label="取り組み中のテーマ">
        <div className="step04-context-main">
          <span className="step04-context-label">テーマ</span>
          <span className="step04-context-name">{ctx.domainLabel}</span>
          <span className="step04-context-score">
            満足度 {ctx.score ?? '—'} → 目標 {theme.targetScore}
          </span>
          <SaveStatusBadge status={saveStatus} />
        </div>
      </div>

      <fieldset className="sp-readonly-scope" disabled={readOnly} aria-label={readOnly ? '見るだけ' : undefined}>
        {phase === 'quantify' ? (
          <Step07QuantifyPhase
            ctx={ctx}
            theme={theme}
            reasonId={reasonId}
            onChange={patch}
            onNext={() => setPhase('declare')}
          />
        ) : null}
        {phase === 'declare' && unlocked.declare ? (
          <Step07DeclarePhase
            domainLabel={ctx.domainLabel}
            theme={theme}
            reasonId={reasonId}
            onChange={patch}
            onBack={() => setPhase('quantify')}
            onPublished={() => setPhase('complete')}
          />
        ) : null}
        {phase === 'complete' && unlocked.complete ? (
          <Step07CompletePhase theme={theme} onChange={patch} onBackToDeclare={() => setPhase('declare')} />
        ) : null}
      </fieldset>
    </div>
  );
}
