'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type TextareaHTMLAttributes,
} from 'react';
import { useJournalTextareaScrollSetting } from '@/hooks/useJournalTextareaScrollSetting';

export type AutosizeTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows'> & {
  minHeightPx?: number;
  maxHeightPx?: number | null;
};

/**
 * 気づきノート用テキストエリア。
 * - 入力に合わせて高さを自動拡張
 * - 右下ドラッグで縦方向に手動拡張（フォーカスの有無に依存しない）
 * - 枠内スクロールは設定で切替（既定: 入力中だけ。スマホで途中の文章を選べるようにする）
 */
export function AutosizeTextarea({
  minHeightPx = 96,
  maxHeightPx = null,
  className = '',
  style,
  value,
  onChange,
  onMouseUp,
  onFocus,
  onBlur,
  disabled,
  readOnly,
  ...props
}: AutosizeTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const userMinHeightRef = useRef(minHeightPx);
  const [heightPx, setHeightPx] = useState(minHeightPx);
  const [focused, setFocused] = useState(false);
  const { mode } = useJournalTextareaScrollSetting();

  // 閲覧専用（コーチ閲覧など）はフォーカスできないので、枠内を読めるように常にスクロール可
  const canScrollInside = mode === 'always' || focused || disabled === true || readOnly === true;

  useEffect(() => {
    userMinHeightRef.current = Math.max(userMinHeightRef.current, minHeightPx);
  }, [minHeightPx]);

  const recalc = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    const previousInlineHeight = el.style.height;
    el.style.height = 'auto';
    const contentHeight = el.scrollHeight;
    el.style.height = previousInlineHeight;

    const floor = Math.max(minHeightPx, userMinHeightRef.current);
    let next = Math.max(floor, contentHeight);
    if (maxHeightPx != null) next = Math.min(next, maxHeightPx);
    setHeightPx(next);
  }, [minHeightPx, maxHeightPx]);

  useLayoutEffect(() => {
    recalc();
  }, [value, recalc]);

  useEffect(() => {
    const fn = () => recalc();
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, [recalc]);

  return (
    <textarea
      ref={ref}
      rows={4}
      className={['trial-autosize-textarea', canScrollInside ? 'is-scrollable' : '', className]
        .filter(Boolean)
        .join(' ')}
      {...props}
      style={{
        ...style,
        minHeight: minHeightPx,
        height: heightPx,
        overflowY: canScrollInside ? 'auto' : 'hidden',
        resize: 'vertical',
      }}
      value={value}
      disabled={disabled}
      readOnly={readOnly}
      onChange={onChange}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      onMouseUp={(e) => {
        const el = ref.current;
        if (el) {
          // 右下ドラッグで広げた高さを下限として保持（自動縮小で戻さない）
          userMinHeightRef.current = Math.max(minHeightPx, el.offsetHeight);
          setHeightPx(Math.max(heightPx, el.offsetHeight));
        }
        onMouseUp?.(e);
      }}
    />
  );
}
