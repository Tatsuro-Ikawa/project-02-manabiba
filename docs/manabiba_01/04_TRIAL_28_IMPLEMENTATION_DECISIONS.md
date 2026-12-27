# 28日間 こころのトライアル プログラム — 実装前に決めること

## 📋 目的

プロトタイプ（SCREEN-004〜007）を実装に落とし込む前に、**方針・データ・UI** について決めておくべき項目を整理したチェックリストです。決まったものから実装に反映し、未決のものは「仮」で進めるか、並行して検討してください。

---

## 1. 認証・アクセス


| 番号      | 決めること              | 選択肢・メモ                                                                        | 参照                                                                               |
| ------- | ------------------ | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **1-1** | **トライアル開始時のアクセス**  | ① 未ログインでもタブ閲覧可（記録保存時のみログイン促し）／② 初回からログイン必須／③ ホームの「28日間トライアルを始める」クリック時点でログイン必須 | [04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md](./04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md) 【3】 |
| **1-2** | **未ログイン時の表示**      | 閲覧のみ（入力欄は無効 or 非表示）／ログイン促しバナー＋入力欄は表示／ログイン促しのみでタブは隠す、など                        | ROLES_AND_SUBSCRIPTION_DESIGN                                                    |
| **1-3** | **「トライアル開始」のトリガー** | ホームの「28日間トライアルを始める」クリックで開始とするか／初回ログインで自動開始とするか／別の「開始」ボタンをトライアル画面に設けるか         | サブスクの器（【4】）と連動                                                                   |


### 1.4 決定: トライアル開始フロー（ランディング + 同意ゲート）

- **ホーム（未ログイン）**: ボタン「**試してみる**」→ `GET /trial_4w/landing`
- **ランディング（/trial_4w/landing）**:
  - 2/2 の **AIコーチ** の「やってみる」のみ有効
  - **未ログイン**なら `GET /login?next=/trial_4w`（ログイン必須）
  - **ログイン済み**なら `GET /trial_4w`
- **ログイン後**: `GET /post-login?next=/trial_4w` に遷移して自動分岐
  - **同意済み**なら `next` へ
  - **未同意**なら `GET /consent?next=/trial_4w`（同意必須）
- **同意ページ（/consent）**:
  - `users/{uid}.consents` に同意情報を保存（termsVersion/privacyVersion は **日付**）
  - 保存後 `next` へ遷移

（実装: `src/app/trial_4w/landing/page.tsx`, `src/app/login/page.tsx`, `src/app/post-login/page.tsx`, `src/app/consent/page.tsx`, `src/lib/consent.ts`, `src/lib/firestore.ts:updateUserConsents`）

---

## 2. サブスク・トライアル期間


| 番号      | 決めること             | 選択肢・メモ                                            | 参照                                   |
| ------- | ----------------- | ------------------------------------------------- | ------------------------------------ |
| **2-1** | **トライアル期間の「開始日」** | ログイン日／「トライアルを始める」クリック日／初回記録入力日、のどれで 28 日を起算するか    | REQUIREMENTS 2.11（28日間無料トライアル含む）     |
| **2-2** | **期間の表示**         | 画面上で「残り○日」「○日目／28日」などを表示するか。表示する場合、どのタブに・どの粒度で出すか | UI/UX 5.10.4                         |
| **2-3** | **28日経過後の挙動**     | 閲覧のみ／入力不可＋有料誘導／一部機能制限、など。決済未実装の間の暫定仕様             | IMPLEMENTATION_STEPS_DB_AND_AUTH 【4】 |


---

## 2.1〜2.3 補足（決定）

- アファメーション作成モーダルの **閉じる操作**（フッター **[閉じる]**・**右上×**・オーバーレイ・Esc）は、従来の「キャンセル」と同様 **完全破棄** とする（未保存入力は残さない。開く前のスロットに戻す）。
- モーダル表示中にフォーカスが外れても、モーダルが閉じるまでは入力状態を保持する前提とする。
- `保存` 押下時のみ下書きを保存する。

---

## 3. データ保存先・スキーマ


| 番号      | 決めること              | 選択肢・メモ                                                                                                             | 参照                                                                                           |
| ------- | ------------------ | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| **3-1** | **保存先パス**          | 設計案: `users/{uid}/coaching-program/28day-trial/{date}`（日付キー）。採用するか、別名・別構造にするか                                      | [03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md)、[02_SYSTEM_ARCHITECTURE.md](./02_SYSTEM_ARCHITECTURE.md) §6.1 |
| **3-2** | **1日分のスキーマ（朝・晩）**  | 要件の記録観点（朝: 行動宣言・イメージング 等、夜: 今日の行動・結果・感情・ブレーキ・反論・気づき・自分への一言）を、Firestore のどのフィールド名で持つか。プロトタイプの入力項目と 1:1 対応表を作る | REQUIREMENTS 2.8.3「28日間トライアルの記録観点」、プロトタイプ SCREEN-005                                         |
| **3-3** | **アファメーション本文の保存先** | 7日間プログラム Step8（WS11）と共有するか／トライアル専用フィールドを 28day-trial の外（例: ユーザー直下 or 別サブコレクション）に持つか                                | REQUIREMENTS 2.8.3、COACHPROG-005                                                             |
| **3-4** | **週・月タブのデータ**      | 週報・月報は「その期間の日次データの集約表示」のみか／別ドキュメントに集約結果を保存するか。集約はクライアント計算か、保存時に集約するか                                               | プロトタイプ SCREEN-006, 007、PDCA 集約との関係                                                           |
| **3-5** | **PDCA との共有**      | 「28日間トライアルの記録は 2.5 PDCA とデータ構造を共有する可能性（要検討）」→ 共有するか、トライアル専用で持つか                                                    | REQUIREMENTS 2.8.3                                                                           |


---

## 4. 各タブの入力項目・UI


| 番号      | 決めること        | 選択肢・メモ                                                                        | 参照                                  |
| ------- | ------------ | ----------------------------------------------------------------------------- | ----------------------------------- |
| **4-1** | **アファメーション** | 表示のみ（編集は別画面）／同一タブで編集可。7日間プログラムで作った宣言文をここで「読む」だけか、トライアル用に別アファメーションを編集できるようにするか | プロトタイプ SCREEN-004、COACHPROG-005     |
| **4-2** | **朝・晩**      | 日付切り替え（前日・翌日）を実装するか。日付の範囲（今日のみ／過去のみ／未来は制限など）                                  | プロトタイプ SCREEN-005                   |
| **4-3** | **朝・晩の項目**   | 「した/しなかった」はラジオ or チェック、「今日の行動」等はテキストエリアでよいか。選択肢の文言を確定する                       | プロトタイプ SCREEN-005、REQUIREMENTS 記録観点 |
| **4-4** | **週**        | 表示単位（日曜始まり／月曜始まり、など）。どの週を「今週」とするか                                             | プロトタイプ SCREEN-006                   |
| **4-5** | **月**        | カレンダー表示か、一覧表示か。日次データへのリンクの有無                                                  | プロトタイプ SCREEN-007                   |


---

## 5. コーチとの共有・権限


| 番号      | 決めること              | 選択肢・メモ                                              | 参照                                         |
| ------- | ------------------ | --------------------------------------------------- | ------------------------------------------ |
| **5-1** | **共有の単位**          | タブ単位／日付単位／項目単位（例: 「今日の気づき」だけコーチと共有）のどれをサポートするか      | ROLES_AND_SUBSCRIPTION_DESIGN「自分のみ／コーチと共有」 |
| **5-2** | **共有 ON/OFF の UI** | 各入力項目に「コーチと共有」チェックを付けるか、日付ごと or タブごとのまとめ設定にするか      | 同上、画面イメージ                                  |
| **5-3** | **実装の優先度**         | まずは「自分のみ」で保存・表示を実装し、共有は後フェーズにするか、最初から共有フラグをデータに含めるか | 実装スコープ                                     |


### 5.1 A-11 アファメーション共有・コメント（現状案・2026-03-28）

アファメーションについて、**データ構造・フィールド名の現状案**を [03_A11_COACH_SHARING_SCHEMA_DRAFT.md](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md) に集約した（ルート **`coach_client_assignments`**、親メタの **`lastSharedWithCoachAt` / `lastSharedBodyFingerprint`**、サブ **`coach_share_rounds` / `coach_comment_versions`** 等）。

- **担当関係**: コーチ 1 : クライアント多。割当は **`users` 埋め込みではなく** 上記ルートコレクション。
- **アクティブテーマ**: **`users/{clientUid}.activeCoachingAffirmationId`**（1 つ）。複数アファメーションは履歴・過去テーマとして保持し、コーチコメントは文書（`affirmationId`）単位で紐づく。
- **月次クォータ（1クライアント N回/月）**: `users/{clientUid}` の `coachShareQuotaPerMonth` / `coachShareMonthKey` / `coachShareUsedThisMonth` によって判定（テーマ非依存）。月中の残り M はテーマ変更しても引き継ぎ。
- **クライアント送信**: 回数枠が残っているときに限り送信可能。フィンガープリントは同一ラウンドの短時間連打防止程度に抑制（例: 120秒）。
- **コーチコメント**: **履歴保持**（ラウンドごと＋同一ラウンド内は `coach_comment_versions` で版を追記）。

