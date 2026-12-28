# さいふの輪（kakeibo-app）

家族、ルームシェア、サークル・部活など、3人以上のグループで共有の財布と支出を記録するアプリ。
Web版が動いていて、iOSアプリ（[`mobile/`](mobile/README.md)）を開発中。App Storeでの公開を目指している。

spec-kitのワークフロー（`.specify/`）を使い、仕様駆動で開発している。

## ドキュメント

| 内容 | 場所 |
|---|---|
| 要件定義、利用の場面、チェックシート | [`docs/requirements/`](docs/requirements/requirements.md)（[利用の場面](docs/requirements/usecases.md)、[チェックシート](docs/requirements/checklist.md)） |
| 全体設計、画面設計（iOSアプリ向け） | [`docs/design/`](docs/design/architecture.md)（[画面](docs/design/screens.md)） |
| データベースのバックアップと復元の手順 | [`docs/operations/backup.md`](docs/operations/backup.md) |
| 機能ごとの仕様・計画・タスク | [`specs/`](specs/)（下の表） |
| 初期の企画メモ（2人向けだった当時のもの） | [`docs/project-plan.md`](docs/project-plan.md) |

| 番号 | 機能 |
|---|---|
| [001](specs/001-shared-budget/spec.md) | 共有家計簿の最初の版 |
| [002](specs/002-calendar-monthly-budget/spec.md) | カレンダー表示と月別予算 |
| [003](specs/003-member-spending/spec.md) | メンバーごとの支払額 |
| [004](specs/004-expense-title-memo/spec.md) | 支出のタイトルとメモ |
| [005](specs/005-postgres-group-data/spec.md) | PostgreSQLへの移行、グループ向けのデータ |
| [006](specs/006-login-id-recovery/spec.md) | ログインIDと復旧コード |
| [007](specs/007-account-deletion/spec.md) | アカウント削除 |
| [008](specs/008-member-management/spec.md) | メンバーの管理 |
| [009](specs/009-deposits/spec.md) | 入金の記録と財布の残高 |
| [010](specs/010-optional-budget/spec.md) | 予算を使うかどうかの選択 |
| [011](specs/011-invite-links/spec.md) | 招待リンクの管理 |
| [012](specs/012-many-members/spec.md) | 多人数の表示 |
| [013](specs/013-policy-and-limits/spec.md) | 利用規約とプライバシーポリシー、入力の上限 |
| [014](specs/014-app-api-auth/spec.md) | アプリ向けのAPIと認証 |
| [015](specs/015-ios-app-foundation/spec.md) | iOSアプリの土台とログイン |
| [016](specs/016-app-groups/spec.md) | アプリでのグループ作成と招待 |
| [017](specs/017-app-records/spec.md) | アプリでの毎日の記録 |
| [018](specs/018-app-management/spec.md) | アプリでのメンバー管理とアカウント削除 |
| [020](specs/020-security-hardening/spec.md) | セキュリティの強化 |
| [021](specs/021-app-home-layout/spec.md) | アプリのカレンダー画面とメニューの見直し |
| [022](specs/022-app-theme-color/spec.md) | アプリのテーマ色の変更 |
| [023](specs/023-app-name-icon/spec.md) | アプリの名前とアイコン |
| [025](specs/025-legal-review/spec.md) | 規約とプライバシーポリシーの見直し、問い合わせ・通報 |
| [026](specs/026-app-menu-web-style/spec.md) | アプリのメニューをWeb版の見た目にする |
| [027](specs/027-admin-role-controls/spec.md) | 管理者の操作を分かりやすくする |
| [028](specs/028-ci-checks/spec.md) | プッシュ時の自動確認(CI) |
| [029](specs/029-display-check/spec.md) | 表示の確認と調整 |
| [030](specs/030-network-check/spec.md) | 通信が遅い時と切れた時の確認 |
| [031](specs/031-backup-restore/spec.md) | バックアップと復元の手順 |

## 主な機能

**アカウント**

- ログインID、パスワード、ニックネームで登録する（メールアドレスは使わない）。推測されやすいパスワードは使えない
- ログインの失敗、大きすぎる送信、大量の作成は制限する（[020](specs/020-security-hardening/spec.md)）
- 登録の直後に表示する復旧コードで、パスワードを再設定できる。コードは作り直せる
- アプリ内からアカウントを削除できる。共有の記録は「退会したユーザー」として残る
- 利用規約（`/terms`）とプライバシーポリシー（`/privacy`）はログインなしで読める。本文は草案で、公開前の確認が必要
- メニューの「問い合わせ・通報」から、運営者あてのメールを作れる

**グループ**

- 招待リンクで参加する（期限なし。アカウントがなくても、リンクから登録して参加できる）。管理者は無効化と発行し直しができる。複数のグループに所属して切り替えられる。1グループは50人まで。グループ名は10文字まで
- グループを作った人が管理者になる。管理者は、他の人を管理者にする、一般に戻す(自分は対象外)、除外する、予算を使うかを選ぶ、ができる。メンバーは自分で退出できる

**記録**

