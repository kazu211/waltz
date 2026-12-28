# Waltz - プロジェクト共通指示

## プロジェクト概要

Waltz は家計簿 Web アプリケーションです。Google Apps Script (GAS) をバックエンド、Google スプレッドシートをデータベースとして使用します。

## 推奨モデル

このプロジェクトでは **Claude Opus** の使用を推奨します。`/model` コマンドで切り替えてください。

## 技術スタック

- **バックエンド**: Google Apps Script (TypeScript)
- **フロントエンド**: React + Vite + TypeScript + Tailwind CSS
- **データベース**: Google スプレッドシート
- **ホスティング（API）**: GAS Web App
- **ホスティング（フロント）**: GitHub Pages
- **デプロイ**: clasp + GitHub Actions
- **リポジトリ構成**: モノレポ

## ディレクトリ構成

```
waltz/
├── api/                    ← GAS バックエンド
│   ├── src/
│   │   ├── main.ts         ← API メインコード
│   │   └── appsscript.json ← GAS プロジェクト設定
│   ├── scripts/
│   │   └── deploy.js       ← デプロイスクリプト
│   ├── openapi.yaml        ← API 仕様書（OpenAPI 3.0）
│   ├── tsconfig.json
│   └── .clasp.json.example ← clasp 設定テンプレート
├── app/                    ← React フロントエンド
│   ├── src/
│   │   ├── components/     ← 共通コンポーネント
│   │   │   ├── monthly/    ← 月次だけで使う部品
│   │   │   └── yearly/     ← 年次だけで使う部品
│   │   ├── contexts/       ← React Context（認証、データ、選択中の年月・使用者等）
│   │   ├── lib/            ← API クライアント、集計、表記、共通フック等
│   │   ├── mocks/          ← モックデータ
│   │   ├── pages/          ← ページコンポーネント
│   │   ├── App.tsx         ← ルーティング
│   │   └── main.tsx        ← エントリーポイント
│   ├── vite.config.ts
│   └── package.json
├── shared/                 ← 共有型定義
│   └── types.ts
├── scripts/                ← ビルドスクリプト
│   └── copy-types.js       ← 共有型定義のコピー
├── .github/
│   ├── workflows/
│   │   ├── deploy-api.yml  ← GAS 自動デプロイ
│   │   └── deploy-app.yml  ← GitHub Pages 自動デプロイ
│   ├── instructions/       ← Copilot トピック別指示
│   └── copilot-instructions.md
├── package.json
├── .nvmrc
├── .editorconfig
├── .gitignore
└── README.md
```

## 開発フロー

### コード変更の反映

```bash
# ルートディレクトリから実行（共有型定義のコピー + clasp push）
npm run api:push
```

> `api/` 内で直接 `npx clasp` コマンドを実行しないでください。必ずルートディレクトリから `npm run api:*` を使用してください。

### 利用可能な npm scripts

| コマンド | 用途 |
|---|---|
| `npm run api:login` | clasp ログイン |
| `npm run api:push` | 共有型定義のコピー + GAS にプッシュ |
| `npm run api:deploy` | コードプッシュ + デプロイ（Deployment ID 自動取得） |
| `npm run api:deployments` | デプロイ一覧を表示 |
| `npm run api:open` | GAS エディタを開く |
| `npm run api:logs` | GAS ログを表示 |

## コーディング規約

- 言語: TypeScript (strict mode)
- インデント: スペース 2
- 改行コード: LF
- 文字コード: UTF-8
- 回答言語: 日本語
- 保存・削除の失敗を画面に出す文言は `errorMessage`（`app/src/lib/api.ts`）で作る。読み込みの失敗は `Layout` の固定の文、ログインは通信エラーの文をそのまま出す。まとめて入力と入力フォーム（`RecordFormModal`）は自前で判定している

## 作業ルール

### ドキュメント更新

- 機能追加・変更を行った場合は、関連するドキュメント（README.md、api/README.md、app/README.md 等）も必ず更新すること
- API の追加・変更時は、api/README.md の curl 例とアクション一覧も更新すること

### バージョン管理

- 機能追加や重要な変更を行った場合は、セマンティックバージョニングに基づいてバージョンアップを提案すること
  - MAJOR: 破壊的変更
  - MINOR: 新機能追加（後方互換）
  - PATCH: バグ修正
- ユーザーの承認を得てからバージョンを更新すること（`package.json`、`app/package.json` の両方）

### Git

- Copilot からコミットは行わない。変更はユーザーが手動でコミットする
- 変更完了時に `git diff --stat` で変更ファイル一覧を提示する

### CORS（GAS 固有）

- GAS は `doOptions()` をサポートしないため、`Content-Type: application/json` はプリフライトリクエストが発生し 405 エラーになる
- フロントエンドから GAS への通信は `Content-Type: text/plain` を使用すること（GAS は `e.postData.contents` で body を読み取るため問題なし）

### アセットパス

- 画像やアイコンのパスには `import.meta.env.BASE_URL` を使用すること（`/waltz/` のようなハードコードは不可）

## UI 規約

### カラースキーム

全画面で統一すること。1つの色に1つの意味:

