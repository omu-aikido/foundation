<script setup lang="ts">
  import { css } from "styled-system/css";

  withDefaults(defineProps<{ variant?: "full" | "compact" }>(), {
    variant: "full",
  });

  const stack = css({ display: "flex", flexDirection: "column", gap: "4" });
  const actions = css({ display: "flex", flexWrap: "wrap", gap: "3", pt: "2" });
  const fullActions = css({
    "& > *": { minW: "0", flexGrow: "1", flexShrink: "1", flexBasis: "32" },
  });
  const compactActions = css({ justifyContent: "flex-end" });
</script>

<template>
  <div :class="stack">
    <div :class="stack">
      <slot name="fields" />
    </div>
    <div v-if="$slots.feedback" :class="stack">
      <slot name="feedback" />
    </div>
    <div
      v-if="$slots.secondary || $slots.primary"
      :class="[actions, variant === 'full' ? fullActions : compactActions]"
    >
      <slot name="secondary" />
      <slot name="primary" />
    </div>
  </div>
</template>
