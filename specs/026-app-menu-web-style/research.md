# Research: アプリのメニューをWeb版の見た目にする

## 1. アイコン

**Decision**: `lucide-react-native` を使う。Web版の `lucide-react` と同じ絵になる。描くための
`react-native-svg` は Expo SDK 58 に対応する版があり、`npx expo install` で入れる(Expo Goで動く)。

**Alternatives considered**: `@expo/vector-icons`(絵がWeb版と変わる)。画像を自分で持つ(手間が増える)。

## 2. 一覧の出し方

**Decision**: 今と同じく画面に重ねる部品にし、右上のボタンの下の決まった位置に置く。外側を押すと閉じる。
高さが足りない場合は中をスクロールする。部品の追加はしない。

**受け入れる点**: カレンダーを少しスクロールした状態で開くと、一覧の位置がボタンから少しずれる。

## 3. グループの情報

メニューは、カレンダーが読み込み済みのグループIDだけを使う。メニューを開く時の読み込みはなくなる。
所属の一覧は、切り替えの画面で読み込む(今の `loadHome` と `selectGroup` をそのまま使う)。
