# Research: iOSアプリの土台とログイン

## 1. Expoの版と確認の方法

- **Decision**: SDK 58。iPhoneにはApp StoreのExpo Goを入れる
- **Rationale**: 2026-12-26時点の最新。ストアのExpo Goは58.0.8(12月4日)で対応した
  ([App Store](https://apps.apple.com/us/app/expo-go/id982107779)、
  [SDK 58の告知](https://expo.dev/changelog/sdk-58))。実機での確認はまだしていない
- **注意**: ストアのExpo Goは最新のSDKだけに対応するので、新しいSDKが出たら更新が必要
- **Alternatives**: 開発用のビルドは、iPhoneに入れるのに有料の登録が必要になる

## 2. 置き場所と依存の管理

- **Decision**: 同じリポジトリの `mobile/`。`package.json` は別にする
- **Alternatives**: npm workspaces は、今のWeb版の依存の入れ方を変える必要がある

## 3. 接続先

- **Decision**: `EXPO_PUBLIC_API_URL` があれば使う。開発中で指定がなければ、Expo Goが接続している
  パソコンのアドレスの3000番を使う。本番用は指定が必須で、`https://` 以外は受け付けない(FR-009)

## 4. 鍵の保管と入れ直し

- **Decision**: `expo-secure-store` に置く。アプリの中のファイルに目印を作り、目印がなければ
  キーチェーンの鍵を消してから始める
- **Rationale**: iPhoneのキーチェーンは、アプリを削除しても残る(spec の Edge Cases)

## 5. 鍵の取り直し

- **Decision**: 401を受けたら取り直して1回やり直す。取り直し中の要求は、同じ結果を待つ。
  取り直しが401ならログアウトし、通信の失敗なら鍵を残す
- **Rationale**: 同じ更新用の鍵を何度も送ると、サーバーが端末を無効にすることがある(014)

## 6. 入力の確認

- **Decision**: アプリは空欄だけを確認し、条件の確認と断る文はサーバーに任せる
- **Rationale**: 内容がWeb版とずれない(FR-005)
