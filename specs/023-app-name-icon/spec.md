# Feature Specification: アプリの名前とアイコン

**Feature Branch**: `023-app-name-icon`

**Created**: 2026-12-27

**Status**: Draft

**Input**: アプリの名前を「さいふの輪」にし、アイコンはA案(3色の輪と円マーク)にする。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - どこでも同じ名前 (Priority: P1)

利用者は、アプリ、Web版、利用規約、プライバシーポリシーのどこでも「さいふの輪」という名前を見る。

**Why this priority**: 名前が場所によって違うと、別のサービスに見えるため。

**Independent Test**: 各画面を開いて、仮の名前が残っていないことを確認する。

**Acceptance Scenarios**:

1. **Given** Web版のどの画面でも、**Then** タブの名前は「さいふの輪」
2. **Given** 利用規約とプライバシーポリシー、**Then** サービス名は「さいふの輪」で、更新日が新しくなっている
3. **Given** アプリで、グループに入っていない、**Then** 見出しは「さいふの輪」
4. **Given** ホーム画面に入れたアプリ、**Then** アイコンの下に「さいふの輪」と出る

---

### User Story 2 - 自分たちのアイコン (Priority: P2)

アプリのアイコンと起動の画面が、初期の見本ではなくA案になる。

**Why this priority**: 見本の絵のままでは公開できないため。

**Independent Test**: アイコンの画像を確認し、起動の画面に出ることを確認する。

**Acceptance Scenarios**:

1. **Given** アプリのアイコン、**Then** A案で、透明の部分がなく、1024×1024
2. **Given** アプリを起動する、**Then** 起動の画面にA案の絵が出る
3. **Given** Web版のタブ、**Then** A案の小さいアイコンが出る

### Edge Cases

- テーマ色を変えても、アイコンと起動の画面は緑のままにする
- グループ名は、利用者が付けた名前のまま表示する

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: サービスの名前は、すべての場所で「さいふの輪」にする(MUST)。説明の文の「共有家計簿」は残してよい
- **FR-002**: 規約とポリシーの更新日を直す(MUST)
- **FR-003**: アプリのアイコンと起動の画面、Web版のタブのアイコンをA案にする(MUST)
- **FR-004**: ログインの状態や保存した内容に影響を与えない(MUST NOT)
- **FR-005**: アプリとWeb版のログイン画面に、マークと「さいふの輪」を表示する(MUST)(公開後の確認で追加)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 仮の名前や見本のアイコンが残る場所が0か所
- **SC-002**: 利用者が、ホーム画面の大きさでもアイコンを見分けられる
- **SC-003**: 今ある自動テストがすべて通る(名前を確かめるテストは、新しい名前に直す)

## Assumptions

- 名前の使用可否(App Storeの重複、商標)は、利用者が公開の前に確認する
- App Storeの掲載の文や画像は、この機能では作らない
- ホーム画面のアイコンと名前は、配布用に組み立てたアプリで反映される。Expo Goでは確認できる範囲が限られる
