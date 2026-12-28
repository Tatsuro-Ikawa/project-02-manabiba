/**
 * オープン期間限定価格（Coupon）の期間判定。
 * 既定終了: 2027-03-31 23:59:59 JST
 * 延長時は NEXT_PUBLIC_OPEN_PRICING_ENDS_AT（ISO）を更新し、Stripe Coupon も期限の長いものへ差し替える。
 * 画面に出す期限（特商法・LP・申込・コース変更）は openPricingUntilLabel() がこの日時から作る。
 */
export const DEFAULT_OPEN_PRICING_ENDS_AT = '2027-03-31T23:59:59+09:00';

export function resolveOpenPricingEndsAtMs(): number {
  const raw =
    (typeof process !== 'undefined' &&
      (process.env.NEXT_PUBLIC_OPEN_PRICING_ENDS_AT?.trim() ||
        process.env.OPEN_PRICING_ENDS_AT?.trim())) ||
    '';
  if (raw) {
    const ms = Date.parse(raw);
    if (Number.isFinite(ms)) return ms;
  }
  return Date.parse(DEFAULT_OPEN_PRICING_ENDS_AT);
}

/** 画面表示用の終了日（日本時間）。例: 2027年3月31日 */
export function openPricingUntilLabel(): string {
  const jst = new Date(resolveOpenPricingEndsAtMs() + 9 * 60 * 60 * 1000);
  return `${jst.getUTCFullYear()}年${jst.getUTCMonth() + 1}月${jst.getUTCDate()}日`;
}

/** オープン期間内なら true（初回・再申込・アップ／ダウンとも期間限定価格の対象） */
export function isOpenPricingPeriodActive(nowMs: number = Date.now()): boolean {
  return nowMs <= resolveOpenPricingEndsAtMs();
}
