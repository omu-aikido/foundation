<script setup lang="ts">
  import ActivityForm from "@/components/record/ActivityForm.vue";
  import { ArkErrors } from "arktype";
  import hc from "@/lib/honoClient";
  import type { InferResponseType } from "hono/client";
  import PracticeCountGraph from "@/components/home/PracticeCountGraph.vue";
  import { queryKeys } from "@/lib/queryKeys";
  import RankingCard from "@/components/home/RankingCard.vue";
  import { Show } from "@clerk/vue";
  import UiStatus from "@/components/ui/UiStatus.vue";
  import { useAddActivity } from "@/composable/useActivity";
  import { useQuery } from "@tanstack/vue-query";
  import { AccountMetadata, isProfileComplete } from "record-domain";
  import { computed, ref } from "vue";
  import { css } from "styled-system/css";
  import { panel } from "styled-system/recipes";

  // Types
  type ProfileResponse = InferResponseType<typeof hc.user.clerk.profile.$get, 200>;
  type PracticeCountResponse = InferResponseType<typeof hc.user.record.count.$get, 200>;
  type RankingResponse = InferResponseType<typeof hc.user.record.ranking.$get, 200>;
  type MenuResponse = InferResponseType<typeof hc.user.clerk.menu.$get, 200>;
  const RANKING_STALE_TIME_MS = 10_000;
  const { mutateAsync: addActivity } = useAddActivity();
  // State
  const activityLoading = ref(false);
  const activityError = ref<string | null>(null);
  const activityFormResetKey = ref(0);
  const iconMap = {
    "clipboard-list": "i-lucide:clipboard-list",
    user: "i-lucide:user",
    settings: "i-lucide:settings",
    calendar: "i-lucide:calendar",
    "tool-case": "i-lucide:tool-case",
  };
  // Queries
  const { data: profileData } = useQuery({
    queryKey: queryKeys.user.clerk.profile(),
    queryFn: async () => {
      const res = await hc.user.clerk.profile.$get();
      if (!res.ok) throw new Error("Failed to fetch profile");
      const data = await res.json();
      if (data.profile) {
        const validated = AccountMetadata(data.profile);
        if (validated instanceof ArkErrors) {
          throw new TypeError("Invalid profile");
        }
        return { ...data, profile: validated } as ProfileResponse;
      }
      return data as ProfileResponse;
    },
  });
  const {
    data: practiceDataRaw,
    isLoading: countLoading,
    error: validationError,
  } = useQuery({
    queryKey: queryKeys.user.record.count(),
    queryFn: async () => {
      const res = await hc.user.record.count.$get();
      if (!res.ok) throw new Error("Failed to fetch practice count");
      return res.json() as Promise<PracticeCountResponse>;
    },
  });
  const practiceData = computed(() => practiceDataRaw.value ?? null);
  const error = computed(() => (validationError.value ? "稽古データの取得に失敗しました" : null));
  const currentGrade = computed(() => {
    if (!profileData.value || !("profile" in profileData.value)) return 0;
    return profileData.value.profile?.grade ?? 0;
  });
  const needsProfileCompletion = computed(() => {
    if (!profileData.value) return false;
    if (!profileData.value.profile) return true;
    return !isProfileComplete(profileData.value.profile);
  });
  const {
    data: rankingDataRaw,
    isLoading: rankingLoading,
    error: rankingErrorRaw,
  } = useQuery({
    queryKey: queryKeys.user.record.ranking(),
    queryFn: async () => {
      const res = await hc.user.record.ranking.$get({ query: {} });
      if (!res.ok) throw new Error("Failed to fetch ranking");
      return res.json() as Promise<RankingResponse>;
    },
    staleTime: RANKING_STALE_TIME_MS,
    refetchOnWindowFocus: true,
  });
  const rankingData = computed(() => rankingDataRaw.value ?? null);
  const currentRankingError = computed(() =>
    rankingErrorRaw.value ? "当月ランキングの取得に失敗しました" : null,
  );

  // Combined loading state for ranking card
  const rankingCardLoading = computed(() => rankingLoading.value || lastMonthRankingLoading.value);

  // Calculate last month in JST (UTC+9)
  const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
  const jstNow = new Date(Date.now() + JST_OFFSET_MS);
  const jstYear = jstNow.getUTCFullYear();
  const jstMonth = jstNow.getUTCMonth() + 1;
  const lastMonthYear = jstMonth === 1 ? jstYear - 1 : jstYear;
  const lastMonthMonth = jstMonth === 1 ? 12 : jstMonth - 1;

  const {
    data: lastMonthRankingDataRaw,
    isLoading: lastMonthRankingLoading,
    error: lastMonthRankingErrorRaw,
  } = useQuery({
    queryKey: [...queryKeys.user.record.ranking(), lastMonthYear, lastMonthMonth],
    queryFn: async () => {
      const res = await hc.user.record.ranking.$get({
        query: { year: Number(lastMonthYear), month: Number(lastMonthMonth) },
      });
      if (!res.ok) throw new Error("Failed to fetch last month ranking");
      return res.json() as Promise<RankingResponse>;
    },
    staleTime: RANKING_STALE_TIME_MS,
    refetchOnWindowFocus: true,
  });
  const lastMonthRankingData = computed(() => lastMonthRankingDataRaw.value ?? null);
  const lastMonthRankingError = computed(() =>
    lastMonthRankingErrorRaw.value ? "先月のデータの取得に失敗しました" : null,
  );
  const { data: menuData } = useQuery({
    queryKey: queryKeys.user.clerk.menu(),
    queryFn: async () => {
      const res = await hc.user.clerk.menu.$get();
      if (!res.ok) throw new Error("Failed to fetch menu");
      return res.json() as Promise<MenuResponse>;
    },
  });
  const menuItems = computed(() => menuData.value?.menu ?? []);
  const handleAddActivity = async (date: string, period: number) => {
    activityLoading.value = true;
    activityError.value = null;
    try {
      await addActivity({ date, period });
      activityFormResetKey.value += 1;
    } catch {
      activityError.value = "活動記録の追加に失敗しました。時間をおいて再試行してください";
    } finally {
      activityLoading.value = false;
    }
  };
  const page = css({ maxW: "7xl", px: "4", mx: "auto" });
  const column = css({
    maxW: "3xl",
    gap: "6",
    mx: "auto",
    display: "flex",
    flexDirection: "column",
  });
  const profileNotice = css({
    borderRadius: "lg",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "amber.500/30",
    bg: "amber.500/10",
    px: "4",
    py: "3",
    fontSize: "sm",
    lineHeight: "sm",
    color: "amber.700",
    textDecoration: "none",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "amber.500/15" },
  });
  const errorStatus = css({
    bg: "red.50",
    color: "red.500",
    p: "4",
    borderRadius: "lg",
    fontSize: "sm",
    lineHeight: "sm",
    textAlign: "center",
  });
  const divider = css({ pb: "2", borderColor: "overlay.0", opacity: "0.6" });
  const menu = css({
    gap: "4",
    display: "grid",
    gridTemplateColumns: { base: "repeat(1, minmax(0, 1fr))", sm: "repeat(2, minmax(0, 1fr))" },
  });
  const navItem = [
    panel(),
    css({
      gap: "3",
      color: "text",
      display: "flex",
      cursor: "pointer",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textDecoration: "none",
      transitionProperty: "box-shadow",
      transitionTimingFunction: "default",
      transitionDuration: "fast",
      _hover: { boxShadow: "md" },
    }),
  ];
  const navItemBlue = css({ _hover: { borderColor: "blue.500" } });
  const navItemIndigo = css({ _hover: { borderColor: "indigo.500" } });
  const navItemGreen = css({ _hover: { borderColor: "[oklch(77.7% 0.152 181.912)]" } });
  const navIcon = css({
    h: "12",
    w: "12",
    p: "3",
    borderRadius: "full",
    transitionProperty: "transform, translate, scale, rotate",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _motionSafe: { _groupHover: { scale: "[110%]" } },
  });
  const navIconBlue = css({ bg: "blue.500/10", color: "blue.500", stroke: "blue.500" });
  const navIconIndigo = css({ bg: "indigo.500/10", color: "indigo.500", stroke: "indigo.500" });
  const navIconGreen = css({
    bg: "green.500/10",
    color: "[oklch(77.7% 0.152 181.912)]",
    stroke: "[oklch(77.7% 0.152 181.912)]",
  });
  const navIconDefault = css({ bg: "surface.1", color: "subtext" });
  const navGlyph = css({ w: "6", h: "6" });
  const navLabel = css({
    fontWeight: "bold",
    color: "subtext",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
  });
  const navLabelBlue = css({ _groupHover: { color: "blue.500" } });
  const navLabelIndigo = css({ _groupHover: { color: "indigo.500" } });
  const navLabelGreen = css({ _groupHover: { color: "[oklch(77.7% 0.152 181.912)]" } });
  const navLabelDefault = css({ _groupHover: { color: "text" } });

  const getNavItemClass = (theme: string) => {
    if (theme === "blue") return navItemBlue;
    if (theme === "indigo") return navItemIndigo;
    if (theme === "green") return navItemGreen;
    return "";
  };
  const getNavIconClass = (theme: string) => {
    if (theme === "blue") return navIconBlue;
    if (theme === "indigo") return navIconIndigo;
    if (theme === "green") return navIconGreen;
    return navIconDefault;
  };
  const getNavLabelClass = (theme: string) => {
    if (theme === "blue") return navLabelBlue;
    if (theme === "indigo") return navLabelIndigo;
    if (theme === "green") return navLabelGreen;
    return navLabelDefault;
  };
