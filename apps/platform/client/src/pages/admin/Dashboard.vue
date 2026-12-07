<template>
  <AdminPageLayout :class="layout">
    <UiStatus v-if="loading" status="loading" :class="loadingContainer" />

    <UiStatus v-else-if="error" status="error" :message="error" :class="errorBox" />

    <div v-else :class="content">
      <section class="section">
        <div :class="sectionHeader">
          <h2 :class="sectionTitle">直近3週間活動のない部員</h2>
          <span :class="sub">{{ thresholdDate }} 以降の記録なし</span>
        </div>

        <UiStatus v-if="inactiveUsers.length === 0" status="empty" :class="empty">
          該当する部員はいません。全員活動中です！
        </UiStatus>

        <div v-else :class="list">
          <div
            v-for="user in inactiveUsers"
            :key="user.id"
            :class="row"
            @click="$router.push(`/admin/users/${user.id}`)"
          >
            <img
              :src="avatarSrc(user.imageUrl, 40)"
              alt=""
              :class="userAvatar"
              loading="lazy"
              decoding="async"
            />
            <div :class="userText">
              <div :class="userName">{{ user.lastName }} {{ user.firstName }}</div>
              <div :class="userRole">
                {{ user.profile.roleLabel }}
              </div>
            </div>
            <div :class="notice">注意</div>
          </div>
        </div>
      </section>
    </div>
  </AdminPageLayout>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import { avatar } from "styled-system/recipes";
  import AdminPageLayout from "@/components/admin/AdminPageLayout.vue";
  import { avatarSrc } from "@/composable/profileImage";
  import { computed } from "vue";
  import hc from "@/lib/honoClient";
  import { queryKeys } from "@/lib/queryKeys";
  import UiStatus from "@/components/ui/UiStatus.vue";
  import { useQuery } from "@tanstack/vue-query";

  const {
    data,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: async () => {
      const res = await hc.admin.dashboard.$get();
      if (!res.ok) throw new Error("Failed to fetch dashboard data");
      return res.json();
    },
  });

  const inactiveUsers = computed(() => data.value?.inactiveUsers ?? []);
  const thresholdDate = computed(() => data.value?.thresholdDate ?? "");
  const error = computed(() => (queryError.value ? "ダッシュボード情報の取得に失敗しました" : ""));

  const layout = css({ pb: "12" });
  const loadingContainer = css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minH: "[12.5rem]",
  });
  const errorBox = css({
    p: "4",
    color: "red.500",
    bg: "red.500/10",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "red.500/20",
    borderRadius: "md",
  });
  const content = css({ display: "flex", flexDirection: "column", gap: "8" });
  const sectionHeader = css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    px: "3",
    pb: "4",
  });
  const sectionTitle = css({
    display: "flex",
    alignItems: "center",
    gap: "2",
    fontSize: "lg",
    lineHeight: "lg",
    fontWeight: "bold",
    color: "red.500",
  });
  const sub = css({ textStyle: "sub", color: "subtext" });
  const empty = css({ p: "8", color: "subtext", textAlign: "center" });
  const list = css({
    display: "flex",
    flexDirection: "column",
    overflowY: "auto",
    borderTopWidth: "1px",
    borderTopStyle: "solid",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.0",
  });
  const row = css({
    display: "flex",
    alignItems: "center",
    gap: "3",
    p: "4",
    cursor: "pointer",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.0",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "overlay.1" },
    _last: { borderBottomWidth: "0" },
  });
  const userAvatar = avatar({ size: "md" });
  const userText = css({ flex: "1", minW: "0" });
  const userName = css({ fontWeight: "medium", color: "text", truncate: true });
  const userRole = css({ textStyle: "sub", color: "subtext", truncate: true });
  const notice = css({
    ml: "auto",
    px: "2",
    py: "1",
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "medium",
    color: "red.500",
    bg: "red.500/10",
    borderRadius: "md",
  });
</script>
