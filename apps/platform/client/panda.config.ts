import { defineConfig } from "@pandacss/dev";
import { preset } from "design-tokens/preset";

import { recipes } from "./panda.recipes.ts";

// presetWind4 の oklch。platform の Uno クラスが使っていた段階だけ置く。
const zinc50 = "oklch(98.5% 0 0)";
const zinc100 = "oklch(96.7% 0.001 286.375)";
const zinc200 = "oklch(92% 0.004 286.32)";
const zinc300 = "oklch(87.1% 0.006 286.286)";
const zinc600 = "oklch(44.2% 0.017 285.786)";
const zinc700 = "oklch(37% 0.013 285.805)";
const zinc800 = "oklch(27.4% 0.006 286.033)";
const zinc900 = "oklch(21% 0.006 285.885)";
const zinc950 = "oklch(14.1% 0.005 285.823)";

function modeColor(base: string, dark: string) {
  return { value: { base, _dark: dark } };
}

export default defineConfig({
  presets: ["@pandacss/preset-base", preset],
  preflight: true,
  // Uno の reset と Panda の preflight で描き方が違うところを戻す。site の panda.config.ts と同じ。
  globalCss: {
    "h1, h2, h3, h4, h5, h6": { textWrap: "wrap" },
    "p, h1, h2, h3, h4, h5, h6": { overflowWrap: "normal" },
    "html, :host": {
      WebkitFontSmoothing: "auto",
      MozOsxFontSmoothing: "auto",
      // wind4 の reset の既定フォント。Panda の preflight は別の並び。
      fontFamily:
        '[ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"]',
    },
    "::selection": { backgroundColor: "revert", color: "revert" },
    "button, input, optgroup, select, textarea, ::file-selector-button": {
      borderRadius: "0",
      opacity: "1",
    },
    // index.html の body に付いていた bg-base。Panda は index.html を走査しない。
    body: { bg: "base" },
    // wind4 の reset の日付欄。無いと Chromium の既定の余白で date の input が 2px 高くなる。
    "::-webkit-date-and-time-value": { minHeight: "[1lh]", textAlign: "inherit" },
    "::-webkit-datetime-edit": { display: "inline-flex" },
    "::-webkit-datetime-edit-fields-wrapper": { p: "0" },
    "::-webkit-datetime-edit, ::-webkit-datetime-edit-year-field, ::-webkit-datetime-edit-month-field, ::-webkit-datetime-edit-day-field, ::-webkit-datetime-edit-hour-field, ::-webkit-datetime-edit-minute-field, ::-webkit-datetime-edit-second-field, ::-webkit-datetime-edit-millisecond-field, ::-webkit-datetime-edit-meridiem-field":
      { py: "0" },
    // presetIcons は要素に subtext の色を付け、マスクの div はブロックだった。
    ".icon": { display: "block", color: "subtext" },
  },
  strictTokens: true,
  strictPropertyValues: true,
  theme: {
    extend: {
      tokens: {
        // Uno の theme.colors と、クラスで直接書いていた Tailwind の色。
        colors: {
          white: { value: "#fff" },
          black: { value: "#000" },
          red: {
            50: { value: "oklch(97.1% 0.013 17.38)" },
            500: { value: "oklch(63.7% 0.237 25.331)" },
            600: { value: "oklch(57.7% 0.245 27.325)" },
            900: { value: "oklch(39.6% 0.141 25.723)" },
          },
          blue: {
            50: { value: "oklch(97% 0.014 254.604)" },
            500: { value: "oklch(62.3% 0.214 259.815)" },
            600: { value: "oklch(54.6% 0.245 262.881)" },
            700: { value: "oklch(48.8% 0.243 264.376)" },
          },
          green: { 500: { value: "oklch(72.3% 0.219 149.579)" } },
          yellow: {
            400: { value: "oklch(85.2% 0.199 91.936)" },
            500: { value: "oklch(79.5% 0.184 86.047)" },
          },
          amber: {
            500: { value: "oklch(76.9% 0.188 70.08)" },
            700: { value: "oklch(55.5% 0.163 48.998)" },
          },
          indigo: { 500: { value: "oklch(58.5% 0.233 277.117)" } },
          slate: { 400: { value: "oklch(70.4% 0.04 256.788)" } },
          orange: { 400: { value: "oklch(75% 0.183 55.934)" } },
          // Discord のブランド色。
          discord: { value: "#5865f2" },
          discordHover: { value: "#4752c4" },
          rank: {
            1: { value: "#facc15" },
            2: { value: "#94a3b8" },
            3: { value: "#fb923c" },
          },
        },
        sizes: {
          14: { value: "3.5rem" },
          60: { value: "15rem" },
          72: { value: "18rem" },
          96: { value: "24rem" },
          md: { value: "28rem" },
          lg: { value: "32rem" },
          "7xl": { value: "80rem" },
          "1/3": { value: "33.3333333333%" },
          screen: { value: "100vh" },
          "50dvh": { value: "50dvh" },
        },
        // wind4 の rounded-md。preset の md は wind4 の `rounded`（0.25rem）。platform の `rounded` は sm で書く。
        radii: {
          md: { value: "0.375rem" },
        },
        zIndex: {
          20: { value: "20" },
          60: { value: "60" },
        },
        durations: {
          fast: { value: "150ms" },
          normal: { value: "200ms" },
          slow: { value: "300ms" },
          500: { value: "500ms" },
        },
        easings: {
          // --transition-* の cubic-bezier。wind4 の既定の ease と同じ。
          default: { value: "cubic-bezier(0.4, 0, 0.2, 1)" },
          in: { value: "cubic-bezier(0.4, 0, 1, 1)" },
          out: { value: "cubic-bezier(0, 0, 0.2, 1)" },
        },
        // ring-2。blue-500 と、input-base の blue-500/50。
        shadows: {
          focusRing: { value: "0 0 0 2px {colors.blue.500}" },
          focusRingSoft: {
            value: "0 0 0 2px color-mix(in oklab, {colors.blue.500} 50%, transparent)",
          },
        },
        animations: {
          pulse: { value: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite" },
        },
      },
      // main.css の --color-*。site の design-tokens と値が違うので、見た目を変えないよう別名で置く。
      semanticTokens: {
        colors: {
          base: modeColor(zinc50, zinc950),
          surface: {
            0: modeColor("#fff", zinc900),
            1: modeColor(zinc100, zinc800),
          },
          overlay: {
            0: modeColor(zinc200, zinc700),
            1: modeColor(zinc300, zinc600),
          },
          subtext: modeColor(zinc600, zinc300),
          text: modeColor(zinc900, zinc50),
        },
      },
      // wind4 の text-sm などは line-height も付ける。heading-1 / heading-2 / form-label / text-sub。
      textStyles: {
        heading1: { value: { fontSize: "2xl", lineHeight: "2xl", fontWeight: "bold" } },
        heading2: { value: { fontSize: "xl", lineHeight: "xl", fontWeight: "bold" } },
        label: { value: { fontSize: "sm", lineHeight: "sm", fontWeight: "medium" } },
        sub: { value: { fontSize: "sm", lineHeight: "sm" } },
      },
      recipes,
      keyframes: {
        pulse: { "50%": { opacity: "0.5" } },
      },
    },
  },
  importMap: "styled-system",
  include: ["./src/**/*.{vue,ts}"],
  exclude: [],
  outdir: "styled-system",
});
