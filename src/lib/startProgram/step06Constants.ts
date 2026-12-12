/** Step6 — ブレーキを確認する／緩める */

import type { DeepDiveEntry } from '@/lib/startProgram/step04DeepDiveConstants';
import {
  haveItemsOfReason,
  havePlanOf,
  type Step05AcceleratorRef,
  type Step05Item,
  type Step05Theme,
} from '@/lib/startProgram/step05Constants';

export const STEP06_STORAGE_IN_THEME = true;

export const STEP06_FIELD_MAX_CHARS = 80;
export const STEP06_HEART_WORDS_MAX_CHARS = 120;
export const STEP06_AI_REFRESH_MAX = 3;

export type Step06Phase = 'confirm' | 'loosen';

export const STEP06_PHASES: { id: Step06Phase; label: string }[] = [
  { id: 'confirm', label: 'ブレーキを確認する' },
  { id: 'loosen', label: 'ブレーキを緩める' },
];

export function parseStep06Phase(raw: string | null): Step06Phase | null {
  if (raw === 'confirm' || raw === 'loosen') return raw;
  // 旧 URL
  if (raw === 'pose') return 'confirm';
  if (raw === 'self') return 'loosen';
  return null;
}

export type Step06ReasonDraft = {
  scene: string;
  possibility: string;
  impact: string;
  benefit: string;
  newFraming: string;
  newHeartWords: string;
  /** 4–9 を保存した時点の「こころの言葉」（参照変化の注意用） */
  brakeWordsSnapshot: string | null;
  /** 4–9 を保存した時点の「こころの働き」要約 */
  workingSnapshot: string | null;
};

export type Step06AiWordOption = {
  category: 'reality' | 'support' | 'action';
  label: string;
  text: string;
};

export type Step06AiWordsData = {
  framing: string;
  options: Step06AiWordOption[];
};

export type Step06State = {
  selectedReasonId: string | null;
  byReason: Record<string, Step06ReasonDraft>;
  /** Ai（ダミー）の当日実行回数 */
  aiRefreshCount: number;
  aiRefreshDateKey: string | null;
};

export function emptyStep06ReasonDraft(): Step06ReasonDraft {
  return {
    scene: '',
    possibility: '',
    impact: '',
    benefit: '',
    newFraming: '',
    newHeartWords: '',
    brakeWordsSnapshot: null,
    workingSnapshot: null,
  };
}

export function emptyStep06State(): Step06State {
  return { selectedReasonId: null, byReason: {}, aiRefreshCount: 0, aiRefreshDateKey: null };
}

export function draftOf(state: Step06State | undefined, reasonId: string): Step06ReasonDraft {
  return state?.byReason[reasonId] ?? emptyStep06ReasonDraft();
}

/** Step4 深掘り済み＝ブレーキあり */
export function hasBrake(dd: DeepDiveEntry | undefined): boolean {
  return dd?.insightSavedAt != null;
}

export function workingSummary(dd: DeepDiveEntry | undefined): string {
  if (!dd) return '';
  const hyps = dd.working.hypotheses.data ?? [];
  const close = hyps.filter((h) => {
    const r = dd.working.ratings[h.id];
    return r === 'strong' || r === 'some';
  });
  if (close.length > 0) return close.map((h) => h.title).join('／');
  return hyps[0]?.title ?? '';
}

export function ownBrakeWords(dd: DeepDiveEntry | undefined): string {
  return (dd?.working.ownWords ?? '').trim();
}

export type Step06PoseView = {
  have: Step05Item | null;
  doText: string;
  beTexts: Step05AcceleratorRef[];
};

/** 課題に紐づく目指す姿（持ち方・なし方・あり方） */
export function poseForReason(theme: Step05Theme, reasonId: string): Step06PoseView {
  const haves = haveItemsOfReason(theme, reasonId);
  const preferred =
    (theme.selectedHaveId && haves.find((h) => h.id === theme.selectedHaveId)) || haves[0] || null;
  if (!preferred) return { have: null, doText: '', beTexts: [] };
  const plan = havePlanOf(theme, preferred.id);
  const start = plan.actions.find((a) => a.id === plan.startActionId) ?? plan.actions[0] ?? null;
  const beTexts = start ? plan.acceleratorsByAction[start.id] ?? [] : [];
  return { have: preferred, doText: start?.text ?? '', beTexts };
}

