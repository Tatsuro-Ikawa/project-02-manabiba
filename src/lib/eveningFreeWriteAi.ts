import type { Trial4wDailyPlain } from '@/lib/firestore';

/**
 * 晩「今日のこと（自由に書く）」→ Ai 整理（記入欄の下書き＋コーチコメント）
 * 仕様の正本: docs/manabiba_01/15_EVENING_FREE_WRITE_AI_SPEC.md
 *
 * 文字数・トークンはテストで調整する前提の暫定値（従来の晩 Ai の 3 倍）。
 */

/** Ai 整理を実行できる自由記述の最小文字数（Unicode） */
export const FREE_WRITE_MIN_CHARS = 200;
/** 自由記述の受付上限（サーバ側ガード） */
export const FREE_WRITE_MAX_CHARS = 6000;

/** 各記入欄の下書き上限（従来の目安 100 字 × 3） */
export const FREE_WRITE_FIELD_MAX_CHARS = 300;
/** コーチコメントの目安（従来 400〜500 字 × 3） */
export const FREE_WRITE_COMMENT_TARGET_MIN = 1200;
export const FREE_WRITE_COMMENT_TARGET_MAX = 1500;
/** Vertex の maxOutputTokens（従来 4000 × 3） */
export const FREE_WRITE_MAX_OUTPUT_TOKENS = 12000;

export type FreeWriteFieldKey =
  | 'outer'
  | 'emotion'
  | 'thought'
  | 'action'
  | 'awareness'
  | 'learning'
  | 'tomorrow';

export type FreeWriteDraft = Record<FreeWriteFieldKey, string>;

export type FreeWriteAiResult = {
  fields: FreeWriteDraft;
  comment: string;
};

type FieldDef = {
  key: FreeWriteFieldKey;
  /** 下書きパネルの見出し */
  label: string;
  /** 内面／外面などの区分 */
  group: '外面' | '内面' | '気づき・学び' | '明日へ';
  /** 反映先（晩の既存欄） */
  target: keyof Pick<
    Trial4wDailyPlain,
    | 'eveningResultExecutionText'
    | 'eveningEmotionThoughtText'
    | 'eveningReflectionThoughtText'
    | 'eveningSpecificActionsText'
    | 'eveningBrakeWorkedText'
    | 'eveningInsightText'
    | 'eveningImprovementText'
  >;
};

export const FREE_WRITE_FIELDS: FieldDef[] = [
  { key: 'outer', label: '人・出来事・社会', group: '外面', target: 'eveningResultExecutionText' },
  { key: 'emotion', label: '感情', group: '内面', target: 'eveningEmotionThoughtText' },
  { key: 'thought', label: '思考', group: '内面', target: 'eveningReflectionThoughtText' },
  { key: 'action', label: '行動', group: '内面', target: 'eveningSpecificActionsText' },
  { key: 'awareness', label: '気づき', group: '気づき・学び', target: 'eveningBrakeWorkedText' },
  { key: 'learning', label: '学び', group: '気づき・学び', target: 'eveningInsightText' },
  { key: 'tomorrow', label: '明日に活かすこと', group: '明日へ', target: 'eveningImprovementText' },
];

export function countFreeWriteChars(text: string): number {
  return [...text].length;
}

export function emptyFreeWriteDraft(): FreeWriteDraft {
  return { outer: '', emotion: '', thought: '', action: '', awareness: '', learning: '', tomorrow: '' };
}

