<script setup lang="ts">
  import { css } from "styled-system/css";

  const page = css({
    display: "flex",
    minH: "screen",
    alignItems: "center",
    justifyContent: "center",
    bg: "base",
    p: "4",
  });
  const content = css({ w: "full", maxW: "lg", textAlign: "center" });
  const illustration = css({ mx: "auto", mb: "8", w: "full", h: "auto" });
  const heading = css({ mb: "4", textStyle: "heading1", color: "text" });
  const lead = css({ mb: "8", color: "subtext" });
  const homeLink = css({
    display: "inline-block",
    px: "6",
    py: "3",
    borderRadius: "lg",
    bg: "blue.500",
    color: "white",
    fontWeight: "medium",
    textDecoration: "none",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "blue.600" },
  });
</script>

<template>
  <div :class="page" data-testid="not-found-page">
    <div :class="content">
      <img src="../assets/404 NotFound.webp" alt="404 Not Found" :class="illustration" />
      <h1 :class="heading">ページが見つかりません</h1>
      <p :class="lead">お探しのページは存在しないか、移動した可能性があります。</p>
      <RouterLink to="/" :class="homeLink"> トップに戻る </RouterLink>
    </div>
  </div>
</template>
