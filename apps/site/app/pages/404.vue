<script setup lang="ts">
  // Prerendered as the Worker's 404 response (see server/utils/static-not-found.ts). It is a
  // real route, outside navigation, so the HTML is complete without client JS.
  definePageMeta({ title: "404 - ページが見つかりません" });
  useSeoMeta({ robots: "noindex" });
</script>

<template>
  <ErrorPanel :status-code="404" />
</template>
