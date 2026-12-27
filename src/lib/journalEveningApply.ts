/** 晩の Ai 整理・明日の行動反映で使う書き込み方 */

export type JournalApplyMode = 'overwrite' | 'append' | 'skip_if_filled';

export const JOURNAL_APPLY_MODE_DEFAULT: JournalApplyMode = 'skip_if_filled';

export const JOURNAL_APPLY_MODE_OPTIONS: { id: JournalApplyMode; label: string; description: string }[] = [
  {
    id: 'overwrite',
    label: '上書き',
    description: 'すでに書いてある内容を、新しい内容で置き換えます。',
  },
  {
    id: 'append',
    label: '追加',
    description: 'すでに書いてある内容のあとに、（Ai追加）を付けて新しい内容を足します。',
  },
  {
    id: 'skip_if_filled',
    label: '記入済みなら上書きしない',
    description: 'すでに書いてある欄はそのまま残し、空いている欄だけ書きます。',
  },
];

export function parseJournalApplyMode(raw: string | null | undefined): JournalApplyMode {
  if (raw === 'overwrite' || raw === 'append' || raw === 'skip_if_filled') return raw;
  return JOURNAL_APPLY_MODE_DEFAULT;
}

/** 反映後の本文。変更しない場合は null */
export function mergeJournalApplyText(
  existing: string | null | undefined,
  incoming: string | null | undefined,
  mode: JournalApplyMode
): string | null {
  const next = (incoming ?? '').trim();
  if (!next) return null;
  const prev = (existing ?? '').trim();
  if (!prev) return next;
  if (mode === 'skip_if_filled') return null;
  if (mode === 'overwrite') return next;
  return `${prev}\n（Ai追加）\n${next}`;
}