**実装フェーズ1（アファメーションのみ）**: 共有・送信・コーチ返信の最低限ルートは実装済み。次フェーズでは以下を詰める。
- [ProtoHeader](./src/components/proto/ProtoHeader.tsx) の **要対応バッジ**
- **管理者向け割当 UI** → [04_ADMIN_COACH_ASSIGNMENT_SPEC.md](./04_ADMIN_COACH_ASSIGNMENT_SPEC.md)（`/admin/assignments` **実装済み**）
- コーチパネルの **960px ブレークポイント**
- クライアントの **未読（`clientUnreadLatestCoachReply`）を開封操作で false にする UI/挙動**
- サブスク（プラン）→ `coachShareQuotaPerMonth` の同期（現状は暫定フォールバック）

### 5.2 気づきノート — 人コーチ・AI・コース（2026-04-04 確定、2026-05-02 Vertex 週月レポート・改善の仕様追記）

- **正本**: [03_JOURNAL_COACH_AI_PLANS_AND_CAPABILITIES.md](./03_JOURNAL_COACH_AI_PLANS_AND_CAPABILITIES.md)
- **共有範囲（人コーチ）**: `journal_daily` は **日ごと `sharedWithCoach` ON** かつ割当・プレミアムで本文ライブ閲覧可（週次共有とは独立・閲覧のみ）。週次・月次ドキュメントは **`sharedWithCoach` ON** かつ割当・プラン条件で read。**初期チェック**は設定（`journalCoachShareDefaultOn`）で「あり／なし」を選べる（製品既定はなし。未作成ドキュメントを開いたときのみ効く）。**行動面記号・満足度グラフ**は `journal_weekly.coachDailySummaryByDate` に同期したサマリ（§5.2.1）。サマリに `sharedWithCoach` を含め、コーチが週／月から日次本文へ遷移可能か判定する。
- **能力マトリックス**: 日次・週次・月次 ×（人コーチ: 質問／回答／共有）×（AI: 質問／回答／共有）を表で固定。**将来は各セルを boolean で拡張**し、**コース（プラン）**で切替。ルール内の動的計算（例: 担当クライアント数）は行わず、**コース ID または能力フラグ**で運用。
- **コース案**: `ai_only`（AI のみ）、`ai_plus_personal`（AI ＋ パーソナルコーチ）。詳細は上記ドキュメント §3・§4。
- **AI へのデータ提供**: **クライアントがボタン等で明示操作したとき**に限り文脈を送る前提。**詳細は AI 実装フェーズ**で決定（同書 §6）。

### 5.2.1 コーチ向け日次サマリ（`coachDailySummaryByDate`・2026-07-06 確定）

週次「コーチと共有」ON に連動し、**日次本文を渡さず**行動記号・満足度だけコーチに見せる。

| 項目 | 内容 |
|------|------|
| **保存先** | `users/{uid}/journal_weekly/{weekStartKey}.coachDailySummaryByDate`（平文・暗号化しない） |
| **1 日分の形** | `{ morningSym, morningCls, eveningSym, eveningCls, eveningSatisfaction, sharedWithCoach? }`（`dateKey` をキー。`sharedWithCoach` は日次本文共有可否） |
| **同期タイミング** | (1) 日次保存時（`saveTrial4wDailyPlain` 後に当該日を更新）(2) 週次「コーチと共有」ON 時に当該週 7 日分をバックフィル |
| **記号の正本** | `src/lib/trialDailyWeekSymbols.ts`（クライアント UI と同一ロジックを `buildCoachDailySummaryEntry` で適用） |
| **コーチ UI（週）** | 行動面 7 日グリッド・成果面満足度グラフをサマリから表示。記号クリックで朝・晩へ遷移可（本文は日次 `sharedWithCoach` ON の日のみ。朝・晩タブ内でも日付ナビで移動可） |
| **コーチ UI（月）** | 月間カレンダー記号は **週次 `sharedWithCoach` ON** の各週サマリを `dateKey` でマージして表示。日次共有 ON の日は同様に遷移可 |
| **実装** | `src/lib/journalCoachDailySummary.ts`、`syncCoachDailySummaryForDate` / `backfillCoachDailySummaryForWeek`（`firestore.ts`） |

### 5.2.2 日次（朝・晩）本文のコーチ共有（2026-07-31 確定）

| 項目 | 内容 |
|------|------|
| **単位** | 日ごと ON/OFF（`journal_daily/{dateKey}.sharedWithCoach`）。週次共有に日次本文は含めない |
| **閲覧** | ON 中はライブ（送信／スナップショットなし）。フィールドはすべて（暗号化テキスト・チェック・満足度・AIコメント含む） |
| **コメント** | なし（閲覧のみ） |
| **権限** | プレミアム（`coachComments`）＋ active 割当 |
| **デフォルト** | OFF。コミュニケーションで合意のうえ必要な日だけ ON |
| **UI** | クライアント: 見出し右「コーチと共有」。コーチ: 朝・晩タブ閲覧＋週／月記号から遷移 |

---

## 4.x 決定: 朝・晩（日次記録）スキーマ（SCREEN-005 準拠）

**正本**: プロトタイプ `SCREEN-005` を外部仕様の正としつつ、一部文言は現段階で更新する（UI 上で表示名・補足文を調整）。

### 保存先

- `users/{uid}/journal_daily/{dateKey}`（`dateKey = YYYY-MM-DD`、`tz = Asia/Tokyo`）。週次は `users/{uid}/journal_weekly/{weekStartKey}`。
- 1日=1ドキュメント（朝・晩を同居）

### 朝（morning）

- **行動宣言（実施）**: `morningAffirmationDeclaration: 'done'|null`（画面は「行動宣言を実施した」ボタン。未実施は `null`）。行動宣言タブ／朝タブのどちらかで押すと、同日の `morningActionDeclarationRead: true` も合わせて記録する
- **今日の行動（統合欄）**: `morningTodayActionTextEncrypted: string|null`（目標・行動内容の分割欄と併存し得る）
- **今日の行動 — 目標**: `morningActionGoalTextEncrypted: string|null`
- **今日の行動 — 行動内容**: `morningActionContentTextEncrypted: string|null`
- **今日の行動のイメージング**: `morningImagingDone: boolean|null`

### 晩（evening）

- **今日の行動内容（目標）の実行**: `eveningExecution: 'done'|'partial'|'none'|null`
- **具体的な行動内容／振り返り**: `eveningSpecificActionsTextEncrypted: string|null`（**詳細のみ**。`eveningExecution` が `done`/`partial`/`none` のいずれかで表示。ラベルは done/partial＝「どのように行動できましたか？」、none＝「あまりできなかった振り返りは？」）
- **行動の成果への振り返り**: `eveningResultTextEncrypted: string|null`
- **行動の実行状況の補足**: `eveningResultExecutionTextEncrypted: string|null`
- **目標に対する進捗・結果**: `eveningResultGoalProgressTextEncrypted: string|null`
- **満足度**: `eveningSatisfaction: number|null`（0〜10）
- **行動時の感情・思考**: `eveningEmotionThoughtTextEncrypted: string|null`
- **こころのブレーキの作動**: `eveningBrake: 'yes'|'partial'|'no'|null`
- **反論可否の選択**: `eveningBrakeRebuttalChoice: 'done'|'partial'|'none'|null`（ブレーキ作動時）
- **ブレーキ・反論の記述**: `eveningBrakeWorkedTextEncrypted` / `eveningBrakeRebuttedTextEncrypted` / `eveningBrakeWordsTextEncrypted: string|null`（UI ラベルに準拠。旧単一欄は `eveningRebuttalTextEncrypted` で互換）
- **今日の気づき・感動・学びと課題**: `eveningInsightTextEncrypted: string|null`
- **明日への改善点**: `eveningImprovementTextEncrypted: string|null`
- **Aiコーチからのコメント**（Vertex 生成・任意保存）: `eveningAiSuggestionTextEncrypted: string|null`、**同日の生成回数**: `eveningAiSuggestionRunCount: number|null`（UI は同日 2 回まで。「Aiで整理する」の `eveningFreeWriteAiRunCount` とは別。API 仕様は [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md)）
- **他に残しておきたいこと**（旧ラベル: 今日の自分へのねぎらいの一言）: `eveningMessageToSelfTextEncrypted: string|null`
- **今日の振り返りを踏まえた あすの行動内容（目標）**: `eveningTomorrowActionSeedTextEncrypted: string|null`
- **明日の目標・行動内容・イメージング**: `eveningTomorrowGoalTextEncrypted` / `eveningTomorrowActionContentTextEncrypted` / `eveningTomorrowImagingDone`
  - 「明日の行動に反映」ボタンで、翌日の朝の行動欄へ `eveningTomorrowActionSeedText` / `eveningTomorrowActionContentText` を同時に書く（書き込み方は設定。既定は記入済みなら上書きしない。追加では `（Ai追加）`。保存時の自動コピーはしない）
  - 反映成功時は `eveningTomorrowReflectedAt`（平文・ms）を記録し、ボタンを「反映済み」表示。明日の目標／内容を編集すると解除。既に翌朝へ入力があり写せなかった場合は「反映済み」にしない

### 週（weekly）

