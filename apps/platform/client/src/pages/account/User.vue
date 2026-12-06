<template>
  <div :class="page">
    <div :class="card">
      <UserHeader :user="user" @updated="fetchUser" />

      <hr :class="divider" />

      <ProfileCard />

      <UiStatus v-if="errorMessage" status="error" :message="errorMessage" :class="errorAlert" />
      <div v-if="successMessage" :class="successAlert">{{ successMessage }}</div>
      <div :class="footer">
        <p :class="sub">
          メールアドレス・パスワード変更などは
          <a
            :class="accountLink"
            href="https://accounts.omu-aikido.com/user"
            target="_blank"
            rel="noopener noreferrer"
            >こちら <IconLucideSquareArrowOutUpRight :class="linkIcon" /> </a
          >&MediumSpace;から。
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import IconLucideSquareArrowOutUpRight from "~icons/lucide/square-arrow-out-up-right";
  import { computed } from "vue";
  import { css } from "styled-system/css";
  import { alert } from "styled-system/recipes";
  import hc from "@/lib/honoClient";
  import ProfileCard from "@/components/account/ProfileCard.vue";
  import { queryKeys } from "@/lib/queryKeys";
  import UiStatus from "@/components/ui/UiStatus.vue";
  import { useQuery } from "@tanstack/vue-query";
  import UserHeader from "@/components/account/UserHeader.vue";

  // Queries
  const {
    data: userData,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: queryKeys.user.clerk.account(),
    queryFn: async () => {
      const res = await hc.user.clerk.account.$get();
      if (!res.ok) throw new Error("Failed to fetch user");
      return await res.json();
    },
  });

  const user = computed(() => userData.value ?? null);
  const errorMessage = computed(() =>
    queryError.value ? "ユーザーデータの読み込みに失敗しました" : "",
  );
  const successMessage = computed(() => "");

  const fetchUser = () => refetch();

  const page = css({
    maxW: "7xl",
    p: "4",
    display: "flex",
    flexDirection: "column",
    gap: "6",
    mx: "auto",
  });
  const card = css({
    bg: "surface.0",
    borderRadius: "xl",
    boxShadow: "sm",
    borderColor: "overlay.0",
    p: "6",
    borderWidth: "1px",
    borderStyle: "solid",
  });
  const divider = css({
    my: "6",
    borderColor: "overlay.0",
    borderTopWidth: "1px",
    borderStyle: "none",
  });
  const errorAlert = alert({ tone: "error" });
  const successAlert = alert({ tone: "success" });
  const footer = css({
    mt: "4",
    pt: "4",
    borderColor: "overlay.0",
    borderTopWidth: "1px",
    borderTopStyle: "solid",
  });
  const sub = css({ textStyle: "sub", color: "subtext" });
  const accountLink = css({
    color: "blue.500",
    fontWeight: "medium",
    display: "inline-flex",
    alignItems: "center",
    wordBreak: "break-all",
    textDecoration: "none",
    _hover: { textDecorationLine: "underline" },
  });
  const linkIcon = css({ w: "3", h: "3", ml: "0.5", display: "inline-block" });
</script>
