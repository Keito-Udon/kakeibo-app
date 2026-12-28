# Feature Specification: プッシュ時の自動確認(CI)

**Feature Branch**: `028-ci-checks`

**Created**: 2026-12-28

**Status**: Draft

**Input**: GitHubにプッシュするたびに、手で実行している確認が自動で動くようにする。チェックシートの
「pushのたびに、LintとテストとビルドがCIで動くようにする」。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 壊れたらすぐ分かる (Priority: P1)

開発者は、プッシュした後、GitHubの画面で成功か失敗かと、失敗した確認の内容を見られる。

**Independent Test**: プッシュして、GitHubの画面ですべての確認が成功と表示されることを確認する。

**Acceptance Scenarios**:

1. **Given** どのブランチでも、**When** プッシュする、**Then** 自動で確認が始まる
2. **Given** 確認が失敗した、**Then** どの確認のどのテストで失敗したかが、記録で分かる
3. **Given** 変更の取り込みの依頼(プルリクエスト)、**Then** 同じ確認が動く

---

### User Story 2 - 失敗は本物の不具合を意味する (Priority: P2)

コードに問題がないのに、たまに失敗するテストをなくす。

**Independent Test**: 単体テストを続けて5回実行して、すべて成功することを確認する。

**Acceptance Scenarios**:

1. **Given** テストを同時に実行する、**Then** ログインの記録のテストが、他のテストの片付けで失敗しない

### Edge Cases

- 秘密の値(本番の鍵やパスワード)は、リポジトリにも記録にも置かない。確認で使う値は、その場で作る使い捨てにする
- 確認が終わらない場合は、時間の上限で打ち切る

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: プッシュとプルリクエストで、自動の確認を動かす(MUST)
- **FR-002**: 確認は、書き方(lint)、型、単体テスト、ビルド、ブラウザのテスト、アプリ側の型にする(MUST)
- **FR-003**: データベースは確認のたびに空から作る(MUST)。開発や本番のデータは使わない
- **FR-004**: 秘密の値を必要としない(MUST NOT)
- **FR-005**: 時々失敗する単体テストを直す(MUST)
- **FR-006**: 追加の費用をかけない(MUST NOT)
- **FR-007**: READMEに、何が自動で確認されるかと、結果の見方を書く(MUST)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: プッシュから15分以内に、結果が分かる
- **SC-002**: 問題のない状態のコードで、確認が成功する
- **SC-003**: 単体テストを5回続けて実行して、すべて成功する

## Assumptions

- GitHubの公開リポジトリでは、標準の自動実行の環境を無料で使える(計画で公式の説明を確認する)
- アプリの配布用の組み立てと、本番サーバーへの反映は、この機能に含めない
- 失敗しても、プッシュは止まらない。結果を知らせるだけ
