'use client';

import { useCallback, useEffect, useState } from 'react';

/** 気づきノート晩：「今日のこと（自由に書く）」欄を表示するか（端末ごと・既定 true） */
const STORAGE_KEY = 'manabiba:journal-free-write';
const CHANGED_EVENT = 'journalFreeWriteSettingChanged';

function readJournalFreeWrite(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function useJournalFreeWriteSetting() {
  const [enabled, setEnabledState] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setEnabledState(readJournalFreeWrite());
    setHydrated(true);

    const reload = () => setEnabledState(readJournalFreeWrite());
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

  const setEnabled = useCallback((next: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
      window.dispatchEvent(new Event(CHANGED_EVENT));
    } catch {
      /* ignore quota */
    }
    setEnabledState(next);
  }, []);

  return { enabled, setEnabled, hydrated };
}
