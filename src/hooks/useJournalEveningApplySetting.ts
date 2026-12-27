'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  JOURNAL_APPLY_MODE_DEFAULT,
  parseJournalApplyMode,
  type JournalApplyMode,
} from '@/lib/journalEveningApply';

const CONFIRM_KEY = 'manabiba:journal-free-write-confirm';
const ORGANIZE_MODE_KEY = 'manabiba:journal-free-write-apply';
const TOMORROW_MODE_KEY = 'manabiba:journal-tomorrow-apply';
const CHANGED_EVENT = 'journalEveningApplySettingChanged';

export type JournalFreeWriteConfirmMode = 'confirm' | 'direct';

export const JOURNAL_FREE_WRITE_CONFIRM_DEFAULT: JournalFreeWriteConfirmMode = 'direct';

function readConfirm(): JournalFreeWriteConfirmMode {
  if (typeof window === 'undefined') return JOURNAL_FREE_WRITE_CONFIRM_DEFAULT;
  try {
    return window.localStorage.getItem(CONFIRM_KEY) === 'confirm' ? 'confirm' : 'direct';
  } catch {
    return JOURNAL_FREE_WRITE_CONFIRM_DEFAULT;
  }
}

function readMode(key: string): JournalApplyMode {
  if (typeof window === 'undefined') return JOURNAL_APPLY_MODE_DEFAULT;
  try {
    return parseJournalApplyMode(window.localStorage.getItem(key));
  } catch {
    return JOURNAL_APPLY_MODE_DEFAULT;
  }
}

function writeValue(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(CHANGED_EVENT));
  } catch {
    /* ignore quota */
  }
}

/** 晩の Ai 整理と明日の行動反映の設定（端末ごと） */
export function useJournalEveningApplySetting() {
  const [confirmMode, setConfirmModeState] = useState<JournalFreeWriteConfirmMode>(
    JOURNAL_FREE_WRITE_CONFIRM_DEFAULT
  );
  const [organizeMode, setOrganizeModeState] = useState<JournalApplyMode>(JOURNAL_APPLY_MODE_DEFAULT);
  const [tomorrowMode, setTomorrowModeState] = useState<JournalApplyMode>(JOURNAL_APPLY_MODE_DEFAULT);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const reload = () => {
      setConfirmModeState(readConfirm());
      setOrganizeModeState(readMode(ORGANIZE_MODE_KEY));
      setTomorrowModeState(readMode(TOMORROW_MODE_KEY));
    };
    reload();
    setHydrated(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === CONFIRM_KEY || e.key === ORGANIZE_MODE_KEY || e.key === TOMORROW_MODE_KEY) {
        reload();
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(CHANGED_EVENT, reload);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(CHANGED_EVENT, reload);
    };
  }, []);

  const setConfirmMode = useCallback((next: JournalFreeWriteConfirmMode) => {
    writeValue(CONFIRM_KEY, next);
    setConfirmModeState(next);
  }, []);
  const setOrganizeMode = useCallback((next: JournalApplyMode) => {
    writeValue(ORGANIZE_MODE_KEY, next);
    setOrganizeModeState(next);
  }, []);
  const setTomorrowMode = useCallback((next: JournalApplyMode) => {
    writeValue(TOMORROW_MODE_KEY, next);
    setTomorrowModeState(next);
  }, []);

  return {
    confirmMode,
    organizeMode,
    tomorrowMode,
    setConfirmMode,
    setOrganizeMode,
    setTomorrowMode,
    hydrated,
  };
}
