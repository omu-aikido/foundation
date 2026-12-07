<script setup lang="ts">
  import { Show } from "@clerk/vue";
  import { css } from "styled-system/css";
  import SidePanel from "./SidePanel.vue";

  const header = css({
    top: "0",
    m: "0",
    display: "flex",
    w: "full",
    alignItems: "center",
    justifyContent: "space-between",
    userSelect: "none",
  });
  const logo = css({ w: "8", h: "8", m: "4" });
</script>

<template>
  <header :class="header" data-testid="header-container">
    <RouterLink to="/" data-testid="header-logo-link">
      <img :class="logo" src="/favicon.svg" alt="Logo" data-testid="header-logo" />
    </RouterLink>
    <Show when="signed-in">
      <SidePanel />
    </Show>
  </header>
</template>
