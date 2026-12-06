<script setup lang="ts">
  import { css } from "styled-system/css";
  import { spinner } from "styled-system/recipes";
  import { useAttrs } from "vue";

  type Status = "loading" | "error" | "empty";

  interface Props {
    status: Status;
    message?: string;
  }

  defineOptions({ inheritAttrs: false });

  defineProps<Props>();
  const attrs = useAttrs();

  const spinnerClass = spinner();
  const loadingText = css({ textStyle: "sub", color: "subtext" });
</script>

<template>
  <div v-if="status === 'loading'" v-bind="attrs" role="status" aria-live="polite" aria-busy="true">
    <div :class="spinnerClass" aria-hidden="true" />
    <p :class="loadingText">{{ message ?? "Loading..." }}</p>
  </div>

  <div v-else-if="status === 'error'" v-bind="attrs" role="alert" aria-live="assertive">
    <slot>{{ message }}</slot>
  </div>

  <div v-else v-bind="attrs" role="status" aria-live="polite">
    <slot>{{ message }}</slot>
  </div>
</template>
