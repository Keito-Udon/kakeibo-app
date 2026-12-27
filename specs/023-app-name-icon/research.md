# Research: アプリの名前とアイコン

## 1. 名前の持ち方

**Decision**: Web版は `lib/app-info.ts` の `APP_NAME` を使う。アプリは `app.json` の `name` を正とし、
画面の見出しには文字を直接書く。2つが同じであることをテストで確かめる。

**Alternatives considered**: アプリから `lib/` を読み込む(別のプロジェクトをまたぐ設定が要る)。

## 2. アイコンの画像

**Decision**: 元データ(`assets/icon-source.mjs`)から PNG を作り、アプリのアイコンは1024×1024で透明なし。
起動の画面は、緑の背景の中央に同じ絵を出す。Web版は `app/icon.png` と `app/apple-icon.png` を置く。

**Rationale**: App Storeのアイコンは透明を持てない。角の丸めはiOSが行う。

## 3. 起動の画面

**Decision**: `expo-splash-screen` の指定を `app.json` に書く。指定の書き方は、実装の時に SDK 58 の資料で確認する。

**受け入れる点**: Expo Go と Windows では、起動の画面とホーム画面のアイコンを実際の見え方で確認できない。
配布用の組み立て(Apple Developer Program の登録後)で確認する。

## 4. 変えないもの

`slug` と `scheme`(`kakeibo`)、端末に保存する鍵の名前、データベースの名前は変えない。
変えるとログインの状態やリンクに影響するため(FR-004)。
