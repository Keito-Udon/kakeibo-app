# Research: セキュリティの強化

## 1. 3段の回数の制限

**Decision**: 今の `createRateLimiter` を使い、次の順に数える。途中で断る場合は、先に数えた分を戻す。

1. 接続元とID: 15分に10回
2. 接続元: 15分に50回
3. ID: 1時間に100回

照合の前に数え、成功したら、組は消し(`reset`)、接続元とIDは今の1回だけを戻す(新しい `refund`)。
ログインと再設定は、別々の記録を持つ。再設定に成功したら、そのIDのログインの記録(組とID)も消す。

**Rationale**: 照合の前に数えれば、同時の試行ですり抜けない。断った試行を数えないので、1つの接続元が
組の制限にかかった後も、IDの回数は増え続けない(SC-002)。IDの制限で本人まで止まった場合も、
復旧コードの再設定は別の記録なので、本人は回復できる。

**Alternatives considered**: 失敗した後に数える(同時の試行ですり抜ける)。データベースに記録を持つ
(サーバー1台では不要)。

**受け入れる点**: 上限に達した直後の成功では、止める時間の延長は戻らない。IPv6は1つずつの値として
数える(IDごとの上限は効く)。

## 2. 接続元の取り方

**Decision**: 今の `clientKey(request)` を使う。Web版のログインは、`authorize(credentials, request)` の
2つ目の値から取る。`verifyCredentials` は接続元を引数で受け取る。

**Rationale**: Web版の画面からのログインは、`signIn` が受け付けた要求の見出しを引き継いで `request` を
作る。直接の呼び出し(`/api/auth/callback/credentials`)でも同じ値が渡る。見出しがない場合、Next.js が
通信の相手の住所を入れる。

## 3. 弱いパスワード

**Decision**: 次を断る。大文字と小文字は区別しない。

- よく使われる8文字以上のもの(数十件の一覧。`password123`、`12345678`、`qwertyuiop` など)
- 同じ文字の繰り返しだけのもの
- ログインIDと同じもの

文は「推測されやすいパスワードです。別のものにしてください」。登録と再設定の入力の確認に足すので、
Web版とアプリの両方に効く。

**Alternatives considered**: 漏れたパスワードを調べる外部サービス(仕様で対象外)。強さを点数にする部品
(部品が増える)。文字の種類を必須にする(覚えにくくなる割に効果が小さい)。

## 4. 返事の指定

**Decision**: `next.config.ts` の `headers()` で、すべての道に付ける。

| 指定 | 値 |
|---|---|
| X-Frame-Options | `DENY` |
| Content-Security-Policy | `frame-ancestors 'none'` |
| X-Content-Type-Options | `nosniff` |
| Referrer-Policy | `same-origin` |
| Strict-Transport-Security | `max-age=63072000`(本番のみ) |

**Rationale**: `same-origin` は、他のサイトには何も伝えない。`no-referrer` は、画面の送信の `Origin` が
`null` になり、Next.js の送信元の確認で断られることがあるので使わない。`includeSubDomains` と `preload` は、
ドメインが決まっていないので付けない。内容全体を制限する指定は、別の機能とする。

## 5. 100KBの上限

**Decision**: 受け付け方ごとに止める。

- 窓口(Web版とアプリ): `readJson` が少しずつ読み、100KBを超えた時点で 413 を返す。長さの申告がない送信にも効く
- ログインの窓口(Auth.js): 本文のある送信は、長さの申告が100KB以下の場合だけ通す
- 画面の操作: `experimental.serverActions.bodySizeLimit: "100kb"`(既定は1MB)

本番の中継サーバーでも同じ上限を付ける(手順書に書く。コードはそれがなくても守る)。

**Alternatives considered**: `proxy.ts` で長さの申告を見る(申告のない送信を見逃し、層が増える)。

## 6. 作成の回数

**Decision**: 共通の操作(`lib/api/`)で、入力と権限を確かめた後、作る直前に数える。グループは利用者ごとに
24時間で10個、支出と入金は同じ記録で1時間に200件。超えたら 429 と `RATE_LIMIT_MESSAGE`。

**Rationale**: Web版とアプリは同じ操作を通る。失敗した入力は数えない。今の仕組みは、上限に達した時点から
まるまるの時間を止める。

## 7. 古いログインの記録

**Decision**: `issueSession` で、更新用の鍵がすべて期限切れの `AppSession` を消す。鍵の行は一緒に消える。

**Rationale**: ログインは回数が少なく、定期実行の仕組みを足さずに済む。取り消し済みの記録も、30日で
期限が切れて消える。