</script>

<template>
  <div :class="page">
    <Show when="signed-in">
      <div :class="column">
        <RouterLink v-if="needsProfileCompletion" to="/account" :class="profileNotice">
          プロフィール情報に未入力があります。誕生日を含む必要項目を登録してください。
        </RouterLink>

        <UiStatus v-if="error" status="error" :class="errorStatus">
          {{ error }}
        </UiStatus>

        <PracticeCountGraph
          :practice-data="practiceData"
          :current-grade="currentGrade"
          :loading="countLoading"
          :error="error"
        />

        <RankingCard
          :current-ranking="rankingData"
          :last-month-ranking="lastMonthRankingData"
          :loading="rankingCardLoading"
          :current-error="currentRankingError"
          :last-month-error="lastMonthRankingError"
        />

        <ActivityForm
          :loading="activityLoading"
          :error="activityError ?? undefined"
          :reset-key="activityFormResetKey"
          @submit="handleAddActivity"
        />

        <hr :class="divider" />

        <div :class="menu">
          <component
            :is="item.href.startsWith('http') ? 'a' : 'RouterLink'"
            v-for="item in menuItems"
            :key="item.id"
            :to="item.href.startsWith('http') ? undefined : item.href"
            :href="item.href.startsWith('http') ? item.href : undefined"
            :target="item.href.startsWith('http') ? '_blank' : undefined"
            :rel="item.href.startsWith('http') ? 'noopener noreferrer' : undefined"
            :class="['group', navItem, getNavItemClass(item.theme)]"
          >
            <div :class="[navIcon, getNavIconClass(item.theme)]">
              <div :class="[iconMap[item.icon as keyof typeof iconMap], navGlyph]" />
            </div>
            <span :class="[navLabel, getNavLabelClass(item.theme)]">{{ item.title }}</span>
          </component>
        </div>
      </div>
    </Show>
  </div>
</template>
