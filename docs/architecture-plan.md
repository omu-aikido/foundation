# foundationの構成方針

## 目的

公式サイトとRecordプラットフォームを一つのBun/Vite+ monorepoで管理しつつ、アプリごとの実行・デプロイ単位を保つ。共有コードはアプリの親階層ではなく、独立workspace packageとして管理する。

## 現在の配置

- `apps/site`: Nuxt / Nitroによる公式サイト
- `apps/platform/client`: Vue SPA
- `apps/platform/server`: Hono API / Cloudflare Worker
- `apps/platform/tests/e2e`: Platform E2E環境ファイル
- `packages/database`: Tursoローカル開発とDrizzle migrations
- `packages/record-domain`: Recordの共有型・schema・ロジック
- `packages/design-tokens`: Siteと共有UI向けのPanda preset（トークン、text style、recipe）。パレット色を直接書ける `@pandacss/preset-panda` は使わない
- `packages/lot-aikido`: 抽選機能のUI・composable・技データ
- `packages/randori-timer`: 乱取りタイマーのUI・composable・音声処理
- `packages/vite-plugin-third-party-licenses`: third-party license一覧を出力するVite plugin
- `scripts/platform`: Recordの開発・build補助
- `scripts/site`: Siteの開発補助

依存関係はrootの1つのBun workspaceで管理する。root共通コマンドのtask定義とVite+のlint・formatなどtoolchain設定はroot `vite.config.ts` に置く。app側のVite設定には各app固有のbuild/dev-server設定のみを置き、アプリ固有の依存とscriptは各アプリの `package.json` に置く。

## Site styles

SiteのスタイルはPandaCSSだけである。Siteの画面と `packages/lot-aikido`、`packages/randori-timer` のUIはPandaで書く。アイコンは `unplugin-icons` がビルド時に `@iconify-json/ri` からSVGコンポーネントを作り、`~icons/ri/*` をimportする。大きさは1emで、表示は `inline-block`、色は `currentColor` である。`noScripts` のページにもSSRのHTMLへSVGが入る。packagesはNuxtの `~~` を使わず `styled-system/*` をimportし、siteのaliasが `apps/site/styled-system` へ解決する。Pandaの `importMap` は `~~/styled-system` と `styled-system` の両方を見る。Pandaは `design-tokens` の preset と `strictTokens` を使い、リセットはPandaの preflight である。`global.css` の要素指定はPandaの `base` レイヤーに置く。`<section>` の既定の余白と `html` の背景・文字色はPandaの `globalCss` が持つ。Markdownから生成したリンクには `data-link` を付け、Pandaの `prose` recipe が色と外部リンクの印を付ける。`apps/site/styled-system` は `panda codegen` の生成物であり、Gitには含めない。Webフォントは `@nuxt/fonts` がビルド時に取得し、外部オリジンへ接続せずサイト自身から配信する。

## Site rendering

SiteはNuxtのSSRを基本とする。公開ページとツール、予定表のページはすべてprerenderしてassetsとして配信し、本番のWorkerではページを描画しない（Nuxtのレンダラーを読み込まない）。予定表のページは `/__calendar` から予定をクライアントで取得し、表示する期間（今日、月表示のクエリ）もクライアントで決める。route別のCSR overrideと重複したprerender ruleは設けない。動きのない静的ページはrouteRulesの`noScripts`でクライアントJSなしに配信し、ホーム、お問い合わせ、予定表、各ツールはJSを維持する。security headersは`/**`のrouteRulesが個別ルールへマージされたまま、生成するCloudflare `_headers`でもSSR/asset双方に適用し、APIの`no-store`とNuxt SEO metadataも維持する。JSのないページ間の遷移は、reduced motionを望まない閲覧者に対してCSSのcross-document view transitionで切り替える。ブラウザAPIが必要なtimer/audio機能はmount後に初期化し、lotAikidoの乱数seedはSSR hydration後にshuffleしてサーバーと初期HTMLを一致させる。

## Site security contract

お問い合わせAPIのbody上限、予定表ICS feedの時間・サイズ上限、CSPは `apps/site/tests/contact-api.test.ts`、`calendar.test.ts`、`security-headers.test.ts` が仕様である。

## Cloudflare build

SiteはNuxtのNitro `cloudflare_module` presetを使い、prerender済みのページはassetsとして配信する。Workerが自前で応答するのは `/api/**`、`/__calendar`、`/sitemap.xml`、`/sitemap-index.xml` だけで、これ以外でassetsに存在しないパスは、`server/middleware/static-not-found.ts` がprerender済みの `/404`（`app/pages/404.vue`。`error.vue` と同じ `ErrorPanel` をJSなしで配信する）をASSETS bindingから404で返す。スキャナーのリクエストでNuxtのレンダラーを読み込まないためで、新しいサーバールートは `server/utils/static-not-found.ts` の許可リストに加える（`tests/static-not-found.test.ts`）。devとprerender中はこのmiddlewareを通さず、通常どおりNuxtが描画する。Nitro `compiled` hookは同じ `apps/site/cloudflare.config.ts` のWorker設定を使い、Nitroのserver/public出力をBuild Output Specification v1 (`apps/site/.cloudflare/output/v1`)として配置する。Worker manifestはpartial形式とし、module inventoryはcf CLIのreaderにbundleから解決させる。

この橋渡しはSiteの `package.json` で指定する `cf` バージョンに要求されるBuild Outputに合わせたもので、Site testsは生成物の配置と設定を検査し、`cf deploy --prebuilt --dry-run` がreaderとの互換性を検証する。Local Worker previewはWranglerの `--experimental-new-config` で同じ `cloudflare.config.ts` を読み、Nitro出力と `.output/public` を使う。Cloudflare CLI・Nitro更新時はこの契約を再確認する。

## 設定と運用境界

- Worker runtime設定は各アプリの `cloudflare.config.ts` を正本にする。Site previewは `wrangler dev --experimental-new-config --local` で同じ設定を読み、remote bindingsを無効にしてWorkerを起動する。Wranglerのasset directoryは `.output/public` をCLI optionで渡すため、Siteに別のWrangler config fileは置かない。Platform serverの `wrangler.config.ts` はclient assets directoryを設定するtooling補助で、cf Build Output生成に必要なため維持する。
- Site Worker (`site`) は `omu-aikido.com`、Platform Worker (`platform`) は `app.omu-aikido.com` を使用する。既存の各Workerにデプロイし、設定済みのcustom domainを維持する。
- ローカル `.env` とAGE identityはGit管理しない。詳細は[環境設定](environment.md)を参照する。
- build・test・typecheckはローカル検証であり、deploy、Cloudflareリソース操作、DB変更を含めない。
