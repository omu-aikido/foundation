# 開発

## 前提

- Bun と Node.js のバージョンはルートの `package.json`（`packageManager`、`engines`）に従います。Cloudflare CLI を使う処理にも同じNode.jsを使用します。
- 依存関係はルートで `vp install` を実行して導入します。ロックファイルはルートの `bun.lock` だけです。

開発用環境変数の作成・暗号化の手順は[環境設定](environment.md)を参照してください。

## Workers Builds

Workers Buildsでは以下を設定します。Build variablesでBun・Node.jsのバージョンを指定しないため、ビルドはビルドイメージ既定のバージョンで動き、ルートの `package.json` と一致するとは限りません。buildコマンドはルートのロックファイルから対象アプリの依存だけを導入します。Cloudflareのビルド環境ではVite+のグローバル導入を前提にせず `bun install` を使います。現在の設定は `cf builds workers get <script tag>` で確認できます。

| 設定           | Site                                                                                     | Platform                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Root directory | `apps/site`                                                                              | `apps/platform`                                                                              |
| Build command  | `(cd ../.. && bun install --frozen-lockfile --filter official-site) && bun run cf-build` | `(cd ../.. && bun install --frozen-lockfile --filter './apps/platform/**') && bun run build` |
| Deploy command | `bunx --no-install cf deploy --prebuilt`                                                 | `cd server && bunx --no-install cf deploy --prebuilt`                                        |

PlatformのbuildはClient、Serverの順に実行します。ClientのVite設定はmodule runnerで読み込み、workspaceの共有TypeScriptプラグインも変換します。上記のDeploy commandは実際のデプロイ用です。ローカル検証には既存の `vp run deploy:site` / `vp run deploy:platform`（`--dry-run`）を使用してください。

Workers Buildsの設定仕様は[Build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)と[Deploy Hooks](https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/)を参照してください。

ビルドはpushではなくDeploy Hookで起動します。`.github/workflows/deploy.yml` がGitHub Releaseの公開ごとに両方のWorkerのHookを呼びます。プレリリースではデプロイしません。HookはタグではなくWorkerに設定したブランチ（`main`）のHEADをビルドするため、ReleaseのタグがHEADを指していないとworkflowは失敗します。失敗したReleaseは、ノートに残らないよう削除してから作り直します。手動で実行すると、確認なしに両方のWorkerをビルドします。CloudflareではWorkerごとに `main` ブランチのDeploy Hookを作り、URLをGitHubの `deploy` environmentのsecretに登録します。environmentのデプロイ対象は `main` ブランチと `v*` タグに限ります。Git連携はHookに必要なので切らず、各Workerの自動ビルド（ビルド設定の `auto_build_enabled`）だけを無効にします。build watch pathsはpushビルド専用なので使いません。

`omu-aikido.com` ゾーンのWAFは、URLに `s3`（大文字小文字を問わない）を含むリクエストを403にします。このためSiteとPlatformのクライアントは、ビルド資産のハッシュを `s` を含まないhexで出力します。`@nuxt/fonts` のフォントのファイル名はbase64urlのハッシュで変えられないため、名前に `s3` を含むフォントはWAFのルールを見直すまで配信されません。

## 開発と検証

開発・検証のコマンドはroot `vite.config.ts` の `run.tasks` と root `package.json` の `scripts` にあり、`vp run <task>` で実行します。`dev:site` と `dev:platform` は、必要な `.env` がない場合だけ暗号化ファイルから復号し、既存の平文ファイルを保護して起動します。build・test・typecheckはローカル検証で、deployやCloudflareリソース変更は行いません。

`.vue` を含むworkspaceの型検査は、`tsrs` に `vize` のcontent mapperを渡して行います。`contentMappers` は `tsconfig.vue.json` だけに置きます。`tsconfig.json` に置くと、type-awareなlintが `--runExternalCode` なしで読み込み、tsconfigエラーになるためです。

Siteのページタイトルと説明文はVueページの `definePageMeta`、生成コンテンツのページは `apps/site/content/pages/` のfrontmatterで管理します。

SiteのWorker previewはSite build後に `cd apps/site && bun run preview` で起動します。Build/previewの詳細は[アーキテクチャ方針](architecture-plan.md)を参照してください。

## GitHub PR とリリース

- 通常の作業ブランチから `dev` をbaseとするPRを作成します。`ci.yml` が `dev` / `main` 宛てPRを検証します。
- `dev` が変更を統合するブランチです。`main` へ直接通常変更を取り込まず、リリースの準備として `dev` から `main` へのPRを作成します。`main` へのマージだけではデプロイされません。
- リリースは、`main` のHEADに `v*` タグを付けたGitHub ReleaseをWebか `gh release create` で公開して行います。例: `gh release create v2026.12.05 --target main --title "<見出し>" --notes-file <本文>`。Actionsからは作りません（`GITHUB_TOKEN` で作ったReleaseはworkflowを起動しないため）。
- 明示的なリリース許可を得るまで、エージェントは `main` をマージまたはpushせず、Releaseも公開してはいけません。
- CIのbuild/testはローカル検証であり、deployを実行しません。

### リリースノート

Platformの `/releases` は、ビルド時にGitHub Releases APIから公開済みのReleaseを取得して表示します。Releaseのタイトルが見出し、公開日（日本時間）が日付になります。本文のうち最初の見出しより前にある箇条書き（`- `）だけを利用者向けの変更として載せ、見出しより後（自動生成のPR一覧など）は載せません。箇条書きがないReleaseとプレリリースは載せません。取得は認証なしで行い（環境変数 `GITHUB_TOKEN` があればそれを使い、CIでは渡しています）、失敗するとビルドも失敗します。その場合や、公開後に本文を直した場合は、Deploy workflowを手動で実行します。GitHub Releaseに移す前のノートは `apps/platform/client/src/lib/legacyReleases.ts` に固定しています。

本文の例:

```markdown
- サインアップで、パスワードをもう一度入力しなくても次へ進めるようになりました。
- 管理メニューで、今開いているページが分かるようにしました。

## What's Changed

（自動生成のPR一覧）
```

## 作業ディレクトリ

通常のGit worktreeを使ってください。Nitroが `.git` を除外するため、`.git` 内に置いたworktreeではauto-importsの解決が崩れ、buildできないことがあります。h5iの既定boxはこの構成と互換性がなく、buildには使えません。
