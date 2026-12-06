<template>
  <div :class="screen">
    <div class="i-lucide:loader-circle" :class="loader" aria-hidden />
  </div>
  <p :class="hint">
    画面が切り替わらない場合は
    <RouterLink :to="redirectUrl" :class="link"> こちら </RouterLink>
  </p>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import { RouterLink } from "vue-router";

  const props = defineProps({
    redirectUrl: {
      type: String,
      default: "/",
    },
  });

  const screen = css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    w: "full",
    h: "50dvh",
  });
  const loader = css({ fontSize: "2xl", lineHeight: "2xl", _motionSafe: { animation: "spin" } });
  const hint = css({ textStyle: "sub", color: "subtext", textAlign: "center" });
  const link = css({
    color: "blue.500",
    textDecorationLine: "underline",
    textUnderlineOffset: "4px",
    _hover: { color: "blue.600" },
  });
</script>
