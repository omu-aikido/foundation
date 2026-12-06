<script setup lang="ts">
  import { css } from "styled-system/css";
  import AdminMenu from "@/components/admin/AdminMenu.vue";

  const layout = css({
    display: "flex",
    flexDirection: "column",
    gap: "6",
    px: { base: "3", md: "6" },
    py: "4",
  });
</script>

<template>
  <div :class="layout">
    <AdminMenu />
    <slot />
  </div>
</template>
