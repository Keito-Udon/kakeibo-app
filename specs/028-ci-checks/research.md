# Research: プッシュ時の自動確認(CI)

2026-12-28に公式の説明を確認した(要約を通した確認)。

- 公開リポジトリでは、GitHubの標準の実行環境は無料。大きい実行環境は有料なので使わない。
  [GitHub Actionsの料金](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- PostgreSQLは、仕事に付ける一時的な入れ物(service container)として動かせる。
  [公式の手順](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers)
- `actions/checkout` と `actions/setup-node` の最新の大きな版は、どちらもv7。

**Alternatives considered**: 別のCIのサービス(登録と連携が増える)。このPCで自動実行(空の環境での確認にならない)。
