# foundation

大阪公立大学合氣道部の公式サイトと、活動記録・アカウント管理を担うプラットフォームのモノレポです。Bun workspaces と Vite+ を共通の開発基盤とし、各アプリを独立した Cloudflare Worker として管理します。

## 開発を始める

必要な Bun と Node.js のバージョンはルートの `package.json`（`packageManager`、`engines`）にあります。ルートで `vp install` を実行します。開発ツール・共有パッケージ・Site・Platformの依存関係は、ルートの1つのロックファイルで管理します。開発用環境変数の準備、起動・検証・PRの手順はLinearのドキュメントにあります。

```sh
vp run dev:site
vp run dev:platform
```

## ブランチとリリース

変更は `main` を base とする GitHub PR で取り込みます。`main` へのマージではデプロイされず、GitHub Releaseの公開でデプロイが始まります。エージェントは `main` をマージまたはpushせず、Releaseも公開しません。

## ドキュメント

開発・検証・ブランチ運用、環境変数と秘密情報、構成方針のドキュメントはLinear（omu-aikidoチームの文書 `Foundation`）にあります。
