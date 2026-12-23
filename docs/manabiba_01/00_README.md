# 人生学び場 こころ道場 - 設計書

## ファイル名の規約（層別接頭語）

| 接頭語 | 層 | 内容の目安 |
|--------|----|------------|
| `00_` | 第0層 | このフォルダの入口・索引（本ファイル） |
| `01_` | 第1層 | プロダクト（要件・UI/UX・機能一覧・ロール/サブスク） |
| `02_` | 第2層 | アーキテクチャ・デザインシステム |
| `03_` | 第3層 | データ・権限・コーチ共有・日誌×コーチ/AI |
| `04_` | 第4層 | 実装手順・決定ログ・画面別実装・個別提案 |
| `05_` | 第5層 | 歴史・ナビ/ワークフロー提案・UML（参照用） |

※ `README.md`（本ファイルの1つ上）は、GitHub 等でフォルダを開いたときの案内用です。詳細は **00_README.md** を正とします。

## 📋 ドキュメント一覧

このフォルダには、リバースエンジニアリングにより作成された設計書が含まれています。

### 主要ドキュメント

1. **[要件定義書](./01_REQUIREMENTS_SPECIFICATION.md)**
   - システムの目的と要件
   - 機能要件・非機能要件
   - ユーザーストーリー
   - データモデル
   - 技術スタック

2. **[システムアーキテクチャ設計書](./02_SYSTEM_ARCHITECTURE.md)**
   - システム構成
   - アーキテクチャパターン
   - データフロー
   - セキュリティアーキテクチャ
   - 状態管理

3. **[機能一覧](./01_FEATURE_LIST.md)**
   - 全機能の一覧
   - 実装状況
   - 優先度別集計

4. **[アファメーション設計](./04_AFFIRMATION_DESIGN.md)**（28日間トライアル・COACHPROG-005）
   - プロファイル・穴埋め・`[[slotId:n]]` Markdown・保存パス・UI（選択/作成/編集/履歴）・権限・暗号化

5. **[A-11 コーチ共有データ構造（現状案）](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md)**
   - 割当 `coach_client_assignments`、共有メタ・`coach_share_rounds` / `coach_comment_versions`、フィールド名クイックリファレンス（[04_TRIAL_28_IMPLEMENTATION_DECISIONS.md](./04_TRIAL_28_IMPLEMENTATION_DECISIONS.md) A-11 と同期）

5a. **[管理者向けコーチ割当 UI](./04_ADMIN_COACH_ASSIGNMENT_SPEC.md)**（`/admin/assignments`・紐づけ／解除・users admin read・受け入れ条件）

6. **[コミュニケーション画面 実装仕様](./04_COMMUNICATION_SCREEN_IMPLEMENTATION.md)**（`/communication`：館長から・メッセージボード、Firestore 永続化・onSnapshot）

7. **[サブスク・プロダクトスコープ](./04_SUBSCRIPTION_PRODUCT_SCOPE.md)**（フリー会員と28日お試しの分離、プラン×courseId、Q&Aダウングレード、7日間は `/start-program`（スタート）、気づきノートは `/trial_4w`（実行）、`dataRetentionEndsAt`、**§8 運用前外部仕様**、**§9 Stripe 組込みタイミング**）

7a. **[Stripe 課金仕様（確定）](./04_STRIPE_BILLING_SPEC.md)**（課金マトリクス、オープン価格 Coupon、Checkout / change-plan / Portal、**Webhook 登録・購読イベント・配信確認**、Vercel 環境変数・Firebase Admin、トラブルシュート）

7b. **[サブスク状態遷移・外部仕様（草案）](./04_SUBSCRIPTION_STATE_TRANSITIONS.md)**（定常状態一覧、遷移表1〜12、plan×`primaryCourse`、同意A案・マイページ方針）

