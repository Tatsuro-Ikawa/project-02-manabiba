# タイポグラフィー使用ガイド

下の「表示例」は、この資料に書いてあるサイズ・太さ・色を、そのまま文字で示したものです。Markdown のプレビューで開いて確認してください。プレビューの書体は、画面によって少し違って見えることがあります。

7つのステップの説明シートは、この資料の Tailwind 指定とは別の統一サイズを使っています。説明シートの確認用の表示例は、末尾の「10. 7つのステップ説明シートの文字」にあります。

# 1. 基本方針

プロジェクトでは、文字スタイルの指定方法を**2種類**に統一しています：

1. **インラインスタイル** - 特殊な場合のみ
2. **Tailwindクラス** - 主に使用（推奨）

---

# 2. プロジェクト標準サイズ

## H1〜H3は1.25rem (20px) に統一

| 要素 | Tailwindクラス | サイズ | 備考 |
|------|---------------|--------|------|
| **H1〜H3** | `text-xl` | **1.25rem (20px)** | **統一** |
| H4 | `text-xl` | 1.25rem (20px) | |
| H5 | `text-lg` | 1.125rem (18px) | |
| H6 | `text-base` | 1rem (16px) | |
| 本文 | `text-base` | 1rem (16px) | |
| 小さめ | `text-sm` | 0.875rem (14px) | |
| 注釈 | `text-xs` | 0.75rem (12px) | |

表示例（太さは標準の見出しに合わせ、H1〜H4 は 600、本文以下は 400）:

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">H1〜H4　20px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:20px;font-weight:600;line-height:1.25;color:#1f2937;">見出しの文字サイズ</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">H5　18px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:18px;font-weight:600;line-height:1.25;color:#1f2937;">見出しの文字サイズ</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">H6・本文　16px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:16px;font-weight:400;line-height:1.5;color:#374151;">本文の文字サイズです。読みやすさを確かめるための一文です。</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">小さめ　14px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:14px;font-weight:400;line-height:1.5;color:#4b5563;">補足の文字サイズです。</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">注釈　12px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:12px;font-weight:400;line-height:1.5;color:#6b7280;">注釈の文字サイズです。</p>

---

# 3. ファイル構成

## `src/app/globals.css`
- **役割**: 最小限のベーススタイル
- **内容**: 要素の共通設定のみ（サイズ指定なし）

```css
/* 共通設定のみ */
h1, h2, h3, h4, h5, h6 {
  font-weight: 600;
  line-height: 1.25;
  color: inherit;
}
```

## `src/styles/typography.ts`
- **役割**: 定数定義とドキュメント
- **内容**: サイズ基準とよく使うパターン

```typescript
export const TYPOGRAPHY_STANDARDS = {
  heading1to3: 'text-xl',  // H1〜H3標準
  body: 'text-base',       // 本文標準
  ...
};

export const TYPOGRAPHY_PATTERNS = {
  pageTitle: 'text-xl font-bold text-gray-900 mb-6',
  sectionTitle: 'text-xl font-semibold text-gray-800 mb-4',
  ...
};
```

---

# 4. 使用方法

## 方法1: パターンを使用（推奨）

```tsx
import { TYPOGRAPHY_PATTERNS } from '@/styles/typography';

<h1 className={TYPOGRAPHY_PATTERNS.pageTitle}>
  ページタイトル
</h1>

<h2 className={TYPOGRAPHY_PATTERNS.sectionTitle}>
  セクションタイトル
</h2>

<p className={TYPOGRAPHY_PATTERNS.body}>
  本文テキスト
</p>
```

**メリット:**
- ✅ プロジェクト全体で統一されたスタイル
- ✅ 一箇所で変更すれば全体に反映
- ✅ チーム開発での一貫性

## 方法2: 直接指定（シンプル）

```tsx
<h1 className="text-xl font-bold text-gray-900">
  タイトル
</h1>

<p className="text-base text-gray-700">
  本文
</p>
```

**メリット:**
- ✅ コードが簡潔
- ✅ カスタマイズしやすい
- ✅ 一目で分かりやすい

## 方法3: 標準サイズ定数を使用

```tsx
import { TYPOGRAPHY_STANDARDS } from '@/styles/typography';

<h1 className={`${TYPOGRAPHY_STANDARDS.heading1to3} font-bold text-gray-900`}>
  タイトル
</h1>
```

**メリット:**
- ✅ サイズのみ統一したい場合に便利
- ✅ 柔軟性が高い

---

# 5. よく使うパターン集

各パターンのコードの下に、同じサイズ・太さ・色の表示例を置いています。

## 見出し

