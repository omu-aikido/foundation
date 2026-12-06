<script setup lang="ts">
  import type { RankingResponse } from "record-domain";
  import { css } from "styled-system/css";
  import { panel, skeleton } from "styled-system/recipes";
  import UiStatus from "@/components/ui/UiStatus.vue";

  interface Props {
    currentRanking: RankingResponse | null;
    lastMonthRanking: RankingResponse | null;
    loading?: boolean;
    currentError?: string | null;
    lastMonthError?: string | null;
  }

  withDefaults(defineProps<Props>(), {
    loading: false,
    currentError: null,
    lastMonthError: null,
  });

  const root = css({ w: "full" });
  const card = panel();
  const loadingCard = [panel(), skeleton()];
  const errorCard = [panel(), css({ py: "8", textAlign: "center" })];
  const sections = css({ display: "flex", flexDirection: "column", gap: "4" });
  const row = css({ display: "flex", alignItems: "center", justifyContent: "space-between" });
  const rankGroup = css({ gap: "1.5", display: "flex", alignItems: "baseline" });
  const stats = css({ display: "flex", gap: "4" });
  const divider = css({
    borderTopWidth: "1px",
    borderTopStyle: "solid",
    borderColor: "overlay.0",
    opacity: "0.6",
  });
  const faded = css({ opacity: "0.75" });

  const period = css({
    fontSize: "xs",
    lineHeight: "xs",
    fontWeight: "medium",
    color: "subtext",
    mb: "1",
  });
  const updating = css({ fontSize: "lg", lineHeight: "lg", fontWeight: "bold", color: "subtext" });
  const rankNumber = css({
    fontSize: "4xl",
    lineHeight: "4xl",
    fontWeight: "bold",
    letterSpacing: "[-0.025em]",
  });
  const rankFirst = css({ color: "yellow.400" });
  const rankSecond = css({ color: "slate.400" });
  const rankThird = css({ color: "orange.400" });
  const rankOther = css({ color: "text" });
  const total = css({ textStyle: "label", color: "subtext" });
  const stat = css({
    fontSize: "sm",
    lineHeight: "sm",
    color: "text",
    gap: "0.5",
    display: "flex",
    alignItems: "baseline",
  });
  const value = css({ fontSize: "lg", lineHeight: "lg", fontWeight: "bold" });
  const hours = css({ textStyle: "heading2", color: "text" });
  const sub = css({ textStyle: "sub", color: "subtext" });
  const emptyStatus = css({ py: "4", textAlign: "center" });
  const errorText = css({ fontSize: "sm", lineHeight: "sm", color: "red.500" });
  const errorGap = css({ mb: "2" });

  const placeholder = css({ bg: "overlay.1", borderRadius: "md", color: "transparent" });
  const periodPlaceholder = [
    placeholder,
    css({ fontSize: "xs", lineHeight: "xs", fontWeight: "medium", mb: "1" }),
  ];
  const rankPlaceholder = [placeholder, rankNumber];
  const totalPlaceholder = [placeholder, css({ textStyle: "label" })];
  const statPlaceholder = css({
    fontSize: "sm",
    lineHeight: "sm",
    color: "text",
    gap: "0.5",
    display: "flex",
  });
  const valuePlaceholder = [placeholder, value];
  const unitPlaceholder = [placeholder, css({ textStyle: "sub" })];

  const getRankClass = (rank: number) => {
    if (rank === 1) return rankFirst;
    if (rank === 2) return rankSecond;
    if (rank === 3) return rankThird;
    return rankOther;
  };
</script>

