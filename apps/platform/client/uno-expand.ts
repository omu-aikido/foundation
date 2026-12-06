// Temporary migration helper: prints the CSS UnoCSS generates for a class string.
// Usage: bun uno-expand.ts "card flex gap-2 hover:bg-overlay1"
import { createGenerator } from "unocss";
import config from "./uno.config.ts";

const uno = await createGenerator(config);
const { css } = await uno.generate(process.argv.slice(2).join(" "), { preflights: false });
console.log(css.replace(/\/\* layer: [^*]*\*\/\n?/g, ""));
