# 共有型定義 開発指示

## 対象ディレクトリ

`shared/` 配下の共有型定義ファイル。

## 役割

`shared/types.ts` はバックエンド（GAS）とフロントエンド（React）の間で共有される型定義のソースファイルです。

## 重要なルール

- 型の追加・変更は必ず `shared/types.ts` で行うこと
- `api/src/types.ts` と `app/src/types.ts` は `shared/types.ts` から作られる生成ファイルのため、直接編集しないこと（`.gitignore` で除外済み）
- コピー処理: `npm run api:copy-types`（`api:push` 実行時にも自動で呼ばれる）、`npm run app:copy-types`（`app:dev` / `app:build` 実行時にも自動で呼ばれる。`export` を付けてコピーする）

## GAS 互換性の注意

- `import` / `export` 構文は使用不可（GAS が ES Modules に非対応のため）
- 型定義はすべてグローバルスコープで宣言する（`type`, `interface` のみ）
- `enum` は使用可能だが、GAS 上では値としてコンパイルされるため注意
- Node.js 固有の型（`Buffer`, `Promise` 等）は使用しないこと

## 現在の型定義

- `TransactionType`: 収支タイプ（`income` / `expense`）
- `KakeiboRecord`: 家計簿レコード
- `CreateRequest` / `UpdateRequest` / `DeleteRequest` / `ListRequest`: API リクエスト型
- `ApiResponse<T>`: API レスポンス型
- `CategoryRecord`: カテゴリレコード
- `CategorySummaryItem` / `MonthlyTrendItem`: 集計結果の型（app 側の集計で使用）
- `MemberRecord`: メンバーレコード
- `FixedCost`: 固定費（毎月くり返す収支の登録内容）
- `FixedCostCreateRequest` / `FixedCostUpdateRequest`: 固定費の API リクエスト型
- `ActionType`: アクション種別
