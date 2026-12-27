# kakeibo iOSアプリ

Expo（SDK 58）で作るiPhone向けのアプリ。サーバーはルートのWeb版（`/api/v1`）を使う。
今あるのは、ログイン、アカウント作成、パスワードの再設定、グループの作成・招待・参加・切り替え。
招待リンクは、アプリに貼り付けて参加する。ホーム画面は仮のもの。

## iPhoneで動かす

必要なもの: iPhoneのExpo Go、Expoの無料アカウント（<https://expo.dev/signup>）、同じWi-Fiのパソコン。

```bash
# ルートで（データベースとWeb版）
docker compose up -d
npm run dev

# 別の端末で
cd mobile
npm install
npx expo login   # 最初の1回。Expo Go にも同じアカウントでログインする
npx expo start
```

表示されるQRコードをiPhoneのカメラで読む。つながらない場合は、Windowsのファイアウォールで
プライベートネットワークの Node.js を許可する。

## 接続先

開発中は、指定がなければ、Expo Goがつないでいるパソコンの3000番に接続する。
`EXPO_PUBLIC_API_URL` で指定できる。本番用は指定が必須で、`https://` だけを受け付ける。

## 構成と確認

| 場所 | 内容 |
|---|---|
| `app/` | 画面（expo-router） |
| `components/` | 画面の部品 |
| `src/api/`、`src/auth/session.ts`、`src/groups/` | 通信、ログインの状態、グループの操作。React Nativeを読み込まず、ルートのVitestでテストする |

```bash
npm run typecheck          # mobile/ で
npm run test               # ルートで（tests/unit/mobile-*.test.ts を含む）
```

パッケージを足す場合は `npx expo install <名前>` を使う。
