/** Step0 言語化のウォーミングアップ */

export const STEP00_STORAGE_KEY = 'startProgram.sevenSteps.step00';

export const STEP00_LIFE_MAX_CHARS = 150;
export const STEP00_SENTENCE_MAX_CHARS = 150;
export const STEP00_EPISODE_MAX_CHARS = 200;
export const STEP00_EMOTION_MAX_CHARS = 100;
export const STEP00_WORD_MAX_CHARS = 80;

export type Step00Store = {
  lifeSelf: string;
  lifeDay: string;
  lifeScene: string;
  lifeSentence: string;
  /** 本人が一文を直したら、答えからの下書きで上書きしない */
  lifeSentenceEdited: boolean;
  movedEpisode: string;
  movedEmotion: string;
  movedWord: string;
  praiseEpisode: string;
  praiseEmotion: string;
  praiseWord: string;
  copiedToStep1: boolean;
  copiedToStep2Values: boolean;
  copiedToStep2Strength: boolean;
};

export function emptyStep00Store(): Step00Store {
  return {
    lifeSelf: '',
    lifeDay: '',
    lifeScene: '',
    lifeSentence: '',
    lifeSentenceEdited: false,
    movedEpisode: '',
    movedEmotion: '',
    movedWord: '',
    praiseEpisode: '',
    praiseEmotion: '',
    praiseWord: '',
    copiedToStep1: false,
    copiedToStep2Values: false,
    copiedToStep2Strength: false,
  };
}

export function clipStep00(text: string, max: number): string {
  const chars = [...text];
  return chars.length <= max ? text : chars.slice(0, max).join('');
}

export function countStep00Chars(text: string): number {
  return [...text].length;
}

/** 3つの答えから、中心目標用の一文の下書きを作る */
export function draftLifeSentence(store: Pick<Step00Store, 'lifeSelf' | 'lifeDay' | 'lifeScene'>): string {
  const parts = [store.lifeSelf, store.lifeDay, store.lifeScene].map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return '';
  const body = parts.join('。').replace(/。+$/, '');
  return clipStep00(`私は、${body}。`, STEP00_SENTENCE_MAX_CHARS);
}

export function step00LifeReady(store: Step00Store): boolean {
  return (
    store.lifeSelf.trim().length > 0 &&
    store.lifeDay.trim().length > 0 &&
    store.lifeScene.trim().length > 0 &&
    store.lifeSentence.trim().length > 0
  );
}

export function step00MovedReady(store: Step00Store): boolean {
  return (
    store.movedEpisode.trim().length > 0 &&
    store.movedEmotion.trim().length > 0 &&
    store.movedWord.trim().length > 0
  );
}

export function step00PraiseReady(store: Step00Store): boolean {
  return (
    store.praiseEpisode.trim().length > 0 &&
    store.praiseEmotion.trim().length > 0 &&
    store.praiseWord.trim().length > 0
  );
}

export function step00Complete(store: Step00Store): boolean {
  return step00LifeReady(store) && step00MovedReady(store) && step00PraiseReady(store);
}

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? clipStep00(v, max) : '';
}

export function readStep00Store(): Step00Store {
  const empty = emptyStep00Store();
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(STEP00_STORAGE_KEY);
    if (!raw) return empty;
    const o = JSON.parse(raw) as Partial<Step00Store>;
    return {
      lifeSelf: str(o.lifeSelf, STEP00_LIFE_MAX_CHARS),
      lifeDay: str(o.lifeDay, STEP00_LIFE_MAX_CHARS),
      lifeScene: str(o.lifeScene, STEP00_LIFE_MAX_CHARS),
      lifeSentence: str(o.lifeSentence, STEP00_SENTENCE_MAX_CHARS),
      lifeSentenceEdited: o.lifeSentenceEdited === true,
      movedEpisode: str(o.movedEpisode, STEP00_EPISODE_MAX_CHARS),
      movedEmotion: str(o.movedEmotion, STEP00_EMOTION_MAX_CHARS),
      movedWord: str(o.movedWord, STEP00_WORD_MAX_CHARS),
      praiseEpisode: str(o.praiseEpisode, STEP00_EPISODE_MAX_CHARS),
      praiseEmotion: str(o.praiseEmotion, STEP00_EMOTION_MAX_CHARS),
      praiseWord: str(o.praiseWord, STEP00_WORD_MAX_CHARS),
      copiedToStep1: o.copiedToStep1 === true,
      copiedToStep2Values: o.copiedToStep2Values === true,
      copiedToStep2Strength: o.copiedToStep2Strength === true,
    };
  } catch {
    return empty;
  }
}

export function writeStep00Store(next: Step00Store) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STEP00_STORAGE_KEY, JSON.stringify(next));
}

export function markStep00Copied(key: 'copiedToStep1' | 'copiedToStep2Values' | 'copiedToStep2Strength') {
  const cur = readStep00Store();
  if (cur[key]) return;
  writeStep00Store({ ...cur, [key]: true });
}
