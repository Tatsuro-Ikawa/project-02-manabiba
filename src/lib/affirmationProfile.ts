export type AffirmationBlock =
  | {
      type: 'text';
      text: string;
      /** 指定スロットが空のとき、プレビュー／発行本文ではこの固定文を出さない（作成画面では常に表示） */
      hideIfEmpty?: string;
    }
  | { type: 'slot'; slotId: string; maxLength: number; multiline?: boolean; rows?: number };

export interface AffirmationSectionProfile {
  heading: string;
  blocks: AffirmationBlock[];
}

export interface AffirmationProfile {
  id: string;
  name: string;
  sections: AffirmationSectionProfile[];
}

/** 穴埋め各スロットの上限（設計: 04_AFFIRMATION_DESIGN.md の入力フィールド幅） */
export const AFFIRMATION_SLOT_MAX_LENGTH = 150;

/**
 * 現段階: 指定のプロファイル 1 本のみ（将来的に選択・編集へ拡張）。
 * slotId は将来の「他プログラムからの流し込み」「ID紐づけ」に使う。
 *
 * **`type: 'text'` の `text` 内の `\n`**
 * - 作成モーダル: `<br />` で表示。先頭が `\n` のブロックは次の flex 行から始まる（`affirmation-text--row-break`）。
 * - プレビュー／発行本文: Markdown のハード改行（行末2スペース＋改行）に変換して表示。
 *
 * **`hideIfEmpty`**: 達成指標・場面が空のとき、固定文ごと本文から省略する（スタートプログラム Step7 と共通）。
 */
export const AFFIRMATION_PROFILE_V1: AffirmationProfile = {
  id: 'affirmation-01',
  name: 'アファメーション01',
  sections: [
    {
      heading: '1年後の自分（未来宣言：Have）',
      blocks: [
        { type: 'text', text: '私は、' },
        { type: 'slot', slotId: 'oneYear.byWhen', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
        { type: 'text', text: 'までに、' },
        { type: 'slot', slotId: 'oneYear.self', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
        { type: 'text', text: '状態になっている。' },
        { type: 'text', text: '\nそして、', hideIfEmpty: 'oneYear.achieved' },
        { type: 'slot', slotId: 'oneYear.achieved', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
        { type: 'text', text: 'を達成している。', hideIfEmpty: 'oneYear.achieved' },
      ],
    },
    {
      heading: '行動宣言（Do）',
      blocks: [
        { type: 'text', text: '私は、この自分を実現するために、' },
        { type: 'slot', slotId: 'do.action', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
        { type: 'text', text: '。' },
      ],
    },
    {
      heading: 'あり方の宣言（Be）',
      blocks: [
        { type: 'text', text: 'なぜなら、' },
        { type: 'slot', slotId: 'be.statement', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
      ],
    },
    {
      heading: 'こころのブレーキへの新しい捉え方',
      blocks: [
        { type: 'text', text: '私は、', hideIfEmpty: 'rebuttal.scene' },
        { type: 'slot', slotId: 'rebuttal.scene', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
        { type: 'text', text: '\n自分にこう声をかける。' },
        { type: 'slot', slotId: 'rebuttal.words', maxLength: AFFIRMATION_SLOT_MAX_LENGTH },
      ],
    },
    {
      heading: '鎖を断ち切るフレーズ（最終宣言）',
      blocks: [{ type: 'slot', slotId: 'final.declaration', maxLength: AFFIRMATION_SLOT_MAX_LENGTH }],
    },
  ],
};

/** プロファイル内の穴上限の合計 */
export function sumAffirmationSlotMaxLengths(profile: AffirmationProfile): number {
  let sum = 0;
  for (const section of profile.sections) {
    for (const block of section.blocks) {
      if (block.type === 'slot') sum += block.maxLength;
    }
  }
  return sum;
}

/** 穴の入力値からセクション本文を組み立てる（空の任意行は省略） */
export function buildAffirmationSectionText(
  section: AffirmationSectionProfile,
  slots: Record<string, string>
): string {
  const parts: string[] = [];
  for (const block of section.blocks) {
    if (block.type === 'text') {
      if (block.hideIfEmpty && !(slots[block.hideIfEmpty] ?? '').trim()) continue;
      parts.push(block.text);
    } else {
      parts.push(slots[block.slotId] ?? '');
    }
  }
  return parts.join('').replace(/^\n+/, '');
}

/** 発行本文（Markdown 平文）を組み立てる。気づきノート／Step7 共通 */
export function buildAffirmationMarkdown(
  profile: AffirmationProfile,
  slots: Record<string, string>
): string {
  return profile.sections
    .map((section) => `【${section.heading}】\n${buildAffirmationSectionText(section, slots)}`)
    .join('\n\n');
}

/**
 * 穴をすべて上限まで埋めたときの発行本文長（見出し・固定文言・区切り改行を含む）。
 * `buildAffirmationMarkdown` と同じ連結規則。
 */
export function computeAffirmationMarkdownBodyMaxLength(profile: AffirmationProfile): number {
  const full: Record<string, string> = {};
  for (const section of profile.sections) {
    for (const block of section.blocks) {
      if (block.type === 'slot') full[block.slotId] = 'x'.repeat(block.maxLength);
    }
  }
  return buildAffirmationMarkdown(profile, full).length;
}

/**
 * 発行済み本文（Markdown 平文）の上限。
 * 穴上限の合計に、見出し・固定文言分を加えた長さ（穴を満杯にしても発行できる値）。
 */
export const AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH =
  computeAffirmationMarkdownBodyMaxLength(AFFIRMATION_PROFILE_V1);