7c. **[スタートプログラム「7つのステップ」実装仕様](./04_START_PROGRAM_SEVEN_STEPS_SPEC.md)**（`/start-program` 刷新、Step0/1、曼荼羅 WS、Firestore、Feature Flag、実装フェーズ）
7d. **[Step2 興味レーン仕様](./05_STEP02_INTEREST_LANE_SPEC.md)**（3カテゴリ入口・掘り下げ／まとめる／文にする・ダミー・localStorage）
7e. **[Step3 満足度〜取組領域仕様](./08_STEP03_SATISFACTION_SPEC.md)**（採点→レーダー→取組領域。表で候補≤N（`/settings`・1〜8・既定4）・三点で1領域。理由・ブレーキはStep4。recharts）
7f. **[Step4 こころのブレーキ探索（草案・AI前）](./09_STEP04_BRAKE_EXPLORATION_SPEC.md)**（理由→変えやすさ→Have/Do/Beタグ。AI動的質問は別紙。検討事項§9）
7g. **[Step4 こころの深掘り（まとめ以降・草案）](./10_STEP04_DEEP_DIVE_SPEC.md)**（課題＋あり方 → 場面・行動 → 気持ち・こころの声・こころの抵抗 → こころの働き仮説 → 自分の言葉。AI 3回先読み・モーダル①〜③。検討事項§11）
7h. **[Step5 前半 なりたい自分と現在の姿（草案）](./11_STEP05_DESIRED_STATE_SPEC.md)**（いま出す範囲は §12：満足度設定 → 持ち方を設定 → あり方・なし方を設定。§11 は旧範囲。§8・§10 は 2026-10-13 の草案）
7i. **[Step5 後半 いつまでに・どの程度・道のり（草案）](./12_STEP05_TIMELINE_SPEC.md)**（KGI・KPI の言葉の置き換え、段階で持つ習熟、評価の3軸と4分類、違い → 到達のしるし → いつまでに → 振れ幅 → 道のり。AI-5〜7。検討事項 D11〜D17）
7j. **[計画と気づきノートの連携（草案）](./13_PLAN_JOURNAL_INTEGRATION_SPEC.md)**（PDCA の機能分担、計画データの正本（ID・版・日付）、気づきノートの追加項目、阻害の乗り越え、遅れの把握・挽回、段階的な導入。検討事項 D18〜D25）
7k. **[スタートプログラムの保存と利用条件（草案）](./14_START_PROGRAM_SYNC_AND_ACCESS_SPEC.md)**（Firestore を正本にした端末間の共有、保存のタイミング・暗号化・食い違い、Step5 以降の 28 日無料とスタンダード申込。検討事項 D26〜D30）

8. **[Phase B — API 内部仕様（決定）](./04_PHASE_B_API_INTERNAL_DECISIONS.md)**（B1〜B5・エラー形式・認証・rules 方針）

9. **Vertex AI（トライアル気づきノート：朝・晩コメント／週レポート・週改善提案）開発者向け** — [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md)（GCP 設定・環境変数・REST 仕様・プロンプト全文 §11・トラブルシュート）

9b. **[晩「今日のこと（自由に書く）」と Ai 整理（試作）](./15_EVENING_FREE_WRITE_AI_SPEC.md)**（自由記述 200 字以上 → 1回の Ai で記入欄の下書き（外面・内面・気づき・学び・明日）＋コメント。表示は設定で切替・既定あり。原文は暗号化保存）

9c. **[管理者向け AI 利用状況](./16_ADMIN_AI_USAGE_MONITORING_SPEC.md)**（`/admin/ai-usage`。トークンと概算円。個々の記録は既定 90 日、集計は残す。管理者のみ）

9a. **[気づきノート → SNS 投稿（構想）](./04_SNS_SHARE_FROM_KIZUKI_NOTE_PROPOSAL.md)**（AI 下書き・確認画面・Facebook/X・Google フォト。個人 FB 直投稿は不可前提・Phase 案）

### 同梱ファイル一覧（層別・接頭語）

