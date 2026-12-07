<script setup lang="ts">
  import { css } from "styled-system/css";
  import { computed } from "vue";
  import { RouterLink, useRoute } from "vue-router";

  const route = useRoute();
  const current = computed(() => {
    if (route.path.startsWith("/admin/users/")) return "/admin/accounts";
    if (route.path === "/admin" || route.path === "/admin/accounts") return route.path;
    return "/admin";
  });

  function page(path: string) {
    return current.value === path ? "page" : undefined;
  }

  const title = css({ textStyle: "heading1", color: "text", mb: "2" });
  const menu = css({
    display: "flex",
    gap: "1",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.1",
  });
  const link = css({
    px: "4",
    py: "2.5",
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "medium",
    bg: "transparent",
    borderBottomWidth: "2px",
    borderBottomStyle: "solid",
    textDecoration: "none",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { color: "blue.500" },
  });
  const linkCurrent = css({ borderColor: "blue.500", color: "blue.500" });
  const linkOther = css({ borderColor: "transparent", color: "subtext" });
</script>

<template>
  <h1 :class="title">管理メニュー</h1>
  <nav :class="menu" aria-label="管理メニュー">
    <RouterLink
      to="/admin"
      :class="[link, page('/admin') ? linkCurrent : linkOther]"
      :aria-current="page('/admin')"
    >
      トップ
    </RouterLink>
    <RouterLink
      to="/admin/accounts"
      :class="[link, page('/admin/accounts') ? linkCurrent : linkOther]"
      :aria-current="page('/admin/accounts')"
    >
      アカウント
    </RouterLink>
  </nav>
</template>
