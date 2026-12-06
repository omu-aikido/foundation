import { bundledLicenseListPlugin } from "vite-plugin-third-party-licenses";
import { defineConfig } from "vite-plus";
import { fileURLToPath } from "node:url";
import pandacss from "@pandacss/dev/postcss";
import Icons from "unplugin-icons/vite";
import vue from "@vitejs/plugin-vue";
import vueDevTools from "vite-plugin-vue-devtools";

import { releaseNotesPlugin } from "./releaseNotes.ts";

export default defineConfig({
  plugins: [
    vue(),
    // Uno の presetIcons と同じ 1.8em。
    Icons({ compiler: "vue3", scale: 1.8, defaultClass: "icon" }),
    vueDevTools({
      launchEditor: "zed",
    }),
    bundledLicenseListPlugin(),
    releaseNotesPlugin(),
  ],
  css: {
    postcss: { plugins: [pandacss()] },
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "styled-system": fileURLToPath(new URL("./styled-system", import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      // ゾーンの WAF は URL に `s3` を含むリクエストを 403 にする。base64 のハッシュは
      // まれに `s3` を含み、そのチャンクが読めずに画面が壊れる。hex には `s` が無い。
      output: { hashCharacters: "hex" },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