- **第0層**: [00_README.md](./00_README.md)、[README.md](./README.md)（入口案内のみ）
- **第1層**: [01_REQUIREMENTS_SPECIFICATION.md](./01_REQUIREMENTS_SPECIFICATION.md)、[01_UI_UX_DESIGN.md](./01_UI_UX_DESIGN.md)、[01_FEATURE_LIST.md](./01_FEATURE_LIST.md)、[01_ROLES_AND_SUBSCRIPTION_DESIGN.md](./01_ROLES_AND_SUBSCRIPTION_DESIGN.md)
- **第2層**: [02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md)、[02_DESIGN_SYSTEM.md](./02_DESIGN_SYSTEM.md)
- **第3層**: [03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md)、[03_A11_COACH_SHARING_SCHEMA_DRAFT.md](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md)、[03_JOURNAL_COACH_AI_PLANS_AND_CAPABILITIES.md](./03_JOURNAL_COACH_AI_PLANS_AND_CAPABILITIES.md)
- **第4層**: [04_TRIAL_28_IMPLEMENTATION_DECISIONS.md](./04_TRIAL_28_IMPLEMENTATION_DECISIONS.md)、[04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md](./04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md)、[04_IMPLEMENTATION_STEPS_HOME_AND_TRIAL.md](./04_IMPLEMENTATION_STEPS_HOME_AND_TRIAL.md)、[04_HOME_SCREEN_IMPLEMENTATION.md](./04_HOME_SCREEN_IMPLEMENTATION.md)、[04_START_PROGRAM_SEVEN_STEPS_SPEC.md](./04_START_PROGRAM_SEVEN_STEPS_SPEC.md)（**7つのステップ `/start-program` 刷新**）、[04_LEGAL_DOCUMENTS.md](./04_LEGAL_DOCUMENTS.md)（**法務・同意・条文 JSON 正本の索引**）、[04_TEST_ONBOARDING_CHECKLIST.md](./04_TEST_ONBOARDING_CHECKLIST.md)（入会・コース選択の手動テスト）、[04_COMMUNICATION_SCREEN_IMPLEMENTATION.md](./04_COMMUNICATION_SCREEN_IMPLEMENTATION.md)、[04_ADMIN_COACH_ASSIGNMENT_SPEC.md](./04_ADMIN_COACH_ASSIGNMENT_SPEC.md)（**管理者コーチ割当 UI**）、[04_SUBSCRIPTION_PRODUCT_SCOPE.md](./04_SUBSCRIPTION_PRODUCT_SCOPE.md)、[04_STRIPE_BILLING_SPEC.md](./04_STRIPE_BILLING_SPEC.md)（**Stripe 課金・Webhook 正本**）、[04_SUBSCRIPTION_STATE_TRANSITIONS.md](./04_SUBSCRIPTION_STATE_TRANSITIONS.md)（**状態遷移・定常UI（草案）**）、[04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md)、[04_SNS_SHARE_FROM_KIZUKI_NOTE_PROPOSAL.md](./04_SNS_SHARE_FROM_KIZUKI_NOTE_PROPOSAL.md)（**気づきノート→SNS 投稿・構想**）、[04_PHASE_B_API_INTERNAL_DECISIONS.md](./04_PHASE_B_API_INTERNAL_DECISIONS.md)、[04_YOUTUBE_VIDEO_IMPORT_PROPOSAL.md](./04_YOUTUBE_VIDEO_IMPORT_PROPOSAL.md)、[04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md)
- **第5層**: [05_NAVIGATION_PROPOSAL.md](./05_NAVIGATION_PROPOSAL.md)、[05_WORKFLOW_PROPOSAL.md](./05_WORKFLOW_PROPOSAL.md)、[05_USER_FLOW_UML.md](./05_USER_FLOW_UML.md)

（`prototypes/`、`paper_based_tools/` は従来どおりサブフォルダ配下。）

### ドキュメントの関係性