| 色 | 意味 | 使う所 | class / コード |
|---|---|---|---|
| 緑 | 収入 | 帯・表・明細の収入の金額、収入のチップ、グラフの収入の棒 | 文字 `text-green-700`、チップ `bg-green-100 border-green-400 text-green-700`、棒 `#10b981` |
| 赤 | 支出 | 帯・表・明細の支出の金額、支出のチップ、グラフの支出の棒 | 文字 `text-red-600`、チップ `bg-red-100 border-red-400 text-red-700`、棒 `#ef4444` |
| 青 | 選んでいる・押せる | ボタン、右下の追加、リンク、選択中のタブとチップ（種別のチップを除く）、チェックボックス、年次の比較の折れ線の「選んだ年」 | `bg-blue-600` / `text-blue-600` / `text-blue-700` / `accent-blue-600`、チップ `bg-blue-100 border-blue-400 text-blue-700`、線 `#2563eb` |
| 灰 | 比べる相手 | 年次の比較の折れ線の相手（破線）、比較先の金額 | 線 `#9ca3af`、文字 `text-gray-600` |
| 橙 | マイナスの収支・貯蓄率 | 帯、月別の収支の表、ツールチップ | `text-amber-700` |
| 黒・濃い灰 | それ以外の数字 | 収支、貯蓄率（グラフの線も）、月平均、カテゴリの金額、差 | `text-gray-900`、差 `text-gray-700`、値なし `text-gray-500`、貯蓄率の線 `#374151` |
| カテゴリの12色 | 親カテゴリ（印だけ。文字には使わない） | ●、内訳の棒、年次の積み上げ棒、チップの■ | `#8b5cf6` `#f59e0b` `#06b6d4` `#ec4899` `#84cc16` `#a16207` `#d946ef` `#f97316` `#14b8a6` `#0ea5e9` `#6366f1` `#a855f7`、マスター外 `#9ca3af` |

- 「支出 / 収入」の名前と文字色は `TYPE_LABEL` / `TYPE_TEXT_CLASS`（`app/src/lib/transactionType.ts`）を使う
- 入力フォーム（`RecordFormModal`）は例外で、名前と色を直書きしている（「収入」は `text-green-600`）
- 赤はエラーの文と削除ボタンにも使う（金額には出ない）
- 差（増減）には色を付けず、符号で書く: 「+3,370」「−99,950」「±0」（マイナスは U+2212、¥ は付けない）。万円表記は「+153万」「−1.1万」、貯蓄率の差は「+33.3pt」「−6.2pt」「±0pt」、値なしは「-」
- 貯蓄率に緑・黄を付けない。収支・貯蓄率は黒で、マイナスのときだけ橙
- カテゴリの色は印（●・■・棒）だけに使い、文字には使わない
- 種別は必ず見出し・列名か符号（+¥ / −¥）と一緒に出す
- 設定の接続状態（モード）は黒（`text-gray-900`）
- 薄い青の地（`bg-blue-50` + `text-blue-700`）は「いま選んでいる・効いている」: PC のナビの現在地、効いている絞り込みの札とボタン。押せないお知らせや名前の札は白・灰
- 種別のラジオは種別の色（`accent-red-500` / `accent-green-500`）
- 記録の無い年（記録のある月が 0）は、その年の数字をすべて「-」（`text-gray-500`）。記録があって 0 円なら「¥0」

### 年月セレクタ

- 年の選択範囲: 最も古い明細の年〜翌年（表示中の年は必ず含む）。プルダウンの左右に ‹ › ボタンを置く（比較を除く）
- ドロップダウン `<select>` で直接選択できるようにする
- 比較は月次・年次の中で、任意の2つの月（年）を選ぶ。年月を選ぶ場所は1段目の1か所にする
- 比較元を比較先と同じ期間にしたら、2つを入れ替える

### 画面に置かないもの

- よく見る画面（月次・年次）には、常に出る説明文を置かない。定義の説明は「ⓘ」を押したときに出す
- 今日の日付を基準にした表示（日付のバッジ、途中の月の模様など）は置かない

### グラフ

- グラフタイトルにグラフ種別（棒グラフ、円グラフ等）を含めない
- 年次のグラフの金額の軸は `amountAxis`（`app/src/lib/yearly.ts`）を使う。0 から、きりのよい刻みで最大5つ（目盛りは 0 を含めて最大6個）。上端が1万以上なら万、未満なら円。収支の推移の横線は金額の目盛りに合わせる
- 年次のグラフの横軸の月の目盛りは `useMonthTicks`（`app/src/components/yearly/useMonthTicks.ts`）を使う
- 比較（月・年）のカテゴリ別に棒グラフは出さない。金額を横に並べた一覧（選んだ期間 / 比べる相手 / 差）にする。年次の比較の「月ごとの支出」の折れ線は出す
- 子カテゴリは親の名前の左の三角（`DisclosureMark`、灰色）で親ごとに開閉する。初期は全部開いている。閉じた親は月次・年次の4つの一覧で共通にする（`useCollapsedParents`。ページで1回だけ呼び、`collapse` を props で渡す。読み込み直すと全部開く）。月次の内訳は名前の側で開閉、金額の側で明細へ。まとめて開閉する部品は置かない

## 重要な注意事項

- `shared/types.ts` は共有型定義のソースです。`api/src/types.ts` と `app/src/types.ts` はビルド時に作られる生成ファイルのため、直接編集しないでください
- GAS プロジェクトはスプレッドシートにコンテナバインドされています。`SpreadsheetApp.getActiveSpreadsheet()` を使用しており、`openById()` は使用しません
- `appsscript.json` は `api/src/` 配下にあります（clasp の `rootDir: "src"` と整合させるため）
