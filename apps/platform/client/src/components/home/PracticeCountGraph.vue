<script setup lang="ts">
  import { computed } from "vue";
  import type { PracticeCountData } from "record-domain";
  import { css } from "styled-system/css";
  import { panel } from "styled-system/recipes";
  import UiStatus from "@/components/ui/UiStatus.vue";
  import { buildPromotionProgressFromPracticeCount, translateGrade } from "record-domain";

  interface Props {
    practiceData: PracticeCountData | null;
    currentGrade: number;
    loading?: boolean;
    error?: string | null;
  }

  const props = withDefaults(defineProps<Props>(), {
    loading: false,
    error: null,
  });

  const targetGrade = computed(() => {
    const grade: number = props.currentGrade;
    return nextGrade(grade);
  });

  const nextGrade = (grade: number): number => {
    switch (grade) {
      case 5:
      case 4:
        return 3;
      case 3:
      case 2:
        return 1;
      case 1:
        return -1;
      case 0:
        return 5;
      default:
        return grade - 1;
    }
  };

  const promotionType = computed(() => {
    const grade = props.currentGrade;
    return grade <= 1 ? (grade === 0 ? "昇級" : "昇段") : "昇級";
  });

  const promotionProgress = computed(() => {
    if (!props.practiceData) return null;
    return buildPromotionProgressFromPracticeCount(
      props.currentGrade,
      props.practiceData.practiceCount,
    );
  });

  const requiredCount = computed(() => promotionProgress.value?.required ?? 0);

  const needToNextGrade = computed(() => {
    if (!promotionProgress.value) return 0;
    return Math.max(0, promotionProgress.value.required - promotionProgress.value.current);
  });

  const progressPercentage = computed(() => promotionProgress.value?.progress ?? 0);

  const progressComment = computed(() => {
    const progressComments = [
      "まだ始まったばかりです。焦らずコツコツ続けましょう！",
      "少し進みました！この調子！",
      "順調なスタートです。",
      "良いペースです。",
      "着実に積み重ねています。",
      "半分近くまで来ました！",
      "折り返し地点です。",
      "後半戦、集中していきましょう！",
      "ゴールが見えてきました。",
      "あと少しで達成です！",
      "もうすぐ目標達成！",
      "素晴らしい！達成目前です。",
    ];
    const commentIndex = Math.min(11, Math.floor((progressPercentage.value / 100) * 12));
    return progressComments[commentIndex];
  });

  const root = css({ w: "full" });
  const errorStatus = css({ py: "8", textAlign: "center" });
  const errorText = css({ fontSize: "sm", lineHeight: "sm", color: "red.500" });
  const details = [panel(), css({ userSelect: "none" })];
  const summary = css({
    borderRadius: "lg",
    cursor: "pointer",
    listStyleType: "none",
    "&::-webkit-details-marker": { display: "none" },
  });
  const summaryBody = css({
    display: "flex",
    w: "full",
    cursor: "pointer",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  });
  const headline = css({
    transitionProperty: "all",
    transitionTimingFunction: "default",
    transitionDuration: "normal",
  });
  const headlineLoading = css({
    bg: "overlay.1",
    borderRadius: "sm",
    display: "flex",
    justifyContent: "center",
    minW: "[120px]",
  });
  const headlineLoaded = css({ fontSize: "lg", lineHeight: "lg" });
  const headlineText = css({
    transitionProperty: "opacity",
    transitionTimingFunction: "default",
    transitionDuration: "normal",
  });
  const invisible = css({ visibility: "hidden" });
  const visible = css({ visibility: "visible" });
  const remaining = css({ color: "text", fontWeight: "bold", fontSize: "3xl", lineHeight: "3xl" });
  const progress = css({ maxW: "96", py: "4", w: "full" });
  const track = css({ borderRadius: "md", h: "2" });
  const trackLoading = css({ bg: "overlay.0" });
  const trackLoaded = css({ bg: "surface.1" });
  const bar = css({ borderRadius: "md", bg: "text", h: "full", maxW: "full" });
  const detail = css({
    p: "4",
    borderColor: "overlay.1",
    borderTopWidth: "1px",
    borderTopStyle: "solid",
  });
  const comments = css({ "& > :not(:last-child)": { marginBlockEnd: "3" } });
  const comment = css({ color: "text" });
  const bold = css({ fontWeight: "bold" });
  const spaced = css({ mt: "2" });
  const achieved = css({ color: "green.500", fontWeight: "medium" });
  const note = css({ fontSize: "xs", lineHeight: "xs", color: "subtext", mt: "1" });
</script>

<template>
  <div :class="root" data-testid="practice-count-graph">
    <UiStatus v-if="error" status="error" :class="errorStatus">
      <div :class="errorText">エラー: {{ error }}</div>
    </UiStatus>

    <details v-else :class="details">
      <summary :class="summary">
        <div :class="summaryBody">
          <div :class="[headline, loading ? headlineLoading : headlineLoaded]">
            <span :class="[headlineText, loading ? invisible : visible]">
              {{ translateGrade(targetGrade) }}{{ promotionType }}まで
              <span :class="remaining">{{ needToNextGrade }}</span>
              日
            </span>
          </div>

          <div :class="progress">
            <div :class="[track, loading ? trackLoading : trackLoaded]">
              <div
                :class="bar"
                :style="{ width: loading ? '0%' : `${progressPercentage}%` }"
                :data-testid="!loading ? 'progress-bar' : undefined"
              />
            </div>
          </div>
        </div>
      </summary>

      <div v-if="practiceData && !loading" :class="detail">
        <div :class="comments">
          <p :class="comment">{{ progressComment }}</p>
          <p>
            目標の<span :class="bold">{{ translateGrade(targetGrade) }}</span
            >への{{ promotionType }}まで
            <span :class="bold">{{ requiredCount }}日分</span>の稽古が必要です。
          </p>
          <p :class="spaced">
            現在、<span :class="achieved">{{ promotionProgress?.current ?? 0 }}日</span
            >達成しています。
          </p>
          <p :class="note">※ 1.5時間の稽古を1日分として換算</p>
        </div>
      </div>
    </details>
  </div>
</template>