```
要件定義書
    ↓
システムアーキテクチャ設計書
    ↓
機能一覧
```

### 作成方法

これらのドキュメントは、既存のコードベースを分析（リバースエンジニアリング）して作成されました。

**分析対象**:
- ソースコード（`src/`）
- 型定義（`src/types/`）
- フック（`src/hooks/`）
- コンポーネント（`src/components/`）
- 既存のダイアグラム（`documents/diagrams/`）

### 使用方法

1. **要件定義書**: システムの全体像を把握
2. **システムアーキテクチャ設計書**: 技術的な詳細を理解
3. **機能一覧**: 実装済み機能を確認

### 更新履歴

| 日付 | 変更内容 |
|------|---------|
| 2026-11-10 | 気づきノート: 明日／来週／来月の行動はボタンで反映（空欄のみ）。行動宣言タブの「読んだ」で朝の実施を有効化。朝見出しを「行動宣言」に変更 |
| 2026-11-23 | 気づきノート：晩の振り返り欄を実施度3種すべてで表示。明日／来週／来月の「行動に反映」成功後は「反映済み」表示。[04_TRIAL_28](./04_TRIAL_28_IMPLEMENTATION_DECISIONS.md) §4.z・[03_FIRESTORE](./03_FIRESTORE_DATABASE_STRUCTURE.md) |
| 2026-11-16 | Step5 を「持ち方を設定」「あり方・なし方を設定」に刷新（§12）。持ち方まとめ・fit は Step6 側へ移管予定。[11_STEP05_DESIRED_STATE_SPEC.md](./11_STEP05_DESIRED_STATE_SPEC.md) |
| 2026-10-30 | Step6 ワークシートを追加。なし方・あり方の望む姿を設定し、Step2 の自分らしさ（興味・価値観・強み）と照合して、その場で修正できる |
| 2026-10-30 | Step5「目標を描く」でなし方・あり方の設定を復活。まとめは持ち方のまま。[11_STEP05_DESIRED_STATE_SPEC.md](./11_STEP05_DESIRED_STATE_SPEC.md) §11.2 |
| 2026-10-28 | Step5 を「満足度設定 → 目標を描く → 持ち方をまとめる」までに実装。実現時期は自由入力。まとめる文と時期がそろうと「私は、〔時期〕までに、」を表示。[11_STEP05_DESIRED_STATE_SPEC.md](./11_STEP05_DESIRED_STATE_SPEC.md) §11 |
| 2026-10-15 | Step5 後半（違いを見る → 到達のしるし → いつまでに → 振れ幅 → 道のり）のモックを実装。ダミー AI-5〜7、「裕子さん（後半）」のダミー。[12_STEP05_TIMELINE_SPEC.md](./12_STEP05_TIMELINE_SPEC.md) §11 |
| 2026-10-15 | [14_START_PROGRAM_SYNC_AND_ACCESS_SPEC.md](./14_START_PROGRAM_SYNC_AND_ACCESS_SPEC.md) の D26〜D30 を決定（申込なしのデータは最終ログインから 90 日で削除）。Step5 画面に利用条件（無料期間の案内・残り日数・期限後は見るだけ・申込確認）と保存状態のモックを実装 |
| 2026-10-14 | スタートプログラムの保存と利用条件の仕様草案 [14_START_PROGRAM_SYNC_AND_ACCESS_SPEC.md](./14_START_PROGRAM_SYNC_AND_ACCESS_SPEC.md) を追加（Step0〜7 を Firestore で端末間共有、Step5 以降は 28 日無料のあとスタンダード申込）。12 の D17、13 の D19・D25 を決定 |
| 2026-10-14 | Step5 後半の仕様草案 [12_STEP05_TIMELINE_SPEC.md](./12_STEP05_TIMELINE_SPEC.md) と、計画と気づきノートの連携の仕様草案 [13_PLAN_JOURNAL_INTEGRATION_SPEC.md](./13_PLAN_JOURNAL_INTEGRATION_SPEC.md) を追加 |
| 2026-10-13 | Step5 前半（なりたい自分と現在の姿）の仕様を決定し、モックを実装（5フェーズ・ダミー AI 4回・裕子さん／康太さんのダミー）。[11_STEP05_DESIRED_STATE_SPEC.md](./11_STEP05_DESIRED_STATE_SPEC.md) §8・§10 |
| 2026-10-07 | 気づきノート朝・晩に「入力中の記入日ポップアップ」（設定画面で入り切り・既定オフ）を追加。日付ナビに曜日を表示。[04_TRIAL_28_IMPLEMENTATION_DECISIONS.md](./04_TRIAL_28_IMPLEMENTATION_DECISIONS.md) §日付ナビ |
| 2026-10-06 | Step4「まとめ」を「こころの深掘り」に置き換え（モック）。[10_STEP04_DEEP_DIVE_SPEC.md](./10_STEP04_DEEP_DIVE_SPEC.md) 決定 D1〜D12・§11.1〜11.2、[09_STEP04_BRAKE_EXPLORATION_SPEC.md](./09_STEP04_BRAKE_EXPLORATION_SPEC.md) §11.1 |
| 2026-07-23 | [04_STRIPE_BILLING_SPEC.md](./04_STRIPE_BILLING_SPEC.md) を更新（Webhook 購読イベント必須・www URL・ログと配信の違い・Firebase Admin・トラブルシュート・完了画面フォールバック）。索引に 7a を追加 |
| 2026-07-03 | 晩 Aiコーチプロンプト確定・`improvement` API 改修（`reflectionText` 50字以上・出力500字上限）。[04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §11.0 |
| 2026-06-24 | [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §11.0（§4.z 改訂予定の AI 入力対照）追加。[03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.x 晩フィールド・§2.x-1 対照表を §4.z に合わせて更新 |
| 2026-06-24 | [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) を第4層に移動（旧 `docs/VERTEX_AI_TRIAL_IMPROVEMENT.md`）。§11 に全 API プロンプト全文を追加 |
| 2026-05-12 | [04_PHASE_B_API_INTERNAL_DECISIONS.md](./04_PHASE_B_API_INTERNAL_DECISIONS.md) を追加（Phase B 内部仕様）。[04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md](./04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md) に Phase B ステップ表を追記。[04_SUBSCRIPTION_PRODUCT_SCOPE.md](./04_SUBSCRIPTION_PRODUCT_SCOPE.md) に §8・§9 を追記。 |
| 2026-05-02 | トライアル Vertex：**週・月**のレポート／改善 API（`weekly-report`・`weekly-improvement`・`monthly-report`・`monthly-improvement`）、レポート入力の **150 文字下限・`無し` 埋め**、`users.weeklyAiReportWriteMode`（**3 値**）、改善提案 **500 文字**、月次改善の **特記事項（任意）** を [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §9〜§10、[03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.x-2-0・§2.x-3-0、[03_JOURNAL_COACH_AI_PLANS_AND_CAPABILITIES.md](./03_JOURNAL_COACH_AI_PLANS_AND_CAPABILITIES.md) §6、[04_TRIAL_28_IMPLEMENTATION_DECISIONS.md](./04_TRIAL_28_IMPLEMENTATION_DECISIONS.md) に反映 |
| 2026-04-10 | 設計書ファイルに層別接頭語（`00_`〜`05_`）を付与。索引は **00_README.md**、フォルダ入口は **README.md** |
| 2026-03-28 | 03_A11_COACH_SHARING_SCHEMA_DRAFT.md を主要ドキュメント一覧に追加 |
| 2026-03-02 | アファメーション設計書（04_AFFIRMATION_DESIGN.md）を主要ドキュメント一覧に追加 |
| 2024-12-27 | 初版作成（リバースエンジニアリング） |

---

**次のステップ**: これらの設計書を基に、外部仕様書の作成を進めましょう。

