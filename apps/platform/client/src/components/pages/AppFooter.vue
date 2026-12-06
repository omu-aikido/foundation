<script setup lang="ts">
  import { onMounted, ref } from "vue";
  import { css } from "styled-system/css";

  import { loadVersion, type VersionDisplay } from "@/lib/version";

  const version = ref<VersionDisplay>();

  onMounted(async () => {
    try {
      version.value = await loadVersion();
    } catch {
      return;
    }
  });

  const footer = css({
    m: "8",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  });
  const info = css({ textStyle: "sub", color: "subtext", textAlign: "center" });
  const links = css({ pt: "2" });
  const link = css({
    color: "[oklch(70.7% 0.165 254.624)]",
    _hover: { textDecorationLine: "underline" },
  });
  const versionInfo = css({ color: "subtext", mt: "2", fontSize: "xs", lineHeight: "xs" });
  const releasesLink = css({ _hover: { textDecorationLine: "underline" } });
</script>

<template>
  <footer data-testid="footer-container" :class="footer">
    <p :class="info" data-testid="footer-info">
      © OMU Aikido Club All Rights Reserved.
      <br />
      〒599-8531 大阪府堺市中区学園町1番1号 大阪公立大学合氣道部
    </p>

    <div data-testid="footer-links" :class="links">
      <a
        href="https://omu-aikido.com/privacy-policy"
        :class="link"
        data-testid="footer-link-privacy"
      >
        プライバシーポリシー
      </a>
      &nbsp;
      <a
        href="https://omu-aikido.com/terms-of-service"
        :class="link"
        data-testid="footer-link-terms"
      >
        利用規約
      </a>
    </div>

    <p v-if="version" :class="versionInfo" data-testid="footer-version">
      <RouterLink
        :to="{ name: 'releases' }"
        :title="version.detail"
        :class="releasesLink"
        data-testid="footer-link-releases"
      >
        Version: {{ version.label }}
      </RouterLink>
    </p>
  </footer>
</template>