```tsx
// ページタイトル（H1）
<h1 className="text-xl font-bold text-gray-900 mb-6">
  ページタイトル
</h1>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　ページタイトル　20px / 太さ700 / #111827</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:20px;font-weight:700;line-height:1.25;color:#111827;">ページタイトル</p>

```tsx
// セクションタイトル（H2）
<h2 className="text-xl font-semibold text-gray-800 mb-4">
  セクションタイトル
</h2>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　セクションタイトル　20px / 太さ600 / #1f2937</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:20px;font-weight:600;line-height:1.25;color:#1f2937;">セクションタイトル</p>

```tsx
// サブセクションタイトル（H3）
<h3 className="text-xl font-semibold text-gray-800 mb-3">
  サブセクション
</h3>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　サブセクション　20px / 太さ600 / #1f2937</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:20px;font-weight:600;line-height:1.25;color:#1f2937;">サブセクション</p>

```tsx
// カードタイトル（H4）
<h4 className="text-base font-semibold text-gray-800 mb-2">
  カードタイトル
</h4>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　カードタイトル　16px / 太さ600 / #1f2937</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:16px;font-weight:600;line-height:1.25;color:#1f2937;">カードタイトル</p>

H1〜H3 は、この資料ではどれも 20px です。違いは太さと色です。ページタイトルだけが太さ 700 で、色が少し濃いです。

## 本文

```tsx
// 通常の本文
<p className="text-base text-gray-700 leading-relaxed">
  本文テキスト
</p>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　通常の本文　16px / 太さ400 / 行間1.625 / #374151</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:16px;font-weight:400;line-height:1.625;color:#374151;">本文テキストです。行の間隔と文字の大きさを、この表示で確認できます。</p>

```tsx
// 大きめの本文
<p className="text-lg text-gray-700 leading-relaxed">
  強調したい本文
</p>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　大きめの本文　18px / 太さ400 / 行間1.625 / #374151</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:18px;font-weight:400;line-height:1.625;color:#374151;">強調したい本文です。通常の本文より一段階大きいサイズです。</p>

```tsx
// 小さめの本文
<p className="text-sm text-gray-600">
  補足情報
</p>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　小さめの本文　14px / 太さ400 / #4b5563</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:14px;font-weight:400;line-height:1.5;color:#4b5563;">補足情報です。本文より小さく、色も少し薄いです。</p>

## UI要素

```tsx
// ラベル
<label className="text-sm font-medium text-gray-700 mb-1">
  入力項目
</label>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　ラベル　14px / 太さ500 / #374151</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:14px;font-weight:500;line-height:1.4;color:#374151;">入力項目</p>

```tsx
// ボタン
<button className="text-sm font-medium px-4 py-2">
  ボタン
</button>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　ボタン　14px / 太さ500</p>
<p style="margin:0 0 18px;"><span style="display:inline-block;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:14px;font-weight:500;line-height:1.4;color:#111827;border:1px solid #c8d9c0;padding:8px 16px;border-radius:6px;background:#fff;">ボタン</span></p>

```tsx
// キャプション
<span className="text-xs text-gray-500">
  補足説明
</span>
```

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">表示例　キャプション　12px / 太さ400 / #6b7280</p>
<p style="margin:0 0 18px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:12px;font-weight:400;line-height:1.5;color:#6b7280;">補足説明</p>

---

# 6. レスポンシブ対応

## 画面サイズに応じてサイズを変更

```tsx
// モバイル: base、タブレット以上: lg
<h1 className="text-base md:text-lg lg:text-xl font-bold">
  レスポンシブタイトル
</h1>

// 3段階でサイズアップ
<h1 className="text-sm md:text-base lg:text-lg xl:text-xl font-bold">
  段階的なタイトル
</h1>
```

表示例（画面幅では切り替わらないので、各段階のサイズを並べています）:

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">text-sm　14px / 太さ700</p>
<p style="margin:0 0 8px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:14px;font-weight:700;line-height:1.25;color:#111827;">段階的なタイトル</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">text-base　16px / 太さ700</p>
<p style="margin:0 0 8px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:16px;font-weight:700;line-height:1.25;color:#111827;">段階的なタイトル</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">text-lg　18px / 太さ700</p>
<p style="margin:0 0 8px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:18px;font-weight:700;line-height:1.25;color:#111827;">段階的なタイトル</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">text-xl　20px / 太さ700</p>
<p style="margin:0 0 8px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:20px;font-weight:700;line-height:1.25;color:#111827;">段階的なタイトル</p>

---

# 7. CSS優先順位の答え

## 質問への回答:

> h2の記述よりclass定義の方が優先されますか？

**答え: ✅ はい、classの方が優先されます**

## 優先順位:

```
高 ↑  1. インラインスタイル（style属性）
   │  2. クラス (.class) ← これ！
