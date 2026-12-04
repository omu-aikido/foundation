# 開発環境と秘密情報

平文の環境ファイルとAGE identityはGit管理しません。開発環境ファイルの暗号化済み版は `secrets/` にあります。対象ファイル、recipient、必須キーは [`secrets/development/targets.ts`](../secrets/development/targets.ts)、共通処理は [`scripts/env.ts`](../scripts/env.ts) が定義します。

## AGE identity

AGE identityはリポジトリ外に置きます。既定では `~/.config/age/keys.txt`、次に `~/.config/age/identity.age` を探します。別の場所を使う場合は `AGE_IDENTITY_FILE` にパスを設定してください。`~` と `~/...` も利用できます。

## 復号・暗号化

通常の開発起動では `vp run dev:platform` がPlatformのClient・Server・E2E用ファイルを、`vp run dev:site` がSite用ファイルを扱います。どちらも不足しているファイルだけを復号し、既存の平文を上書きしません。

明示的に全対象を処理するコマンド:

```sh
bun secrets/development/targets.ts decrypt
bun secrets/development/targets.ts encrypt
```

明示的な復号は既存の平文ファイルも置き換えます。暗号化は全対象の平文ファイルが必要です。

これらのコマンドはCloudflareへのsecret登録やdeployを行いません。Worker secretの宣言は各アプリの `cloudflare.config.ts` で管理します。公開用環境変数にsecretを設定しないでください。
