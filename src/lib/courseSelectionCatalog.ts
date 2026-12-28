import { openPricingUntilLabel } from '@/lib/stripe/openPricing';

/** コース変更・選択画面の機能一覧表（外部仕様・ランディング整合） */
export type CoursePlanKey = 'free' | 'standard' | 'premium';

/** ○ / ○* / ○○ / — */
export type FeatureMark = 'yes' | 'yesFootnote' | 'yesDouble' | 'no';

export type CourseFeatureRow = {
  label: string;
  indent?: boolean;
  free: FeatureMark;
  standard: FeatureMark;
  premium: FeatureMark;
};

export const COURSE_PLAN_LABELS: Record<CoursePlanKey, string> = {
  free: 'フリー',
  standard: 'スタンダード',
  premium: 'プレミアム',
};

export const COURSE_FEATURE_SECTIONS: { heading?: string; rows: CourseFeatureRow[] }[] = [
  {
    rows: [{ label: 'ホーム画面→情報提供サービス', free: 'yesFootnote', standard: 'yes', premium: 'yes' }],
  },
  {
    rows: [{ label: '7日間スタートプログラム（開発中）', free: 'yes', standard: 'yes', premium: 'yes' }],
  },
  {
    heading: 'マネジメント日誌（気づきノート）機能',
    rows: [
      { label: '行動宣言', indent: true, free: 'no', standard: 'yes', premium: 'yes' },
      { label: '朝・晩→AIコメント', indent: true, free: 'no', standard: 'yes', premium: 'yes' },
      { label: '週→AIレポート＆AI改善提案', indent: true, free: 'no', standard: 'yes', premium: 'yes' },
      { label: '月→AIレポート＆AI改善提案', indent: true, free: 'no', standard: 'yes', premium: 'yes' },
      { label: '28日間トライアル', indent: true, free: 'no', standard: 'yes', premium: 'yes' },
    ],
  },
  {
    rows: [{ label: 'コーチ面談サービス（Zoom）', free: 'no', standard: 'no', premium: 'yes' }],
  },
  {
    heading: 'コミュニケーション機能',
    rows: [
      { label: '学び日記共有', indent: true, free: 'no', standard: 'no', premium: 'yesDouble' },
      { label: 'Q&Aメッセージボード', indent: true, free: 'no', standard: 'no', premium: 'yesDouble' },
    ],
  },
];

export function featureMarkToDisplay(mark: FeatureMark): string {
  if (mark === 'yes') return '○';
  if (mark === 'yesFootnote') return '○*';
  if (mark === 'yesDouble') return '○○';
  return '—';
}

/** 表示用定価（ランディングの打ち消し線と整合） */
export const COURSE_LIST_PRICING = {
  standard: {
    listMonthly: 1650,
  },
  premium: {
    listMonthly: 6600,
  },
} as const;

export const OPEN_PERIOD_PRICE_NOTE = `オープン期間限定価格（${openPricingUntilLabel()}まで）`;

export const DATA_RETENTION_DAYS = 90;

export const DATA_RETENTION_MSG =
  'コースを変更すると、不要になったデータは90日間保存した後、削除されます。';

/** ダウングレード時に 28日お試しを終了する旨（confirm 用） */
export const TRIAL_ENDS_ON_DOWNGRADE_MSG =
  '28日お試し期間は終了し、気づきノート（有料機能）はご利用いただけなくなります。';

export function buildFreeDowngradeConfirmMessage(trialActive: boolean): string {
  const trialNotice = trialActive ? `\n\n${TRIAL_ENDS_ON_DOWNGRADE_MSG}` : '';
  return `${DATA_RETENTION_MSG}${trialNotice}\n\nフリーコースへ変更（解約）しますか？Customer Portal で「サブスクリプションをキャンセル」を選択してください。`;
}

export function buildStandardDowngradeConfirmMessage(openPricing: boolean): string {
  const mbNotice =
    '\n\nメッセージボードの新規投稿・編集は、期間末の切替後に終了します。履歴は90日間閲覧できます。';
  const priceNotice = openPricing
    ? '\n\nオープン期間中のため、切替後もスタンダードは期間限定価格が適用されます。'
    : '';
  return `${DATA_RETENTION_MSG}${mbNotice}${priceNotice}\n\nスタンダードコースへ変更しますか？（現在の請求期間の終了後に切替）`;
}

export function buildPremiumUpgradeConfirmMessage(openPricing: boolean): string {
  const priceNotice = openPricing
    ? '\n\nオープン期間中のため、プレミアムも期間限定価格が適用されます。'
    : '';
  return `プレミアムコースへアップグレードします。差額は日割りで即時請求されます。${priceNotice}\n\nよろしいですか？`;
}