export function poseReady(pose: Step06PoseView): boolean {
  return !!(pose.have?.target.trim() && pose.doText.trim() && pose.beTexts.some((b) => b.text.trim()));
}

/** 1課題ぶんの「緩める」最低要件（場面・新しい捉え方・新しい言葉） */
export function loosenDraftReady(draft: Step06ReasonDraft): boolean {
  return (
    draft.scene.trim().length > 0 &&
    draft.newFraming.trim().length > 0 &&
    draft.newHeartWords.trim().length > 0
  );
}

/** 課題1つについて、目指す姿＋緩める言葉までそろっている */
export function reasonFlowReady(
  theme: Step05Theme,
  reasonId: string,
  state: Step06State | undefined
): boolean {
  return poseReady(poseForReason(theme, reasonId)) && loosenDraftReady(draftOf(state, reasonId));
}

export function step06Progress(theme: Step05Theme | undefined, reasonIds: string[] = []) {
  const state = theme?.step06;
  const selectedReasonId = state?.selectedReasonId ?? null;
  const anyFlow = reasonIds.some((id) => theme != null && reasonFlowReady(theme, id, state));
  return {
    selectedReasonId,
    confirmReady: selectedReasonId != null,
    /** ナビ ✓：最低1課題で流れができた */
    confirmDone: anyFlow,
    loosenUnlocked: selectedReasonId != null,
    loosenDone: anyFlow,
    completed: anyFlow,
  };
}

/** 参照（こころの言葉／働き）が、下書き保存時から変わっている */
export function brakeRefChanged(
  draft: Step06ReasonDraft,
  dd: DeepDiveEntry | undefined
): boolean {
  if (!draft.scene.trim() && !draft.newFraming.trim() && !draft.newHeartWords.trim()) return false;
  const words = ownBrakeWords(dd);
  const working = workingSummary(dd);
  if (draft.brakeWordsSnapshot != null && draft.brakeWordsSnapshot !== words) return true;
  if (draft.workingSnapshot != null && draft.workingSnapshot !== working) return true;
  return false;
}

export function withReasonDraft(
  theme: Step05Theme,
  reasonId: string,
  patch: Partial<Step06ReasonDraft>
): Step05Theme {
  const step06 = theme.step06 ?? emptyStep06State();
  const prev = draftOf(step06, reasonId);
  return {
    ...theme,
    step06: {
      ...step06,
      byReason: { ...step06.byReason, [reasonId]: { ...prev, ...patch } },
    },
  };
}

export function selectStep06Reason(theme: Step05Theme, reasonId: string | null): Step05Theme {
  const step06 = theme.step06 ?? emptyStep06State();
  return { ...theme, step06: { ...step06, selectedReasonId: reasonId } };
}

/** ダミー Ai：捉え方＋3カテゴリの言葉 */
export function buildDummyStep06AiWords(input: {
  working: string;
  framing: string;
  scene: string;
  variant?: number;
}): Step06AiWordsData {
  const v = input.variant ?? 0;
  const framing =
    input.framing.trim() ||
    (v % 2 === 0
      ? '失敗から学び、立ち直る力を育てる働き'
      : '試しながら進むことを自分に許す働き');
  return {
    framing,
    options: [
      {
        category: 'reality',
        label: '現実を見る言葉',
        text:
          v % 2 === 0
            ? 'うまくいかない可能性はある。でも試さなければ、自分に合うやり方は見つからない。'
            : '完璧でなくても、小さく試せば次の一手が見えてくる。',
      },
      {
        category: 'support',
        label: '自分を支える言葉',
        text:
          v % 2 === 0
            ? '結果が思うようにいかなくても、自分の価値はそこで決まらない。'
            : '不安が出ても、それは自分を守ろうとするサインだと受け止められる。',
      },
      {
        category: 'action',
        label: '行動につなげる言葉',
        text:
          v % 2 === 0
            ? '完璧になるまで待たず、今できる一歩から始めてみよう。'
            : 'まずは身近な人に共有するところから、動き出してみよう。',
      },
    ],
  };
}
