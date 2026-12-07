<script setup lang="ts">
  import { css } from "styled-system/css";

  defineOptions({ inheritAttrs: false });

  const outer = css({ display: "flex", w: "full", justifyContent: "center", py: "4" });
  const layout = css({ display: "flex", flexDirection: "column", gap: "6" });
  const header = css({ display: "flex", flexDirection: "column", gap: "2" });
  const section = css({ display: "flex", flexDirection: "column", gap: "4" });
  const divider = css({ m: "0" });
</script>

<template>
  <div :class="outer">
    <div v-bind="$attrs" :class="layout">
      <header :class="header">
        <slot name="heading" />
        <slot name="context" />
      </header>

      <div :class="section">
        <slot />
      </div>

      <div v-if="$slots.alternative">
        <slot name="alternative" />
      </div>

      <footer v-if="$slots.continuation" :class="section">
        <hr :class="divider" />
        <slot name="continuation" />
      </footer>
    </div>
  </div>
</template>
