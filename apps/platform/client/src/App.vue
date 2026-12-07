<script setup lang="ts">
  import { css } from "styled-system/css";
  import AppFooter from "./components/pages/AppFooter.vue";
  import AppHeader from "./components/pages/AppHeader.vue";
  import ErrorBoundary from "./components/common/ErrorBoundary.vue";
  import { VueQueryDevtools } from "@tanstack/vue-query-devtools";

  const isDev = import.meta.env.DEV;

  const main = css({
    flexGrow: "1",
    w: "full",
    maxW: "7xl",
    minH: "[calc(100dvh - 150px)]",
    mx: "auto",
    px: { base: "2", md: "4" },
    py: { md: "8" },
  });
</script>

<template>
  <ErrorBoundary>
    <AppHeader />
    <main :class="main">
      <RouterView />
    </main>
    <AppFooter />
    <VueQueryDevtools v-if="isDev" />
  </ErrorBoundary>
</template>
