'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type TextareaHTMLAttributes,
} from 'react';

export type AutosizeTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows'> & {
  minHeightPx?: number;
  maxHeightPx?: number | null;
};

/**
 * 気づきノート用テキストエリア。
 * - 入力に合わせて高さを自動拡張
 * - 右下ドラッグで縦方向に手動拡張（コミュニケーション入力と同様）
 * - 内部スクロール可（スマホでキャレット／選択が途中で止まるのを防ぐ）
 */
export function AutosizeTextarea({
  minHeightPx = 96,
  maxHeightPx = null,
  className = '',
  style,
  value,
  onChange,
  onMouseUp,
  ...props
}: AutosizeTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const userMinHeightRef = useRef(minHeightPx);
  const [heightPx, setHeightPx] = useState(minHeightPx);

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
      className={['trial-autosize-textarea', className].filter(Boolean).join(' ')}
      style={{
        ...style,
        minHeight: minHeightPx,
        height: heightPx,
        overflowY: 'auto',
        resize: 'vertical',
      }}
      value={value}
      onChange={onChange}
      onMouseUp={(e) => {
        const el = ref.current;
        if (el) {
          // 右下ドラッグで広げた高さを下限として保持（自動縮小で戻さない）
          userMinHeightRef.current = Math.max(minHeightPx, el.offsetHeight);
          setHeightPx(Math.max(heightPx, el.offsetHeight));
        }
        onMouseUp?.(e);
      }}
      {...props}
    />
  );
}