- **保存先**: `users/{uid}/journal_weekly/{weekStartKey}`（`weekStartKey` は週の開始日 `YYYY-MM-DD`、JST 基準）。
- **Aiレポート作成**（Vertex・4観点 JSON）: API の `reports.actionAspect` / `outcomeAspect` / `psychologyAspect` / `insightGrowth` を、それぞれ **`weeklyActionReviewText`** / **`weeklyOutcomeReviewText`** / **`weeklyPsychologyText`** / **`insightAndLearningText`** に書き込む。反映はユーザープロファイルの **`weeklyAiReportWriteMode`**（`append`／`overwrite`／`skip_if_nonempty`＝既存入力がある欄は変更しない）。**インプット**は当週の日次（朝・晩）を **`無し` 埋め**で連結し、**合計 150 文字以上**（実装: `buildWeeklyAiReportInputFromDailies`）。**同日の成功回数のみ** `weeklyAiReportRunCount` / `weeklyAiReportRunDateKey`（1 日 3 回まで。朝・晩の回数とは独立）。API: `POST /api/ai/weekly-report`。
- **Ai改善提案**（Vertex・プレーンテキスト、**詳細**表示モード時のみ UI 表示）: 確定後は `aiImprovementSuggestionText`（暗号化版あり）。**同日の成功回数のみ** `weeklyAiImprovementRunCount` / `weeklyAiImprovementRunDateKey`（1 日 3 回まで）は **API 成功時点**で更新（プレビュー表示の有無に関わらず）。本文はプレビューから「Ai改善提案に保存」で反映。API: `POST /api/ai/weekly-improvement`。入力は週報参照項目を固定順連結（**本文合計 50 文字以上・空欄可**）。**生成本文は 100〜500 文字**目安（サーバ上限 500）。トークンは JSON のみ返し、Firestore 保存本文には含めない（プレビュー時のみ UI で文末表示）。
- スキーマの正本: [03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.x-2 / §2.x-2-0 / §2.x-2-1。Vertex 詳細: [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §9。

### 月（monthly）

- **保存先**: `users/{uid}/journal_monthly/{monthKey}`（`monthKey = YYYY-MM`、JST）。
- **Aiレポート作成**（Vertex・4観点 JSON）: 応答 4 キーを **`monthlyActionReviewText`** / **`monthlyOutcomeReviewText`** / **`monthlyPsychologyText`** / **`insightAndLearningText`** に反映。反映モードは週次と同じ **`weeklyAiReportWriteMode`**。**インプット**は暦月内に週開始日が入る各週の **週報**を連結（欠損は `無し`、**合計 150 文字以上**）。**同日の成功回数のみ** `monthlyAiReportRunCount` / `monthlyAiReportRunDateKey`（1 日 3 回）。API: `POST /api/ai/monthly-report`。
- **Ai改善提案**: `aiImprovementSuggestionText` へ保存（プレビューから確定）。カウンタ `monthlyAiImprovementRunCount` / `monthlyAiImprovementRunDateKey`（1 日 3 回・成功時のみ）。入力は月報参照項目固定順（**本文合計 50 文字以上・空欄可**。特記事項は任意だが入力があれば合計に含む）。**生成本文 100〜500 文字**目安。API: `POST /api/ai/monthly-improvement`。Vertex 詳細: [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §10。
- スキーマの正本: [03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.x-3 / §2.x-3-0。

### 日付ナビ（前日/翌日）

- 「今日」基準では制限しない（週・月から任意日付を開き、前後日を見て修正できることを重視）

### 入力中の記入日ポップアップ（2026-10-07）

過去日の記録を入力しているときに、どの日の入力かを確認できるようにする。

| 項目 | 内容 |
|------|------|
| **対象** | 朝・晩タブ（`TrialMorningEvening`）。コーチ閲覧（編集不可）では表示しない |
| **表示条件** | テキスト入力欄・満足度（数値）にフォーカスしている間のみ。フォーカスが外れると消える |
| **表示内容** | 記入中の日（`dateKey`。実日付の「今日」ではない）を `yyyy/mm/dd(曜)` で表示（例: `2026/10/05(月)`）。`formatDateKeySlashWeekdayJa`（`src/lib/journalWeek.ts`） |
| **表示位置** | 画面右上（ヘッダー直下）に固定・小さく表示。スクロールやソフトキーボード表示中も見える |
| **入り切り** | 設定画面「入力中の日付表示」。**既定は表示しない**。localStorage `manabiba:journal-date-popup`（`on`/`off`・端末ごと）。`useJournalDatePopupSetting` |

日付ナビのラベルは曜日付き（例: `10月6日（火）`）。

---

## 4.y 決定: 入力表示レベル（簡易・普通・詳細）

気づきノート（`/trial_4w`）の **朝・晩・週・月** タブで、入力欄の表示量を **3 段階**で切り替える。**本節が表示可否の正本**。フィールド名・保存先は §4.x および [03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.x を参照。

### 概要

| 項目 | 内容 |
|------|------|
| **区分** | **簡易**（`simple`）／**普通**（`normal`）／**詳細**（`detailed`） |
| **初期値** | **普通**（未設定・不正値も `normal` にフォールバック） |
| **切替 UI** | `/trial_4w` メニューバー右のラジオ（`JournalDetailLevelSwitch`） |
| **デフォルト設定** | `/settings` でデフォルトを保存（旧 `/trial_4w/settings` はリダイレクト）。画面上部ラジオと同期 |
| **永続化（現行）** | ブラウザ `localStorage`（`manabiba:journal-detail-level` / `…-default`）。**Firestore には未保存** |
| **実装** | 表示判定: `src/lib/journalDetailLevel.ts`。状態: `JournalDetailLevelContext` |

**設計意図**

- **簡易**: 毎日の最低限（目標・実行・満足度・気づき・明日の目標など）に絞り、習慣化のハードルを下げる。晩の Aiコーチは簡易でも利用可。
- **普通**: ワークシート相当の標準入力。AI レポート作成（週・月）や晩の Aiコーチコメントも利用可。
- **詳細**: 深掘り欄・ブレーキの記述・指標・Ai改善提案（週・月）など上級者向け。

**非表示でもデータは保持**: 表示レベルを下げても、既に Firestore に保存済みの値は**削除しない**。非表示中は UI から編集できないだけ。

### 表の見方

| 記号 | 意味 |
|------|------|
| **●** | そのレベルで表示 |
| **—** | 非表示 |
| **△** | 表示するが、**直前の選択肢**（例: 実行状況が「できた／一部できた」）に依存 |

「補足」＝各ブロック上の `InfoDetails`（クリックで開く説明文）。**普通以上**で表示。

---

### 朝・晩タブ（SCREEN-005）

#### 朝

| UI 項目 | Firestore フィールド（代表） | 簡易 | 普通 | 詳細 |
|---------|------------------------------|:----:|:----:|:----:|
| 行動宣言（実施） | `morningAffirmationDeclaration` | ● | ● | ● |
| 行動宣言を読んだ（当日） | `morningActionDeclarationRead` | ● | ● | ● |
| 今日の行動 — 補足 | — | — | ● | ● |
| 今日の行動 — 行動目標 | `morningTodayActionText` 等 | ● | ● | ● |
| 今日の行動 — 行動内容（どのように） | `morningActionContentText` | — | ● | ● |
| 今日の行動のイメージング — 補足 | — | — | ● | ● |
| 今日の行動のイメージング（実施） | `morningImagingDone` | — | ● | ● |

#### 晩

| UI 項目 | Firestore フィールド（代表） | 簡易 | 普通 | 詳細 |
|---------|------------------------------|:----:|:----:|:----:|
| 行動の実行状況（できた／一部／できなかった） | `eveningExecution` | ● | ● | ● |
| 具体的な行動内容 | `eveningSpecificActionsText` | — | △ | △ |
| 行動の結果 — 補足 | — | — | ● | ● |
| どのように行いどの程度できたか | `eveningResultText` | — | — | ● |
| 目標・指標に対しどの程度近づけたか | `eveningResultGoalProgressText` | — | — | ● |
| 満足度（0〜10） | `eveningSatisfaction` | ● | ● | ● |
| 行動時の感情・思考 | `eveningEmotionThoughtText` | — | ● | ● |
| こころのブレーキ（働いた／一部／働かなかった） | `eveningBrake` | ● | ● | ● |
| どんなブレーキだったか | `eveningBrakeWorkedText` | — | — | △ |
| 反論できたか | `eveningBrakeRebuttalChoice` | — | △ | △ |
| どんな反論の言葉を使ったか | `eveningBrakeWordsText` | — | — | △ |
| 今日の気づき・感動・学びと課題 | `eveningInsightText` | ● | ● | ● |
| 明日への改善点 | `eveningImprovementText` | — | ● | ● |
| Aiコーチからのコメント（生成・保存） | `eveningAiSuggestionText` 等 | ● | ● | ● |
| 明日の行動 — 目標 | `eveningTomorrowActionSeedText` 等 | ● | ● | ● |
| 明日の行動 — 行動内容（具体的に） | `eveningTomorrowActionContentText` | — | ● | ● |
| 明日の行動のイメージング（実施） | `eveningTomorrowImagingDone` | — | — | ● |
| 他に残しておきたいこと | `eveningMessageToSelfText` | — | — | ● |

**簡易時の案内文**（「明日の行動」見出し下）: 「簡易表示では目標を一文で十分です。気づき・学びを入力すると Aiコーチも利用できます。」

**AI 連携**: 晩の **Aiコーチからのコメント**は **簡易・普通・詳細**で利用可（`journalShowEveningAiCoach`）。API: [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §4。

---

### 週タブ（SCREEN-006）

| UI 項目 | Firestore フィールド（代表） | 簡易 | 普通 | 詳細 |
|---------|------------------------------|:----:|:----:|:----:|
| 今週の行動 — 行動目標 | `thisWeekActionGoalText` | ● | ● | ● |
| 今週の行動 — 行動内容（どのように） | `thisWeekActionContentText` | — | ● | ● |
| Aiレポート作成（ボタン・説明） | `weeklyAiReportRunCount` 等 | — | ● | ● |
| 行動面 — 7日グリッド（朝・晩記号） | クライアント: 日次 `journal_daily` から算出。コーチ: `coachDailySummaryByDate`（§5.2.1） | ● | ● | ● |
| 行動面 — 行動の振り返り | `weeklyActionReviewText` | — | ● | ● |
| 成果面 — 満足度平均・折れ線チャート | クライアント: 日次から集計。コーチ: `coachDailySummaryByDate.eveningSatisfaction` | ● | ● | ● |
| 成果面 — 成果への振り返り | `weeklyOutcomeReviewText` | — | ● | ● |
| 成果面 — 指標の達成度 | `weeklyMetricAchievementText` | — | — | ● |
| 心理面 — 行動時の思考・感情の変化 | `weeklyPsychologyText` | ● | ● | ● |
| 気づき・学び・成長 | `insightAndLearningText` | ● | ● | ● |
| 課題と原因の深掘り | `weeklyIssueRootCauseText` | — | — | ● |
| 来週への改善点 | `nextWeekImprovementText` | — | ● | ● |
| 来週への改善点 — Ai改善提案 | `aiImprovementSuggestionText` 等 | — | — | ● |
| 他に残しておきたいこと | `weeklySelfPraiseText` | — | — | ● |
| 来週の行動 — 目標 | `nextWeekGoalText` | ● | ● | ● |
| 来週の行動 — 行動内容（具体的に） | `nextWeekActionContentText` | — | ● | ● |

**UI 並び（週タブ・下段）**: …来週への改善点（＋詳細時 Ai改善提案）→ **他に残しておきたいこと** → **来週の行動**。フィールド名 `weeklySelfPraiseText` は互換のため変更しない。

**コーチ閲覧（`/trial_4w?coachClient=…`）**: 週次 `sharedWithCoach` ON の週について、行動面グリッド・満足度グラフは `coachDailySummaryByDate` から表示（§5.2.1）。週次本文・日次本文は編集不可。

**AI 連携**: **Ai改善提案**は **詳細のみ** UI 表示。API: [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §9。

---

### 月タブ（SCREEN-007）

| UI 項目 | Firestore フィールド（代表） | 簡易 | 普通 | 詳細 |
|---------|------------------------------|:----:|:----:|:----:|
| 今月の行動 — 行動目標 | `thisMonthActionGoalText` | ● | ● | ● |
| 今月の行動 — 行動内容（どのように） | `thisMonthActionContentText` | — | ● | ● |
| Aiレポート作成 | `monthlyAiReportRunCount` 等 | — | ● | ● |
| 行動面 — 月間カレンダーグリッド | クライアント: 日次参照。コーチ: 当月各週の `coachDailySummaryByDate`（**週次共有 ON の週のみ**） | ● | ● | ● |
| 行動面 — 行動の振り返り | `monthlyActionReviewText` | — | ● | ● |
| 成果面 — 満足度・チャート | （日次から集計） | ● | ● | ● |
| 成果面 — 成果への振り返り | `monthlyOutcomeReviewText` | — | ● | ● |
| 成果面 — 指標の達成度 | `monthlyMetricAchievementText` | — | — | ● |
| 心理面 | `monthlyPsychologyText` | ● | ● | ● |
| 気づき・学び・成長 | `insightAndLearningText` | ● | ● | ● |
| 課題と原因の深掘り | `monthlyIssueRootCauseText` | — | — | ● |
| 来月への改善点 | `nextMonthImprovementText` | — | ● | ● |
| 来月への改善点 — Ai改善提案 | `aiImprovementSuggestionText` 等 | — | — | ● |
| 来月の行動 — 目標 | `nextMonthGoalText` | ● | ● | ● |
| 来月の行動 — 行動内容（具体的に） | `nextMonthActionContentText` | — | ● | ● |
| 特記事項（その他自由欄） | `monthlySpecialNotesText` 等 | — | — | ● |

**AI 連携**: **Ai改善提案**は **詳細のみ**。API: [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) §10。

---

### 行動宣言タブ

入力表示レベルの対象外（サブメニュー・モーダルは [04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) を正とする）。

### 実装との対応

| 種別 | パス |
|------|------|
| 表示判定関数 | `src/lib/journalDetailLevel.ts`（`journalShow*`） |
| 朝・晩 UI | `src/components/trial/TrialMorningEvening.tsx` |
| 週 UI | `src/components/trial/TrialWeekly.tsx` |
| 月 UI | `src/components/trial/TrialMonthly.tsx` |
| ラジオ切替 | `src/components/trial/JournalDetailLevelSwitch.tsx` |
| 設定画面 | `src/app/settings/page.tsx`（旧 `src/app/trial_4w/settings/page.tsx` は `/settings` へリダイレクト） |

仕様変更時は **本節の表を先に更新**し、続けて `journalDetailLevel.ts` と各 `Trial*.tsx` を揃える。

**晩タブの UI・表示レベル**は **§4.z（2026-06 改訂）** で上書きする。以下の「朝・晩タブ」表の **晩** 部分は §4.z 参照。

---

## 4.z 決定: 朝・晩タブ UI 改訂（2026-06）— 晩の入力再構成

気づきノート `/trial_4w`（タブ「朝・晩」）の **晩** 入力を、モック（行動／気づき／明日の行動）に合わせて改訂する。**本節が晩タブの UI・表示レベル・AI 連携の正本**。朝は §4.y の朝表をベースに、**イメージングは普通非表示**（下記「朝の追記」）。フィールド定義の土台は §4.x・[03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.x `journal_daily`。

### 画面上部（朝・晩共通）

| 項目 | 変更後 |
|------|--------|
| メイン見出し（h2） | **朝・晩のアクション** |
| 日付行 | **日付のみ**（例: `3月10日`。「朝・晩のアクション」文言は付けない） |
| タブ名（メニューバー） | **朝・晩**（変更なし） |

### 朝のアクション

入力項目・ラベルは **現行維持**。表示レベルのみ次を適用する。

| UI 項目 | Firestore | 簡易 | 普通 | 詳細 |
|---------|-----------|:----:|:----:|:----:|
| 行動宣言（実施） | `morningAffirmationDeclaration` | ● | ● | ● |
| 行動宣言を読んだ（当日） | `morningActionDeclarationRead` | ● | ● | ● |
| 今日の行動 — 行動目標 | `morningTodayActionText` 等 | ● | ● | ● |
| 今日の行動 — 行動内容 | `morningActionContentText` | — | ● | ● |
| 今日の行動のイメージング | `morningImagingDone` | — | — | ● |

**`morningAffirmationDeclaration`**: 未チェックは **`null`**。実施 ON のとき **`done`**。既存の **`undone`** は読み取り時に未実施（`null` 相当）として扱う。新規保存では `undone` を書かない。

### 晩のアクション — セクション構成

1. **◇行動**
2. **◇気づき**
3. **◇明日の行動**

UI 見出しは **疑問形・丁寧語**で統一（モック準拠）。欄ラベルは先頭 **・**（中見出し **◇** はセクションのみ）。

### 晩 — 表示レベルとフィールド対応（正本）

| 順 | UI 見出し | Firestore（平文名） | 簡易 | 普通 | 詳細 | 備考 |
|----|----------|---------------------|:----:|:----:|:----:|------|
| | **◇行動** | | | | | |
| 1 | 行動目標に対してどのくらい実施できましたか？ | `eveningExecution` | ● | ● | ● | 値は `done`/`partial`/`none` 維持。表示ラベル: およそできた／まあまあできた／あまりできなかった |
| 1.a | どのように行動できましたか？／あまりできなかった振り返りは？ | `eveningSpecificActionsText` | — | — | ● | **詳細のみ**。`eveningExecution` が `done`/`partial`/`none` のいずれかで表示。`none` のとき後者のラベル |
| 2 | 行動の満足度を10点のうちどのくらいでしたか？ | `eveningSatisfaction` | ● | ● | ● | 0〜10 |
| | **◇気づき** | | | | | |
| 3 | 今日印象に残ったできごとは何でしたか？ | `eveningResultExecutionText` | ● | ● | ● | 旧 `eveningResultText` は UI 非表示。読取時フォールバックは現行維持可 |
| 4 | その時、どんな気持ちになりましたか？ | `eveningEmotionThoughtText` | — | ● | ● | |
| 5 | その時、どのような考えが思い浮かびましたか？ | **`eveningReflectionThoughtText`（新規）** | — | ● | ● | 暗号化: `eveningReflectionThoughtTextEncrypted` |
| 6 | そこから、なにか気づくことはありましたか？ | `eveningBrakeWorkedText` | — | ● | ● | 旧「どんなブレーキだったか」欄の流用 |
| 7 | この出来事から何を学びましたか？ | `eveningInsightText` | ● | ● | ● | |
| 8 | 今日の学びをどう明日に活かしますか？ | `eveningImprovementText` | ● | ● | ● | ◇気づき内に配置（◇明日の行動とは別） |
| 9 | Aiコーチに聞きたい事はありますか？ | **`eveningAiQuestionText`（新規）** | ● | ● | ● | 暗号化: `eveningAiQuestionTextEncrypted` |
| 10 | Aiコーチからのコメント | `eveningAiSuggestionText` | ● | ● | ● | 生成結果の保存先。表示は読取専用テキスト＋保存フロー |
| 11 | 他に残しておきたいこと | `eveningMessageToSelfText` | — | — | ● | |
| | **◇明日の行動** | | | | | |
| 12 | 明日の行動目標 | `eveningTomorrowActionSeedText` | ● | ● | ● | 「明日の行動に反映」で翌朝へ（空欄のみ・内容も同時）。成功時は「反映済み」表示（`eveningTomorrowReflectedAt`） |
| 13 | 明日の行動内容 | `eveningTomorrowActionContentText` | — | — | ● | モック表記に合わせる。編集すると反映済み表示を解除 |
| 14 | 明日の行動のイメージング（実施） | `eveningTomorrowImagingDone` | — | — | ● | |

### UI 非表示（フィールドは削除しない）

`eveningResultText`, `eveningResultGoalProgressText`, `eveningBrake`, `eveningBrakeRebuttalChoice`, `eveningBrakeRebuttedText`, `eveningBrakeWordsText`, `eveningRebuttalText`, `eveningTomorrowGoalText`（画面の目標は `eveningTomorrowActionSeedText` を正とする）

### Aiコーチ（晩）— API・UI

| 項目 | 内容 |
|------|------|
| **UI** | 項目9の入力欄の下に **「Aiコーチへ送信」** ボタン。項目10に応答表示・保存（モック準拠） |
| **リクエスト** | **A案**: `POST /api/ai/improvement` の body を `{ reflectionText, userQuestion?, actionReferenceText? }` に拡張（後方互換は実装時に判断） |
| **`reflectionText`** | 項目 **3〜8** を新ラベル順で連結（ブレーキ・反論は含めない） |
| **`userQuestion`** | 項目9。任意 |
| **`actionReferenceText`** | 朝の行動目標・行動内容と晩の満足度（参照専用・50文字下限対象外）。`buildEveningActionReferenceText` |
| **実行条件** | `reflectionText` の合計 **50 文字以上**（項目3〜8。項目9・行動参照は実行条件に含めない） |
| **1日上限** | **2 回**（`eveningAiSuggestionRunCount`／JST 同日）。「Aiで整理する」は別枠で 2 回（`eveningFreeWriteAiRunCount`）。UI に回数表示は **出さない**。超過時のみエラー |
| **プロンプト** | 確定版: [04_VERTEX_AI_TRIAL_IMPROVEMENT.md](./04_VERTEX_AI_TRIAL_IMPROVEMENT.md) **§11.0**（`buildImprovementApiPrompt`） |
| **出力形式・文字数** | 質問形式のみは **400〜500 文字**（Unicode）。その日に「Aiで整理する」を使った場合は **1200〜1500 文字**（上限 1500）。見出し＋改行＋本文。**g あり**は質問への回答 1 ブロックのみ（a〜f・行動参照は文脈）。**g なし**は学び応答・前半＋後半 |

### 週次・月次・ホーム連携

| 対象 | 対応 |
|------|------|
| `buildWeeklyAiReportInputFromDailies` | **反映済み**（§11.0.3・【明日の行動】含む・空欄は `無し`） |
| `computeMorningCompletionSymbol` | 行動宣言（アファメーション）`done` と行動目標テキストの **2 要素**で判定（イメージングは **対象外**）。**両要素とも未入力**（宣言 `null` かつ行動目標が空）は **—**。`undone` は加点しない（下記「FAQ」） |
| `computeEveningExecutionSymbol` | `eveningExecution` の enum 維持のため **変更不要**（ラベルのみ変更） |

### 実装ファイル（晩改訂）

| 種別 | パス |
|------|------|
| 型・永続化 | `src/lib/firestore.ts`（`Trial4wDailyPlain` ＋ 新規2フィールド） |
| 表示レベル | `src/lib/journalDetailLevel.ts`（晩用 `journalShow*` 刷新） |
| 晩 UI | `src/components/trial/TrialMorningEvening.tsx` |
| AI API | `src/app/api/ai/improvement/route.ts` |
| 週次 AI 入力 | `src/lib/weeklyAiReportInputFromDailies.ts`（**朝・晩 UI 改訂後に実施**） |

**実装状況（2026-07-03）**: 朝・晩 UI（§4.z）、`journalDetailLevel.ts`（晩）、AI API・入力連結、週次 Aiレポート入力・朝記号（イメージング除外）は反映済み。

**追記（2026-12-21）**: ◇気づきの先頭に「今日のこと（自由に書く）」と Ai 整理を追加（設定で切替・既定は表示）。仕様は [15_EVENING_FREE_WRITE_AI_SPEC.md](./15_EVENING_FREE_WRITE_AI_SPEC.md)。

**追記（2026-12-27）**: 「Aiで整理する」は記入欄だけを書き、コメントは出さない。コメントは「Aiコーチへ送信」。回数は整理 2 回・コメント 2 回。反映の確認と書き込み方、明日の行動の書き込み方は設定。今日の振り返りを表示するときは詳細表示も選ぶ。

**追記（2026-11-23）**:
- 晩 1.a は `eveningExecution` が `none` のときも表示（ラベル「あまりできなかった振り返りは？」）。保存欄は従来どおり `eveningSpecificActionsText`。
- 「明日／来週／来月の行動に反映」成功後は「反映済み」表示（`eveningTomorrowReflectedAt` / `nextWeekReflectedAt` / `nextMonthReflectedAt`）。元の欄を編集すると解除。明日の行動の書き込み方は 2026-12-27 以降、設定の3方式（既定は記入済みなら上書きしない）。

### FAQ: `morningAffirmationDeclaration` を `null` にすると週表示が △ にならないか

**ならない（心配不要）**。週・月グリッド・ホームの朝記号は `computeMorningCompletionSymbol`（`src/lib/trialDailyWeekSymbols.ts`）で、次の **2 要素のうち何個満たしたか**で判定する（**イメージングは判別対象外**）。

1. 行動宣言 **`done`** のみ 1 点（`null` も `undone` も **0 点**）
2. 今日の行動目標テキストあり 1 点（`morningTodayActionText` または `morningActionGoalText`）

- **両要素とも未入力**（行動宣言 `null` かつ行動目標が空）→ **—**（晩の未選択と同じ）
- 合計 **0**（例: 行動宣言が `undone` のみ）→ **△**
- 合計 **1** → **〇**
- 合計 **2** → **◎**

加点（◎／〇）の観点では `undone` も `null` も「`done` ではない」点は同じ。一方、記号表示では **両要素とも未入力（`null`＋空文字）は —**、行動宣言が **`undone` のみ**（行動目標なし）は **△** となる。

**正本**: 朝・晩記号の判定仕様は本書 **§4.z「週次・月次・ホーム連携」** および上記 FAQ。実装は `src/lib/trialDailyWeekSymbols.ts`（表示: ◎／〇／△）。

---

## 6. セキュリティルール・権限


| 番号      | 決めること                        | 選択肢・メモ                                                            | 参照                                   |
| ------- | ---------------------------- | ----------------------------------------------------------------- | ------------------------------------ |
| **6-1** | **28day-trial の read/write** | 本人のみ read/write。コーチは「担当クライアント」かつ「共有 ON のデータ」のみ read など、ルール文をどう書くか | FIRESTORE_SECURITY_RULES_SETUP、ROLES |
| **6-2** | **コーチの「担当クライアント」**           | どのコレクションで「このコーチが担当する uid 一覧」を管理するか（未実装の場合はルールに将来対応をコメントで残す）       | IMPLEMENTATION_STEPS_DB_AND_AUTH 【5】 |


---

## 7. プロトタイプとの対応


| 番号      | 決めること          | 選択肢・メモ                                                         | 参照                      |
| ------- | -------------- | -------------------------------------------------------------- | ----------------------- |
| **7-1** | **準拠するプロトタイプ** | SCREEN-004〜007 の HTML を「見た目・項目」の正とするか。差分がある場合は一覧にする            | prototypes/interactive/ |
| **7-2** | **未実装のプロト機能**  | モーダル編集・日付ナビ・「した/しなかった」の送信など、プロトで JS で動かしている部分を Next でどこまで再現するか | 各 prototype_*.html      |


---

## 9. アファメーション要件（追加）

以下の 3 要件は、アファメーションの「穴埋め」「プロファイル」「他プログラム連携」「完成文の編集・履歴」に関するものです。詳細は [04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) を参照してください。

### 9.1 アファメーションのプロファイル（穴埋めテンプレート）


| 項目          | 内容                                                                                    |
| ----------- | ------------------------------------------------------------------------------------- |
| **要件**      | アファメーション入力は **穴埋め式**。穴の並び・前後の文字列は **プロファイル** で定義。将来的にユーザーがプロファイルの作成・編集・選択ができる構造にする。   |
| **構造案**     | プロファイル名（例: アファメーション01）＋ 見出し（例: 一年後の自分、行動宣言（Do））＋ 各見出しの下に「文字列」と「入力フィールド幅（文字数）」を交互に並べる。 |
| **今回のスコープ** | **指定のプロファイル 1 つのみ** を使用。プロファイルの選択・作成・編集は実装しない。                                        |


### 9.2 入力データの ID 付与と紐づけ


| 項目      | 内容                                                                                                                                                   |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **要件**  | プロファイルと、そのプロファイルから生成された **入力データ** を **ID で紐づける**。穴の値は **別プログラム（目標設定・行動策定などのステップ）** で作成し、最後にまとめる運用に対応する。                                              |
| **紐づけ** | 各入力データに ID を付与。プロファイル側の各「穴」は **slotId** で一意。入力データは「どのプロファイルのどの slotId に対応するか」を参照で持つ。複数ステップの結果を 1 つのアファメーションにまとめる際に、slotId 単位でどの入力データを埋めるか指定できるようにする。 |


### 9.3 作成したアファメーションの編集と履歴


| 項目     | 内容                                                                                                                                                                                 |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **要件** | 穴埋めで組み立てたあと、**全体** のニュアンス・つなぎ・内容を修正できるようにする。**完成した文を書式付きテキストとして出力** し、それをユーザーが利用するアファメーションとする。この段階では個別センテンスの ID 紐づけはなくし、**1 つの文書** として扱う。文書には **タイトル・ID** を付与。**バージョンアップの履歴** を残す。 |
| **流れ** | 穴埋めで組み立て → 「発行」で **Markdown 本文** に変換（テンプレは `[[slotId:最大文字数]]` 記法）→ ユーザーが完成文を直接編集 → **発行済み**の保存時のみ「履歴を残す／上書き」を選択。履歴は **発行済みのみ** 対象。                                                 |


### 9.4 確定事項一覧（データ・書式・削除・一覧・コーチ）


| 項目                  | 決定内容                                                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **データ 2.1（プロファイル）** | システム／ユーザー／ユーザー改変のプロファイルを **ID で参照**。発行後は文書のみ（プロファイルと切り離し）。                                                                                                                                       |
| **データ 2.2（保存場所）**   | `**users/{uid}/affirmations/{affirmationId}`**（サブコレクション）。下書きスロットは `**users/{uid}/affirmation_drafts/{profileId}**`（現行）。                                                                          |
| **テンプレ保管**          | **Firestore**（ルート `affirmation_profiles/{profileId}` および `users/{uid}/affirmation_profiles/...`）。将来のテンプレート編集 UI に備える。                                                                            |
| **プロファイルの正本**       | **ブロック式**（`sections` / `blocks`）。Markdown 穴あきテンプレを DB のマスタにしない。発行時に blocks から `**[[slotId:最大文字数]]` 付き Markdown を機械生成**（[04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) §1.4〜1.6、決定 2026-03-02）。 |
| **発行書式**            | **Markdown**（発行結果の保存形式）。入力穴の記法は `**[[slotId:最大文字数]]`**（例: `[[future.self:50]]`）。改行・リストは Markdown 準拠。                                                                                             |
| **削除**              | **物理削除**（サブコレクション history 含む）。確認ダイアログで不可逆を明示。                                                                                                                                                    |
| **選択一覧の列**          | **名称、状態、最終更新日、プロファイル名**（設計）。**実装（A-7・2026-03）**: プロファイル 1 本固定のため **プロファイル名列は省略**し、**アファメーション名・作成状態・最終更新** の 3 列＋操作列。 |
| **コーチ閲覧**           | **発行済みかつ共有 OK のみ** 閲覧（本文は `published/current`）。**コメントの書き込み・履歴**は A-11 で [03_A11_COACH_SHARING_SCHEMA_DRAFT.md](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md) の `coach_share_rounds` / `coach_comment_versions` を想定。画面遷移は [04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) 3.7・3.10。                                                                                                         |
| **同意ゲート**           | `/trial_4w` 前に同意必須のため、アファメーションは同意済み前提（追加依存なし）。                                                                                                                                                   |


### 9.5 アファメーション実装進捗（段階チェック）

[04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) に沿った **段階的実装** の進捗をここで管理する。ステップ完了時に **状態** と **日付・メモ** を更新する。

**凡例**: ✅ 完了 / 🔄 進行中または **設計のみ完了・実装未着手** / ⬜ 未着手 / ⏸️ 意図的に後回し  
※ **表示で可** とした項目は ✅ とし、メモに「表示・導線は当面よし」と記す（最終仕様のモーダル化・一覧 CRUD 等は後続で拡張可能）。


| 段階       | 内容（設計との対応）                                                                                                 | 状態  | メモ（完了時に追記）                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------ |
| **A-0**  | 固定プロファイル 1 本の穴埋め UI・プレビュー（プレーン）                                                                            | ✅   | `AFFIRMATION_PROFILE_V1`、`TrialAffirmation.tsx`                                                                          |
| **A-1**  | 下書きの Firestore 保存・読込（暗号化）・`affirmation_drafts` ルール                                                         | ✅   | `getAffirmationDraft` / `saveAffirmationDraft`、`firestore.rules`                                                         |
| **A-2**  | **blocks → `[[slotId:n]]` 付き Markdown 生成**ユーティリティと、スロット値埋め込みで **発行本文**を得る処理（＋テスト）                          | ✅   | **正本はブロック式**（決定 2026-03-02）。`markdownTemplate` は非正本・任意                                                                   |
| **A-3**  | `**users/{uid}/affirmations/{affirmationId}`** のスキーマ確定・Firestore CRUD（発行時に本文・メタ保存、暗号化）                     | ✅   | **案 B 採用**: 親＝メタ、`published/current`＝本文（暗号化）。編集中の未保存はメモリ。未発行の永続は `affirmation_drafts`（§3.3.1）                            |
| **A-4**  | `**affirmations` / `published` / `history` のセキュリティルール**（**本人のみ**。履歴も本人のみ）                                  | ✅   | `firestore.rules` に追加。コーチ read は A-11 で別ルール検討。デプロイ: `firebase deploy --only firestore:rules`                             |
| **A-5**  | サブメニュー骨格（**選択 / 作成 / 編集 / 履歴**）・**初期はプレビューのみ**・「前回選択」の保持（**Firestore `users/{uid}.trialAffirmationMeta`**） | ✅   | `TrialAffirmation.tsx`、`updateTrialAffirmationUiMetaFields`。`lastSubmenu` / `lastSelectedAffirmationId`。localStorage 不使用 |
| **A-6**  | **作成モーダル**：[保存]＝下書き、[発行]＝名称入力・デフォルト名、**[閉じる]／×**＝完全破棄（旧称キャンセル相当）                                           | ✅   | **2026-03**: オーバーレイモーダル＋[保存][発行][閉じる]＋右上×。発行は `publishAffirmation`（案 B）。一覧・名称重複チェック等は A-7 以降                             |
| **A-7**  | **選択**：一覧（名称・状態・最終更新・プロファイル名）、[表示]、**名称変更**（重複チェック）、**削除**（物理・確認ダイアログ）                                     | ✅   | **2026-03 本実装**：一覧・表示・行内名称変更・削除（サブコレクションごと物理削除）。UI 詳細は **§9.6 A-7 UI 決定** 参照                                                                 |
| **A-8**  | **発行済みの編集**モーダル・保存時 **「履歴を残す / 上書き」** 確認                                                                   | ✅   | **2026-03 本実装**：`validateAffirmationMarkdownBody` / `savePublishedAffirmationBody` / `AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH`（`firestore.ts`）。編集モーダル・履歴確認・`publishAffirmation` 事前バリデーションは `TrialAffirmation.tsx`。A-9 履歴一覧 UI は未着手。 |
| **A-9**  | **履歴**：発行済のみ一覧・モーダル閲覧・[戻る]（参照のみ）                                                                           | ✅   | **表示で可**：履歴タブの案内表示で当面よし。履歴一覧 UI は後続                                                                                      |
| **A-10** | **発行済み本文の Markdown 表示**（プレビュー・閲覧で共通コンポーネント）                                                                | ✅   | `**AffirmationMarkdownView`**（`react-markdown`）。`src/components/common/AffirmationMarkdownView.tsx`。トライアルプレビューで利用        |
| **A-11** | **共有メタ・割当・コーチコメント**のデータ構造は [03_A11_COACH_SHARING_SCHEMA_DRAFT.md](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md) に現状案確定。**実装・ルール・UI は未着手**。                                                      | 🔄  | 設計済み。実装時は §5.1・6-2・`firestore.ts`・コーチモード UI を同期                                       |
| **A-12** | ルート `**affirmation_profiles`** のシード／管理者編集（または当面コード定数のまま）                                                   | ⏸️  | 設計 1.3。プロトでは A-12 後回し可                                                                                                   |
| **A-13** | 他プログラムからの **入力データ ID 連携**（セクション 2）                                                                         | ⏸️  | 目標・行動ステップ連携は別エピック                                                                                                        |


**更新履歴（9.5）**


| 日付         | 内容                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------- |
| 2026-03-02 | 9.5 を新設。A-0・A-1 を ✅（現行コードベースに合わせて初期反映）                                                    |
| 2026-03-02 | **プロファイル正本をブロック式に決定**。9.4 に追記。A-2 メモ更新。A-4 のコーチ参照を A-11 に修正                               |
| 2026-03-02 | **affirmations は案 B**（親＝メタ、`published/current`＝本文）。AFFIRMATION_DESIGN §3.3.1 に編集中の保存場所を追記 |
| 2026-03-02 | **A-3・A-4 ✅**。`affirmations` / `published` / `history` は本人のみ（履歴もコーチ不可。A-11 で共有時ルールを検討）    |
| 2026-03-02 | **A-5 ✅**。`trialAffirmationMeta`（Firestore）でサブメニュー／最終選択 ID。初期プレビューのみ・localStorage 不使用     |
| 2026-03-20 | **A-6〜A-9 ✅（表示で可）**：ユーザー確認により画面・導線の見せ方は当面よし。一覧・履歴の本実装は後続                                  |
| 2026-03-02 | **§9.6 A-7 UI 決定** を追記（表示ボタンのみ・行内名称変更・削除警告・閉じる／オーバーレイ方針） |
| 2026-03-02 | **A-7 本実装**：`listUserAffirmations` / `getAffirmationPublishedMarkdown` / `updateAffirmationTitle` / `deleteAffirmationFully`（`firestore.ts`）、`TrialAffirmation` 選択タブ                                                                 |
| 2026-03-02 | **§9.7 新設**：A-8 決定項を逐次追記。**#1** 発行済み編集＝本文直接編集（スロット逆変換なし）                                                                 |
| 2026-03-02 | **§9.7 #2・#2b**：本文保存時のみ履歴／上書き確認。履歴には **暗号化した当時の title も保存**。§9.7.1 にエディター・MD・WYSIWYG 将来案を記載                                                                 |
| 2026-03-02 | **§9.7 #3a〜3e**：`history` は自動 ID・フィールド名確定・上書きは current のみ。親 **`updatedAt` は本文保存時も更新**。`encryptedLastPreviewText` は A-8 では後回し。§9.7.2 に用語説明                                                                 |
| 2026-03-02 | **§9.7 #4a〜4c**：編集モーダルの閉じる挙動・未保存確認・編集タブは発行済み ID のみ活性。**§9.7 #5a〜5b・§9.7.3**：A-9 は履歴 UI 後追い可。表示は **日時**＋**履歴件数（＝ history ドキュメント数）**                                                                 |
| 2026-03-02 | **§9.7 #6a〜6c**：本文上限（当初 1000 文字）、**空本文は保存不可**（編集で全削除保存も不可）。**§9.7.4** に「共有スナップショット」将来案を説明                                                                 |
| 2026-07-04 | **§9.7 #6a**：穴上限を **150**／本文上限を穴満杯時の完成文長（穴合計＋見出し・固定文言）に更新（`affirmationProfile.ts`） |
| 2026-08-17 | **コーチ共有初期値**（設定で日週月／アファメの2系統。未作成時のみ）。**簡易でも晩 Aiコーチ**。週・月 Ai改善提案は **本文合計 50 文字以上・空欄可**。行動目標ラベルから「1文」表記を削除 |
| 2026-07-06 | **§5.2.1**：`coachDailySummaryByDate` で記号・満足度のコーチ共有（週次 `sharedWithCoach` 連動）。**週タブ**：「ねぎらいの言葉」→「**他に残しておきたいこと**」に改称・「来週の行動」の前へ配置（`weeklySelfPraiseText` はフィールド名維持） |
| 2026-03-02 | **A-8 本実装**：発行済み本文編集モーダル、保存時履歴／上書き `confirm`、`history` 追記、親 `updatedAt` 更新、`publishAffirmation` に本文バリデーション |
| 2026-03    | **A-6 更新**：作成をモーダル化し発行（`publishAffirmation`）を接続。A-7 以降は選択一覧・名称重複など                        |
| 2026-03-20 | **A-10 ✅**：共通 `AffirmationMarkdownView` + `react-markdown`                                |
| 2026-03-28 | **A-11**：データ構造の現状案を [03_A11_COACH_SHARING_SCHEMA_DRAFT.md](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md) に集約。**§5.1** 追記。A-11 行を 🔄（設計済み・未実装）に更新                                |


### 9.6 A-7「選択」画面の UI 決定（2026-03）

**一覧の列（プロファイル 1 本固定のためプロファイル名列は省略）**

| 列 | 内容 |
|----|------|
| アファメーション名 | 発行済: 親の `title`。下書き: **（下書き・未発行）** 固定表示 |
| 作成状態 | 発行済: **発行済**。下書き: **作成中** |
| 最終更新 | 発行済: 親 `updatedAt`。下書き: `affirmation_drafts` の `updatedAt`。一覧全体を **最終更新の新しい順** にソート |
| プロファイル名 | `profileId` を表示名に解決（現状は固定プロファイル 1 本 → `AFFIRMATION_PROFILE_V1.name`） |

**操作（行クリックでは開かない）**

| 操作 | 挙動 |
|------|------|
| **行の選択** | 一覧の **行クリック**（Enter / Space 可）で選択。**背景色＋左列にチェック**（Material check）。操作ボタンは行内に置かない |
| **表示** | フッター **表示** ボタン。発行済み: `lastSelectedAffirmationId` に Firestore ID を保存し `published/current` を復号してメインに表示。下書き: メタに `draft:{profileId}` を保存し **穴埋めプレビュー**（下書きを再読込してスロット反映） |
| **名称変更** | フッター **名称変更**（発行済みのみ）。**名称変更バー**（入力＋確定／キャンセル）を表とフッターボタンの間に表示。重複チェックは `isAffirmationTitleTaken` |
| **削除** | フッター **削除**。発行済み: 確認後 `deleteAffirmationFully`。下書き: 別文言で確認後 `deleteAffirmationDraft` |
| **フッター並び** | **表示・名称変更・削除・閉じる** を同一ブロック（`閉じる` は従来どおりプレビューのみへ） |

**導線・安心感**

- **選択**タブは一覧が空でも開ける（空メッセージ＋作成への案内）。
- パネル下部に **閉じる**（**← プレビューのみ表示に戻る** と同じ `handleBackToPreviewOnly`）を置き、作成モーダルと同様 **明示的に閉じられる**ようにする。
- **作成モーダル**：オーバーレイ／×／Esc／**閉じる**＝いずれも「閉じると同等」（開く前のスロットへ復元）。**削除確認**はキャンセル＝削除しない（将来モーダル化時も同様）。

**CRUD の分担**

- **選択**＝一覧の **読取・表示・名称変更・削除**。**作成**は「作成」タブ、**編集**は「編集」タブ（A-8）。

### 9.7 A-8「発行済みの編集」決定項（逐次追記）

| # | 項目 | 決定 | 日付・メモ |
|---|------|------|------------|
| 1 | **編集の中身** | **逆変換しない**。発行済みは **本文（Markdown）を直接編集**する。穴埋めスロット UI への復元・再編集は行わない。 | 2026-03 |
| 2 | **保存時ダイアログ（履歴／上書き）** | **[保存]（本文の保存）の直前**にメッセージで確認する。「**前バージョンを履歴に残すか**」の趣旨（残す／残さず上書きのみ）。**名称変更だけ**の操作ではこのダイアログは出さない（本文保存時のみ）。 | 2026-03 |
| 2b | **履歴スナップショットに含める名称** | **含める**。`history/{id}` に **保存直前の `published/current` 相当**を残すとき、**当時の表示名（`title`）も暗号化して保存**する（`AFFIRMATION_DESIGN`・`FIRESTORE` の `encryptedTitle` 想定と整合。一覧は `affirmations/{id}` で一意、名称変更は同一 ID のメタ更新のまま）。 | 2026-03 |
| 3a | **`history/{historyId}` の ID** | **`addDoc` の自動 ID**でよい。 | 2026-03 |
| 3b | **履歴 1 件のフィールド** | **`savedAt`**、**`encryptedBody`**、**`encryptedTitle`** でよい（[03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) §2.13 と整合）。 | 2026-03 |
| 3c | **「上書き」のときの書き込み** | **`published/current` のみ `update`**（`updatedAt` 更新）。**履歴ドキュメントの事後編集・履歴からの復元 UI は行わない**（参照のみは A-9）。 | 2026-03 |
| 3d | **親ドキュメントの `updatedAt`（本文保存時）** | **必ず更新する**（理由は **§9.7.2**）。一覧の「最終更新」は親の `updatedAt` を参照しているため。 | 2026-03 |
| 3e | **親の `encryptedLastPreviewText`** | **A-8 では実装しない（後回し）**（意味は **§9.7.2**）。 | 2026-03 |
| 4a | **編集モーダル・閉じる系** | **閉じる／×／オーバーレイ／Esc**＝未保存は破棄し、**モーダルを開いた直前の本文**に戻す（§3.3.1・作成モーダルと整合）。 | 2026-03 |
| 4b | **未保存で閉じる** | **確認ダイアログを出す**（破棄の前にユーザーに確認）。 | 2026-03 |
| 4c | **編集タブの活性条件** | **`lastSelectedAffirmationId` が発行済みの Firestore ID のときのみ**編集タブを活性。**`draft:` 下書き選択中は編集不可**のまま。 | 2026-03 |
| 5a | **A-8 と A-9 の分担** | A-8 で **`history` への書き込み**まで先に実装し、**履歴タブの一覧 UI は A-9**。 | 2026-03 |
| 5b | **A-9 履歴一覧の表示項目（先行固定）** | **日時**（各版の `savedAt`、一覧の並びは **新しい順**を推奨）。**「改定回数」相当**＝当該 `affirmations/{id}` 直下の **`history` サブコレクションのドキュメント件数**（＝自動生成 `historyId` の個数＝「履歴を残す」で積んだスナップショット数）。**ランダムな `historyId` 文字列自体はユーザー向けラベルには使わない**。詳細 **§9.7.3**。 | 2026-03 |
| 6a | **本文の最大長** | **穴上限の合計＋見出し・固定文言**（穴をすべて上限まで埋めた完成文の長さ。正本: `src/lib/affirmationProfile.ts` の `AFFIRMATION_MARKDOWN_BODY_MAX_LENGTH`／各穴は `AFFIRMATION_SLOT_MAX_LENGTH`＝**150**）。**1 アファメーションの発行済み本文**＝`published/current` に保存する Markdown **平文**の上限。暗号化前でカウント。**名称 `title` は別**で、本上限の対象外）。 | 2026-07 |
| 6b | **空本文** | **保存しない**。**発行**および **編集の [保存]** とも、本文が **空または空白のみ**なら **エラー**（保存不可）。新規はテンプレート由来の固定文が入るため実質空にならない想定。**編集で全文を消して保存することは不可**。 | 2026-03 |
| 6c | **コーチ共有（A-11）との整合** | **現設計**ではコーチ閲覧は **最新の `published/current`** を読む想定のため、A-8 で本文を更新しても **論点は小さい**。「共有スナップショット」の意味は **§9.7.4**（**未採用の将来案**の説明）。 | 2026-03 |

**補足（#2）**

- **「履歴を残す」**: 保存処理の前に、現在の本文（＋上記タイトル）を `history` に 1 件追加してから `published/current` を更新する。
- **「上書きのみ」**: `history` に積まず `published/current` だけ更新する。

### 9.7.1 A-8 編集 UI・Markdown について（Q\&A）

| 質問 | 回答 |
|------|------|
| 編集はブラウザ内のテキスト編集？ | **はい**。実装は通常 **`textarea`（または同等のプレーンテキスト入力）** で Markdown 文字列を編集する想定。 |
| 表示は MD レンダラー？ | **はい**。プレビュー・発行済み閲覧と同様 **`AffirmationMarkdownView`（`react-markdown`）** でレンダリングする。 |
| 書式は Markdown を知っている人だけ？ | **現段階の A-8 ではその通り**。見出し・改行・リスト等は **Markdown 記法の入力**が前提。 |
| リッチ（WYSIWYG）エディタなら MD 不要？ | **原理的には可能**（所見編集 → 内部で MD や HTML に変換して保存する方式など）。**A-8 のスコープ外**とし、必要なら **後続フェーズ**（別チケット）で検討する。 |

### 9.7.2 Firestore の「親 `updatedAt`」と `encryptedLastPreviewText`（用語の説明）

#### 親ドキュメントの `updatedAt` を本文保存で「触る」とは？

Firestore では **2 段所**に日時があります。

| 場所 | ドキュメント | いま「最終更新」に使っている例 |
|------|----------------|-------------------------------|
| **親** | `users/{uid}/affirmations/{affirmationId}` | **`listUserAffirmations`** が読む **`updatedAt`**（選択タブ一覧の並び・「最終更新」列） |
| **本文** | `.../affirmations/{id}/published/current` | 本文の `updatedAt`（発行・本文更新のたびに更新する想定） |

**「親の `updatedAt` を触る」**＝**本文を保存したときに、親ドキュメントにも `updateDoc` で `updatedAt: serverTimestamp()` を書く**という意味です。

**なぜ必要か**

- 一覧は **親だけ**を読んでいるため、**`published/current` だけ更新**して親の `updatedAt` を古いままにすると、「本文を編集したのに **選択一覧の最終更新が変わらない**」「**並び順が実態とずれる**」ことが起きます。
- **名称変更**の `updateAffirmationTitle` では既に親の `updatedAt` を更新しているので、**本文保存でも同様に親を更新**すると挙動が揃います。

**決定（#3d）**: 本文保存（履歴あり／なしどちらでも）の成功時に、**親の `updatedAt` を必ず更新する**。

---

#### `encryptedLastPreviewText`（親の任意フィールド）とは？

- **目的のイメージ**: 一覧表で「本文の先頭数十文字のプレビュー」を出したいとき、**全文を読まず・毎回全文復号しない**ようにするため、**親ドキュメントに「短い暗号化スニペット」だけ持つ**という設計案（[04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) の親メタ例）。
- **現状**: 選択一覧は **タイトル・状態・日時など**で足りており、**このフィールドは未使用**。
- **決定（#3e）**: **A-8 では書き込まない（後回し）**。将来、一覧にプレビュー列を足すときに検討する。

### 9.7.3 A-9 履歴タブ：表示項目と「改定回数」（#5b 補足）

- **日時**: 各履歴行は **`savedAt`**（その版を履歴に残した日時）を表示する。並び替えは **降順（新しい版が上）** が分かりやすい。
- **改定回数と ID の関係**:
  - Firestore の **`history/{historyId}`** の `historyId` は **`addDoc` の自動 ID**（ランダム）なので、**「第 3 改定」のような連番ではない**。
  - いわゆる **「何回分の履歴があるか」** は **`history` 配下のドキュメント数を数える**とよい（＝ユーザー質問の **「ID の数」＝ドキュメント件数** で一致）。
  - UI では例えば **「履歴：全 5 件」**のように **件数**を出す／または新しい順に **1 からの通し番号**を表示用に付与してもよい（DB に連番フィールドを増やす必要はない）。

**本文プレビュー・当時の名称**: スキーマには **`encryptedTitle` / `encryptedBody`** があるため、A-9 で詳細モーダルを開いたときに **復号して表示**可能（一覧の最小項目は #5b の **日時＋件数** で開始し、必要なら行に **タイトル** を足す）。

### 9.7.4 「共有スナップショット」とは何か（#6c・用語）

**いまの想定（採用している考え方）**

- クライアントが **共有 ON** にすると、コーチは **`published/current` の最新内容**を（ルール整備後）読める。
- クライアントがあとから本文を編集すると、**コーチが次に見えるのも編集後の最新版**（同じドキュメントが更新されるため）。

**「共有スナップショット」という別案（※現時点では採用しない想定の例）**

- **共有した瞬間の本文**を、別コピーとして固定保存し、**クライアントが後から `published/current` を書き換えても、コーチには共有当時の文面だけ**を見せ続める方式。
- 使われ方の例: 「この文面を見たうえでコーチがコメントした」という **文脈を固定**したい、監査・同意の範囲を **当時の表示に合わせたい**、など。
- **現設計は「常に最新を共有に反映」**に近いため、**A-8 実装の前提としては不要**。将来、プロダクト・法務で必要になったときに **別仕様**として検討する。

---

## 10. 入力データの暗号化


| 項目       | 内容                                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **要件**   | プライバシーポリシー・要件定義に基づき、**Firestore に保存するクライアントおよびコーチの入力データは暗号化**する。28日間トライアル・アファメーションの入力・記録も対象とする。                                                                      |
| **参照**   | 要件定義書 7.3「データ暗号化: 機密情報は暗号化して保存」、THEME-007 / SEC-002（テーマ選択の暗号化）、ROLES_AND_SUBSCRIPTION_DESIGN（DB には暗号化等で保存）。                                                          |
| **既存実装** | `src/utils/encryption.ts`（encrypt / decrypt、encryptThemeData / decryptThemeData、encryptData / decryptData）。テーマ選択（useThemeSelection）、自己理解（useSelfUnderstanding）で利用済み。 |
| **実施方針** | 28日間トライアルの日次記録（朝・晩）、アファメーションの入力データ・完成文・履歴、コーチのコメント等を保存する際は、**クライアント側で暗号化してから Firestore に書き込み**、読み込み時に復号する。鍵の扱い（ユーザーごと uid ベース等）は既存の encryption 実装に合わせる。              |


---

## 11. 実装の進め方（推奨順）

1. **認証・アクセス（1-x）** と **サブスクの器（2-x のうち 2-1, 2-2）** を決め、トライアル画面の「入れる/入れない」と「残り日数」の有無を確定する。
2. **データ保存先・スキーマ（3-1, 3-2）** を決め、Firestore のパスと「1日分」のフィールド一覧を書く。
3. **アファメーション（9-x）**: 指定プロファイル 1 本の構造を固定し、穴埋め入力・入力データの ID・プロファイルとの紐づけをスキーマに反映する。完成文の「1 文書 + 履歴」をどこまで今回実装するか決める（[04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) 参照）。
4. **各タブの入力項目（4-x）** を、プロトタイプと要件の記録観点で揃え、スキーマと対応表を作る。
5. **入力データの暗号化（10）**: 保存前に暗号化・読み込み時に復号する処理を組み込む。既存 `src/utils/encryption.ts` を拡張または流用する。
6. **セキュリティルール（6-1）** を追加し、本人のみ read/write をデプロイする。
7. アファメーション表示・穴埋め入力・朝・晩の入力・保存・読み込みを実装し、週・月は「集約表示」からでよいか決める（3-4, 4-4, 4-5）。
8. コーチ共有（5-x）は、必要ならデータにフラグだけ入れておき、コーチ側画面は後フェーズにする。コーチの入力（コメント等）も暗号化対象とする。

---

## 参照ドキュメント

- [04_AFFIRMATION_DESIGN.md](./04_AFFIRMATION_DESIGN.md) — アファメーション プロファイル・穴埋め・入力データID・完成文編集・履歴
- [04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md](./04_IMPLEMENTATION_STEPS_DB_AND_AUTH.md) — 【3】認証、【4】サブスク、【5】Firestore、【6】トライアルデータ
- [01_ROLES_AND_SUBSCRIPTION_DESIGN.md](./01_ROLES_AND_SUBSCRIPTION_DESIGN.md) — 共有・モード
- [01_REQUIREMENTS_SPECIFICATION.md](./01_REQUIREMENTS_SPECIFICATION.md) — 2.8.3 コーチングプログラム、28日間トライアルの記録観点
- [03_FIRESTORE_DATABASE_STRUCTURE.md](./03_FIRESTORE_DATABASE_STRUCTURE.md) — コレクション構造
- [03_A11_COACH_SHARING_SCHEMA_DRAFT.md](./03_A11_COACH_SHARING_SCHEMA_DRAFT.md) — A-11 コーチ共有・コメントのフィールド・パス（現状案）
- [01_UI_UX_DESIGN.md](./01_UI_UX_DESIGN.md) — 5.10.4 28日間トライアル画面
- プロトタイプ: `docs/manabiba_01/prototypes/interactive/` — SCREEN-004〜007
- **入力表示レベル（簡易・普通・詳細）**: 本書 **§4.y**（週・月・朝）、**§4.z**（晩改訂・2026-06）、実装 `src/lib/journalDetailLevel.ts`