- **カレンダー**（ログイン後の主画面）: 月の残額、財布の残高、日ごとの支出合計、支払額の多い5人（6人以上の場合は、全員の一覧を開いて確認する）
- **支出**: 金額、タイトル（50文字まで）、メモ（200文字まで）、日付、支払者、支払い方法（現金／モバイル決済）、
  お金の出どころ（共有の財布／個人の立て替え）
- **入金**: 共有の財布に入れたお金を記録する。残高は「入金 − 共有の財布から払った支出」
- **月別予算**: 月ごとに設定し、余りや超過は翌月へ繰り越す。予算を使わず、残高だけで管理することもできる
- 支出と予算の設定額は5,000万円まで（入金は1億円まで）
- 支出と入金の編集・削除は、記録した本人と管理者だけができる
- 他のメンバーの変更は、数秒で画面に反映される
- 通信できない場合は理由と再試行を表示する。支出と入金は、返事が届かずに保存し直しても二重に記録されない

## アプリ向けのAPI

iOSアプリ用に、Web版と同じ操作を `/api/v1` で提供する。
ログインすると、15分使えるアクセス用の鍵と、30日使える更新用の鍵を返す。
一覧は [`contracts/api.md`](specs/014-app-api-auth/contracts/api.md)。

操作の本体は `lib/api/` にあり、Web版（`app/api/`）とアプリ版（`app/api/v1/`）の両方が呼ぶ。
公開した後の `/api/v1` は、項目の追加だけにする。

## iOSアプリ

`mobile/` にExpoのアプリがある。Web版と同じ操作(ログイン、グループと招待、カレンダー、支出、入金、予算、メンバー管理、アカウント削除)ができる。
カレンダーでは、右上の「…」からWeb版と同じ見た目のメニューを開け、左上に本日の豆知識を表示する。テーマ色は6色から選べる。
App Storeでの公開の準備(本番サーバー、開発者登録)は、これから行う。
iPhoneで動かす手順は [`mobile/README.md`](mobile/README.md)。

## セットアップ

必要なもの: Node.js（24で開発）、Docker Desktop（PostgreSQL を動かすため）。

```bash
npm install
cp .env.example .env
# 次のコマンドの出力を、.env の AUTH_SECRET に設定する
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
docker compose up -d
npx prisma migrate deploy
npx prisma generate
```

コードを取り込んでデータベースの変更があった場合は、`npx prisma migrate deploy` と
`npx prisma generate` をもう一度実行し、開発サーバーを起動し直す。

## 開発サーバーの起動

```bash
docker compose up -d
npm run dev
```

[http://localhost:3000](http://localhost:3000) を開く。

## テスト

データベースを起動した状態で実行する。

```bash
# ユニットテスト（Vitest）
npm run test

# E2Eテスト（Playwright。初回は `npx playwright install chromium` が必要）
npm run test:e2e
```

## Lint

```bash
npm run lint
```

## 技術スタック

### アプリケーション本体

| 分類 | 採用技術 |
|---|---|
| フロントエンド/バックエンド | [Next.js](https://nextjs.org/)（App Router, TypeScript）によるフルスタック単一プロジェクト |
| DB | PostgreSQL 17（開発は Docker Compose） |
| ORM | [Prisma](https://www.prisma.io/) 6.19.3（7系はdriver adapter必須化で複雑になるため6系に固定） |
| 認証 | [Auth.js](https://authjs.dev/)（`next-auth` v5, Credentials Provider）。ログインIDとパスワードで認証し（メールアドレスは使わない）、忘れた場合は登録時に表示する復旧コードで再設定する。パスワードは[bcryptjs](https://github.com/dcodeIO/bcrypt.js)でハッシュ化 |
| データ取得・同期 | [SWR](https://swr.vercel.app/)（ショートポーリングによる数秒間隔の準リアルタイム同期） |
| バリデーション | [Zod](https://zod.dev/) |
| UI | Tailwind CSS + 自作の共通コンポーネント（`components/ui/`）、アイコンは[lucide-react](https://lucide.dev/) |

### テスト・Lint

| 分類 | 採用技術 |
|---|---|
| ユニットテスト | [Vitest](https://vitest.dev/) |
| E2Eテスト | [Playwright](https://playwright.dev/) |
| Lint | ESLint（`eslint-config-next`） |

## 公開の状況

本番環境はまだない。SQLiteを使っていた時の手順（[`docs/deployment.md`](docs/deployment.md)）は、
今のコードでは使えない。本番は有料のVPSを想定し、iOSアプリ向けのAPIとあわせて準備する
（[`docs/design/architecture.md`](docs/design/architecture.md)）。

技術の選定理由は、各機能の `specs/*/research.md` にある。

## 自動の確認(CI)

GitHubにプッシュするか、プルリクエストを作ると、次の確認が自動で動く([設定](.github/workflows/ci.yml))。

- Web版: lint、ビルド、型、単体テスト、ブラウザのテスト(空のPostgreSQLを毎回用意する)
- アプリ: 型

結果は[Actionsの画面](https://github.com/Keito-Udon/kakeibo-app/actions)で見る。失敗した場合は、赤い印の実行を開き、
仕事の名前、止まった手順の順に開くと、失敗したテストの名前が分かる。失敗してもプッシュは取り消されない。
