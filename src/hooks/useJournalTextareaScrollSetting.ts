'use client';

import { useCallback, useEffect, useState } from 'react';

/** 気づきノート入力欄のスクロール。focused = 入力中だけ枠内。always = 枠の上ならいつでも枠内 */
export type JournalTextareaScrollMode = 'focused' | 'always';

const STORAGE_KEY = 'manabiba:journal-textarea-scroll';
const CHANGED_EVENT = 'journalTextareaScrollSettingChanged';

export const JOURNAL_TEXTAREA_SCROLL_DEFAULT: JournalTextareaScrollMode = 'focused';

function readJournalTextareaScrollMode(): JournalTextareaScrollMode {
  if (typeof window === 'undefined') return JOURNAL_TEXTAREA_SCROLL_DEFAULT;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'always' ? 'always' : 'focused';
  } catch {
    return JOURNAL_TEXTAREA_SCROLL_DEFAULT;
  }
}

export function useJournalTextareaScrollSetting() {
  const [mode, setModeState] = useState<JournalTextareaScrollMode>(JOURNAL_TEXTAREA_SCROLL_DEFAULT);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setModeState(readJournalTextareaScrollMode());
    setHydrated(true);

    const reload = () => setModeState(readJournalTextareaScrollMode());
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) reload();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(CHANGED_EVENT, reload);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(CHANGED_EVENT, reload);
    };
  }, []);

  const setMode = useCallback((next: JournalTextareaScrollMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(CHANGED_EVENT));
    } catch {
      /* ignore quota */
    }
    setModeState(next);
  }, []);

  return { mode, setMode, hydrated };
}
