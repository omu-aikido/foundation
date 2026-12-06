<script setup lang="ts">
  import { css } from "styled-system/css";
  import { releases as publishedReleases } from "virtual:release-notes";

  import { legacyReleases } from "@/lib/legacyReleases";

  const releases = [...publishedReleases, ...legacyReleases];

  const section = css({ mx: "auto", maxW: "3xl", px: "4", py: "8" });
  const heading = css({
    mb: "8",
    fontSize: "3xl",
    lineHeight: "3xl",
    fontWeight: "bold",
    color: "text",
  });
  const list = css({ "& > :not(:last-child)": { marginBlockEnd: "2" } });
  const card = css({ borderRadius: "lg", bg: "base", p: "6", boxShadow: "sm" });
  const date = css({ textStyle: "sub", color: "subtext" });
  const title = css({
    mb: "2",
    fontSize: "xl",
    lineHeight: "xl",
    fontWeight: "semibold",
    color: "text",
  });
  const changes = css({
    pl: "5",
    textStyle: "sub",
    color: "subtext",
    listStyleType: "disc",
    "& > :not(:last-child)": { marginBlockEnd: "2" },
  });
</script>

<template>
  <section :class="section">
    <h1 :class="heading">リリースノート</h1>

    <div :class="list">
      <article v-for="release in releases" :key="`${release.date} ${release.title}`" :class="card">
        <time :datetime="release.date" :class="date">{{ release.date }}</time>
        <h2 :class="title">{{ release.title }}</h2>
        <ul :class="changes">
          <li v-for="change in release.changes" :key="change">{{ change }}</li>
        </ul>
      </article>
    </div>
  </section>
</template>
