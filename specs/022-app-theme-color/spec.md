# Feature Specification: アプリのテーマ色の変更

**Feature Branch**: `022-app-theme-color`

**Created**: 2026-12-27

**Status**: Draft

**Input**: 今は緑のテーマ色を、利用者が変えられるようにする。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 好きな色に変える (Priority: P1)

利用者は、メニューから色を選ぶと、アプリのボタンや強調の色がその色に変わる。

**Why this priority**: この機能の中心のため。

**Independent Test**: メニューで青を選び、各画面のボタンと強調が青になることを確認する。

**Acceptance Scenarios**:

1. **Given** メニュー、**When** 色を選ぶ、**Then** その場ですぐに画面の色が変わる
2. **Given** 色を選んだ後、**When** 別の画面に移る、**Then** どの画面も選んだ色になる
3. **Given** メニュー、**Then** 今選んでいる色が、色だけに頼らずに分かる

---

### User Story 2 - 選んだ色が残る (Priority: P2)

アプリを閉じて開き直しても、選んだ色のままになる。

**Why this priority**: 毎回選び直すのは不便なため。

**Independent Test**: 色を選んでアプリを開き直し、同じ色であることを確認する。

**Acceptance Scenarios**:

1. **Given** 色を選んだ端末、**When** アプリを開き直す、**Then** 同じ色になる
2. **Given** ログアウトした後、**Then** ログインの画面も選んだ色のままになる
3. **Given** 一度も選んでいない、**Then** 今と同じ緑になる

### Edge Cases

- 保存した色が読めない、または知らない値の場合は、緑にする
- 赤字や削除などの注意の色は、テーマの色を変えても赤のままにする

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 緑、青、紫、ピンク、オレンジ、グレーの6色から選べる(MUST)。最初は緑
- **FR-002**: 選んだ色は、ボタン、リンク、今日の印、割合の棒など、今緑の場所すべてに使う(MUST)
- **FR-003**: どの色でも、色の上の文字と白地の色の文字が読める濃さにする(MUST)
- **FR-004**: 選んだ色は端末に保存する(MUST)。サーバーには送らない
- **FR-005**: 背景と注意の色は変えない(MUST NOT)
- **FR-006**: Web版とサーバーは変えない(MUST NOT)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: カレンダーから2回の操作で色を変えられる
- **SC-002**: 色を変えた後、緑が残る場所がない
- **SC-003**: 6色すべてで、色の上の白い文字の明暗の比が4.5以上になる
- **SC-004**: 今ある自動テストがすべて通る

## Assumptions

- 色は端末ごとの設定で、グループの他の人には影響しない
- アプリの画面だけが対象で、起動画面とアイコンの色は変えない