低 ↓  3. 要素セレクタ (h2) ← これより上が優先
```

## 実例:

```tsx
// globals.cssに h2 { font-size: 1.25rem } があっても...

<h2 className="text-3xl">タイトル</h2>
// → text-3xl (1.875rem) が適用される
// classが優先されるため、globals.cssの設定は無視される

<h2>タイトル</h2>
// → globals.cssの 1.25rem が適用される
// class指定がない場合のみ
```

表示例:

<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">class なしの場合　20px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:20px;font-weight:600;line-height:1.25;color:#1f2937;">タイトル</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">text-3xl を付けた場合　30px</p>
<p style="margin:0 0 10px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:30px;font-weight:600;line-height:1.25;color:#1f2937;">タイトル</p>

---

# 8. 修正後のシンプルな構造

## 指定方法は2種類のみ:

### 1. インライン（特殊な動的スタイル）
```tsx
<div style={{fontSize: dynamicSize}}>
  動的サイズ
</div>
```

### 2. Tailwindクラス（通常のすべて）
```tsx
<h1 className="text-xl font-bold">タイトル</h1>
<p className="text-base">本文</p>
```

## ファイルの役割:

| ファイル | 役割 | 内容 |
|---------|------|------|
| `globals.css` | ベーススタイル | 要素の共通設定のみ |
| `typography.ts` | 定数・ドキュメント | サイズ基準の参照 |
| コンポーネント | 実装 | Tailwindクラス指定 |

---

# 9. 実装完了

すべての修正が完了しました！

## 修正内容:
1. ✅ `globals.css` - 要素セレクタのサイズ指定を削除
2. ✅ `typography.ts` - 定数定義ファイルに変更
3. ✅ シンプルで分かりやすい構造に統一

これで、タイポグラフィーの指定は**Tailwindクラス**に統一され、非常にシンプルになりました！🎉

---

# 10. 7つのステップ説明シートの文字

Step1 と Step2 の説明シートで揃えている文字です。値は `src/styles/prototype-tokens.css` の統一タイポグラフィです。パソコン幅のサイズです。スマホでは、タイトル・サブタイトル・見出し1だけ少し小さくなります。

| 役割 | パソコン | スマホ | 太さ | 色 |
| --- | --- | --- | --- | --- |
| タイトル | 28px | 24px | 700 | #2D4A28 |
| サブタイトル | 18px | 16px | 600 | #42613B |
| 見出し1 | 22px | 20px | 700 | #2D4A28 |
| 見出し2 | 18px | 18px | 700 | #2D4A28 |
| 本文 | 16px | 16px | 400 | #3E2723 |
| 小 | 14px | 14px | 400 | #5D4037 |
| 極小 | 12px | 12px | 400 | #5D4037 |

<p style="margin:12px 0 2px;font-size:12px;color:#5D4037;">タイトル　28px / 太さ700 / #2D4A28</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:28px;font-weight:700;line-height:1.35;color:#2D4A28;">望む人生を描いてみる</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">サブタイトル　18px / 太さ600 / #42613B</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:18px;font-weight:600;line-height:1.6;color:#42613B;">あなたの「したい」の奥に、自分らしさがある。</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">見出し1　22px / 太さ700 / #2D4A28</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:22px;font-weight:700;line-height:1.4;color:#2D4A28;">1. なぜ、望む人生を描くのか</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">見出し2　18px / 太さ700 / #2D4A28</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:18px;font-weight:700;line-height:1.5;color:#2D4A28;">曼荼羅チャートを使う意味</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">本文　16px / 太さ400 / 行間1.75 / #3E2723</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:16px;font-weight:400;line-height:1.75;color:#3E2723;">このステップでは、人生の8つの領域から自分の望みを書き出し、意欲の根源である「心のアクセル」を見つけるための材料を集めます。</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">小　14px / 太さ400 / #5D4037</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:14px;font-weight:400;line-height:1.6;color:#5D4037;">ワークシートと同じ配置の8領域。周囲の望みから、中心にある自分らしさを探ります。</p>
<p style="margin:8px 0 2px;font-size:12px;color:#5D4037;">極小　12px / 太さ400 / #5D4037</p>
<p style="margin:0 0 12px;font-family:'Noto Sans JP','Yu Gothic',sans-serif;font-size:12px;font-weight:400;line-height:1.5;color:#5D4037;">社会への貢献と還元</p>