export function buildFreeWritePrompt(params: {
  freeText: string;
  actionReferenceText?: string | null;
  clientDisplayName?: string | null;
}): string {
  const name = params.clientDisplayName?.trim();
  const clientLabel = name ? (/さん$/.test(name) ? name : `${name}さん`) : 'あなた';
  const actionRef = params.actionReferenceText?.trim() ?? '';
  const max = FREE_WRITE_FIELD_MAX_CHARS;

  return [
    'あなたは日々の出来事から気づきを促す日本語コーチです。',
    'クライアントは質問形式ではなく、今日の出来事・感想・学びを自由に書いています。',
    'その文章を読み、(1) 気づきノートの記入欄の下書きを整理し、(2) コーチとしてのコメントを書いてください。',
    '',
    '【記入欄の整理ルール】',
    '- クライアントが書いた内容から読み取れることだけを書く。書かれていない事実・感情・出来事を作らない。',
    '- 読み取れない欄は空文字 "" にする（無理に埋めない）。',
    '- クライアントの言葉をできるだけそのまま使い、本人が書いたような一人称の文にする（「〜した」「〜と感じた」）。',
    '- outer（外面）: 人・出来事・社会に関する内容。書かれているものだけを、見出し【人】【出来事】【社会】を付けて改行で分ける（該当がない見出しは出さない）。',
    '- emotion（内面・感情）: そのときの気持ち。',
    '- thought（内面・思考）: そのとき頭に浮かんだ考え・こころの声。',
    '- action（内面・行動）: 実際にとった行動・振る舞い。',
    '- awareness（気づき）/ learning（学び）: 記載から抽出する。明示されていない場合は、記載から自然に考察できる範囲で短く書いてよいが、その場合は文頭に「（考察）」を付ける。考察もできなければ空文字。',
    '- tomorrow（明日に活かすこと）: 本人が明日について書いていればそれを整理する。書いていなければ空文字。',
    `- 各欄は ${max} 文字以内。`,
    '',
    '【コメント（comment）のルール】',
    `- 1行目に見出し【Aiコーチからのコメント】、改行して本文。合計 ${FREE_WRITE_COMMENT_TARGET_MIN}〜${FREE_WRITE_COMMENT_TARGET_MAX} 文字（Unicode）。`,
    `- 呼びかけは「${clientLabel}」。「クライアント」とは書かない。`,
    '- 最初に、今日の出来事と気持ちを受け止める（受容）。',
    '- 記入欄で空になった項目（気づき・学びなど）があれば、答えを決めつけず、問いかけの形で気づき・学びを促す。',
    '- 内面（感情・思考・行動）と外面（人・出来事・社会）のつながりに触れ、本人がまだ意識していない自分の傾向をやさしく示唆する。',
    '- 最後に「明日は、こんなことに気を付けてみましょう。」で始まる段落を置き、明日すぐ実行できる具体的な提案を1〜2件書く。',
    actionRef ? '- 【行動の参照情報】（朝の行動目標・行動内容・満足度）を、明日の提案の文脈として参照する。' : null,
    '- 否定や断定を避け、日本語のみで、文末は必ず完結した文で終える。',
    '',
    '【出力形式】',
    '次のキーを持つ JSON オブジェクトのみを出力する（前後に説明文やコードブロック記号を付けない）。',
    '{"outer":"","emotion":"","thought":"","action":"","awareness":"","learning":"","tomorrow":"","comment":""}',
    '',
    '---',
    '',
    ...(actionRef ? ['【行動の参照情報】', actionRef, ''] : []),
    '【今日の振り返り（クライアントの自由記述）】',
    params.freeText.trim(),
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

function trimToSentence(text: string, maxChars: number): string {
  const chars = [...text];
  if (chars.length <= maxChars) return text;
  const clipped = chars.slice(0, maxChars).join('');
  const marks = [...clipped.matchAll(/[。！？]/g)];
  const last = marks.length > 0 ? marks[marks.length - 1] : null;
  if (last && typeof last.index === 'number' && last.index + 1 >= Math.floor(maxChars * 0.6)) {
    return clipped.slice(0, last.index + 1);
  }
  return `${chars.slice(0, maxChars - 1).join('')}…`;
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

/** モデル応答（JSON 文字列）を検証・整形する。解釈できなければ null */
export function parseFreeWriteAiResponse(raw: string): FreeWriteAiResult | null {
  const obj = extractJsonObject(raw);
  if (!obj || typeof obj !== 'object') return null;
  const rec = obj as Record<string, unknown>;
  const fields = emptyFreeWriteDraft();
  for (const def of FREE_WRITE_FIELDS) {
    const v = rec[def.key];
    fields[def.key] = typeof v === 'string' ? trimToSentence(v.trim(), FREE_WRITE_FIELD_MAX_CHARS) : '';
  }
  const comment =
    typeof rec.comment === 'string'
      ? trimToSentence(rec.comment.trim(), FREE_WRITE_COMMENT_TARGET_MAX)
      : '';
  return { fields, comment };
}