<template>
  <div :class="root" data-testid="ranking-card">
    <!-- Loading State -->
    <div v-if="loading" :class="loadingCard" data-testid="loading-state">
      <div :class="sections">
        <!-- Current Month Skeleton -->
        <div>
          <div :class="periodPlaceholder">月間ランキング (&nbsp;&nbsp;&nbsp;&nbsp;年&nbsp;月)</div>
          <div :class="row">
            <div :class="rankGroup">
              <span :class="rankPlaceholder">&nbsp;</span>
              <span :class="totalPlaceholder">/ &nbsp;&nbsp;&nbsp;&nbsp;</span>
            </div>
            <div :class="stats">
              <div :class="statPlaceholder">
                <span :class="valuePlaceholder">&nbsp;</span>
                <span :class="unitPlaceholder">&nbsp;&nbsp;</span>
              </div>
              <div :class="statPlaceholder">
                <span :class="valuePlaceholder">&nbsp;&nbsp;&nbsp;&nbsp;</span>
                <span :class="unitPlaceholder">&nbsp;&nbsp;</span>
              </div>
            </div>
          </div>
        </div>
        <!-- Divider -->
        <div :class="divider"></div>
        <!-- Last Month Skeleton -->
        <div>
          <div :class="[periodPlaceholder, faded]">
            先月の振り返り (&nbsp;&nbsp;&nbsp;&nbsp;年&nbsp;月)
          </div>
          <div :class="row">
            <div :class="rankGroup">
              <span :class="[rankPlaceholder, faded]">&nbsp;</span>
              <span :class="[totalPlaceholder, faded]">/ &nbsp;&nbsp;&nbsp;&nbsp;</span>
            </div>
            <div :class="stats">
              <div :class="statPlaceholder">
                <span :class="[valuePlaceholder, faded]">&nbsp;</span>
                <span :class="[unitPlaceholder, faded]">&nbsp;&nbsp;</span>
              </div>
              <div :class="statPlaceholder">
                <span :class="[valuePlaceholder, faded]">&nbsp;&nbsp;&nbsp;&nbsp;</span>
                <span :class="[unitPlaceholder, faded]">&nbsp;&nbsp;</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Error State -->
    <UiStatus v-else-if="currentError || lastMonthError" status="error" :class="errorCard">
      <div v-if="currentError" :class="[errorText, errorGap]">エラー: {{ currentError }}</div>
      <div v-if="lastMonthError" :class="errorText">エラー: {{ lastMonthError }}</div>
    </UiStatus>

    <!-- Main Content -->
    <div v-else :class="card">
      <div :class="sections">
        <!-- Current Month Ranking -->
        <div v-if="currentRanking?.currentUserRanking">
          <div :class="period">月間ランキング ({{ currentRanking.period }})</div>
          <div :class="row">
            <div :class="rankGroup" data-testid="current-rank-display">
              <span v-if="currentRanking.currentUserRanking.rank === null" :class="updating">
                更新中
              </span>
              <template v-else>
                <span :class="[rankNumber, getRankClass(currentRanking.currentUserRanking.rank)]">
                  {{ currentRanking.currentUserRanking.rank }}
                </span>
                <span :class="total">/ {{ currentRanking.totalUsers }}</span>
              </template>
            </div>
            <div :class="stats" data-testid="current-stats-display">
              <div :class="stat">
                <span :class="value">{{ currentRanking.currentUserRanking.practiceCount }}</span>
                <span :class="sub">回</span>
              </div>
              <div :class="stat">
                <span :class="hours">{{ currentRanking.currentUserRanking.totalPeriod }}</span>
                <span :class="sub">時間</span>
              </div>
            </div>
          </div>
        </div>
        <UiStatus v-else-if="currentRanking" status="empty" :class="emptyStatus">
          <div :class="sub">今月の稽古記録がありません</div>
        </UiStatus>

        <!-- Divider -->
        <div :class="divider"></div>

        <!-- Last Month Ranking -->
        <div v-if="lastMonthRanking?.currentUserRanking" :class="faded">
          <div :class="period">先月の振り返り ({{ lastMonthRanking.period }})</div>
          <div :class="row">
            <div :class="rankGroup" data-testid="last-month-rank-display">
              <span v-if="lastMonthRanking.currentUserRanking.rank === null" :class="updating">
                更新中
              </span>
              <template v-else>
                <span :class="[rankNumber, getRankClass(lastMonthRanking.currentUserRanking.rank)]">
                  {{ lastMonthRanking.currentUserRanking.rank }}
                </span>
                <span :class="total">/ {{ lastMonthRanking.totalUsers }}</span>
              </template>
            </div>
            <div :class="stats" data-testid="last-month-stats-display">
              <div :class="stat">
                <span :class="value">{{ lastMonthRanking.currentUserRanking.practiceCount }}</span>
                <span :class="sub">回</span>
              </div>
              <div :class="stat">
                <span :class="hours">{{ lastMonthRanking.currentUserRanking.totalPeriod }}</span>
                <span :class="sub">時間</span>
              </div>
            </div>
          </div>
        </div>
        <UiStatus v-else-if="lastMonthRanking" status="empty" :class="[emptyStatus, faded]">
          <div :class="sub">先月の稽古記録がありません</div>
        </UiStatus>
      </div>
    </div>
  </div>
</template>
