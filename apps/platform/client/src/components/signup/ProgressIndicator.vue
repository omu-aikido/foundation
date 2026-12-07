<template>
  <div :class="track" data-testid="progress-indicator">
    <div :class="[label, step === 'basic' ? current : done]" data-testid="step-basic">基本情報</div>
    <div :class="connector" />
    <div
      :class="[label, step === 'personal' ? current : step === 'profile' ? done : pending]"
      data-testid="step-personal"
    >
      個人情報
    </div>
    <div :class="connector" />
    <div :class="[label, step === 'profile' ? current : pending]" data-testid="step-profile">
      プロフィール
    </div>
  </div>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";

  type SignUpStep = "basic" | "personal" | "profile";

  defineProps<{ step: SignUpStep }>();

  const track = css({ display: "flex", alignItems: "center", justifyContent: "center" });
  const label = css({ p: "2", fontSize: "sm", lineHeight: "sm" });
  const current = css({ color: "blue.500", fontWeight: "semibold" });
  const done = css({ color: "green.500" });
  const pending = css({ color: "subtext" });
  const connector = css({
    flex: "1",
    borderTopWidth: "2px",
    borderTopStyle: "solid",
    borderColor: "overlay.1",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "500",
  });
</script>
