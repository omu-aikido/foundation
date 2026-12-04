<script setup lang="ts">
  const props = defineProps<{ error: { statusCode?: number } }>();
  const statusCode = props.error.statusCode ?? 404;
  const notFound = statusCode === 404;

  useSeoMeta({
    title: notFound
      ? "404 - ページが見つかりません | 大阪公立大学合氣道部"
      : `${statusCode} - ページを表示できませんでした | 大阪公立大学合氣道部`,
    robots: "noindex",
  });
</script>

<template>
  <NuxtLayout>
    <ErrorPanel :status-code="statusCode" />
  </NuxtLayout>
</template>
