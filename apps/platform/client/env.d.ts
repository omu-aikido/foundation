/// <reference types="vite-plus/client" />
/// <reference types="unplugin-icons/types/vue" />

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;
  export default component;
}

declare module "virtual:release-notes" {
  export interface Release {
    /** Publication date in JST, `YYYY-MM-DD`. */
    date: string;
    title: string;
    changes: readonly string[];
  }

  /** Published GitHub Releases with user-facing changes, newest first. */
  export const releases: readonly Release[];
}
