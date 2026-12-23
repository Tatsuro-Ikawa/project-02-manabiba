/** AI 利用記録（管理者のトークン監視）— 共有の型と定数 */

export const AI_USAGE_FEATURES = [
  'evening_comment',
  'evening_free_write',
  'weekly_report',
  'weekly_improvement',
  'monthly_report',
  'monthly_improvement',
] as const;

export type AiUsageFeature = (typeof AI_USAGE_FEATURES)[number];

export const AI_USAGE_FEATURE_LABELS: Record<AiUsageFeature, string> = {
  evening_comment: '晩の Aiコーチコメント',
  evening_free_write: '晩の自由記述の整理',
  weekly_report: '週次 Aiレポート',
  weekly_improvement: '週次 Ai改善提案',
  monthly_report: '月次 Aiレポート',
  monthly_improvement: '月次 Ai改善提案',
};

export type AiUsageStatus = 'success' | 'error' | 'blocked' | 'timeout';

export const AI_USAGE_STATUS_LABELS: Record<AiUsageStatus, string> = {
  success: '成功',
  error: '失敗',
  blocked: 'ブロック',
  timeout: 'タイムアウト',
};

/** 個々の記録の保存日数。0 は削除しない */
export const AI_USAGE_RETENTION_OPTIONS = [30, 90, 180, 365, 0] as const;
export type AiUsageRetentionDays = (typeof AI_USAGE_RETENTION_OPTIONS)[number];

export type AiUsageModelPrice = {
  /** 入力 100 万トークンあたりの USD */
  inputUsdPerMillion: number;
  /** 出力（思考トークンを含む）100 万トークンあたりの USD */
  outputUsdPerMillion: number;
};

export type AiUsageSettings = {
  retentionDays: AiUsageRetentionDays;
  usdJpy: number;
  /** 1 人が 1 日に使った合計トークンがこれを超えたら強調。null は未設定 */
  dailyTokenWarn: number | null;
  /** 月の予算（円）。null は未設定 */
  monthlyBudgetYen: number | null;
  modelPrices: Record<string, AiUsageModelPrice>;
};

export const AI_USAGE_SETTINGS_DEFAULT: AiUsageSettings = {
  retentionDays: 90,
  usdJpy: 150,
  dailyTokenWarn: null,
  monthlyBudgetYen: null,
  modelPrices: {},
};

export type AiUsageTokenCounts = {
  inputTokens: number;
  outputTokens: number;
  thoughtTokens: number;
  totalTokens: number;
};

export type AiUsageTotals = AiUsageTokenCounts & {
  calls: number;
  successCalls: number;
  failedCalls: number;
  estimatedYen: number;
};

export function emptyAiUsageTotals(): AiUsageTotals {
  return {
    calls: 0,
    successCalls: 0,
    failedCalls: 0,
    inputTokens: 0,
    outputTokens: 0,
    thoughtTokens: 0,
    totalTokens: 0,
    estimatedYen: 0,
  };
}
