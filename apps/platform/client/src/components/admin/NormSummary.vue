<template>
  <div :class="summary">
    <div :class="header">
      <div :class="titleRow">
        <span :class="title">昇級・昇段進捗</span>
      </div>
      <span :class="sub">{{ norm.progress }}%</span>
    </div>
    <div :class="track">
      <div :class="bar" :style="{ width: `${norm.progress}%` }" />
    </div>
    <div :class="counts">
      <div :class="count">
        <div :class="sub">現在の級での稽古</div>
        <div :class="value">{{ norm.current }} 回</div>
      </div>
      <div :class="count">
        <div :class="sub">次の審査まで必要</div>
        <div :class="value">{{ norm.required }} 回</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import type { AdminNormSummaryType } from "record-domain";

  defineProps<{ norm: AdminNormSummaryType }>();

  const summary = css({ display: "flex", flexDirection: "column", gap: "3" });
  const header = css({ display: "flex", alignItems: "center", justifyContent: "space-between" });
  const titleRow = css({ display: "flex", alignItems: "center", gap: "2" });
  const title = css({ fontSize: "sm", lineHeight: "sm", fontWeight: "medium", color: "text" });
  const sub = css({ textStyle: "sub", color: "subtext" });
  const track = css({
    w: "full",
    h: "2",
    overflow: "hidden",
    bg: "overlay.1",
    borderRadius: "full",
  });
  const bar = css({
    h: "full",
    bg: "blue.500",
    borderRadius: "full",
    transitionProperty: "width",
    transitionTimingFunction: "default",
    transitionDuration: "slow",
  });
  const counts = css({
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "2",
    fontSize: "sm",
    lineHeight: "sm",
  });
  const count = css({ px: "3", py: "2", bg: "overlay.0", borderRadius: "md" });
  const value = css({ fontWeight: "medium", color: "text" });
</script>
