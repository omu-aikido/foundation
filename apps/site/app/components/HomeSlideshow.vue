<script setup lang="ts">
  import { css } from "~~/styled-system/css";
  import { button } from "~~/styled-system/recipes";
  import IconRiArrowLeftSLine from "~icons/ri/arrow-left-s-line";
  import IconRiArrowRightSLine from "~icons/ri/arrow-right-s-line";

  const images = [
    { src: "/images/hero/a899c25a.webp", alt: "2025年度集合写真", width: 1280, height: 696 },
    {
      src: "/images/hero/a61baa65.webp",
      alt: "2026年度の新歓の様子です",
      width: 1080,
      height: 811,
    },
    { src: "/images/hero/a2007d4a.webp", alt: "普段の稽古の様子1", width: 1280, height: 960 },
    { src: "/images/hero/bea041cf.webp", alt: "普段の稽古の様子2", width: 1024, height: 575 },
  ];
  const slideId = (index: number) => `hero-slide-${index}`;
  const wrap = (index: number) => (index + images.length) % images.length;

  function positionLabel(index: number) {
    return `${index + 1}枚目（${images.length}枚中）`;
  }

  const frame = css({
    position: "relative",
    display: "block",
    aspectRatio: "video",
    w: "full",
    overflow: "hidden",
    rounded: "2xl",
    bg: "overlay.frame",
    shadow: "xl",
    "&:has(#hero-slide-0:checked) [data-slide='0']": { display: "block" },
    "&:has(#hero-slide-1:checked) [data-slide='1']": { display: "block" },
    "&:has(#hero-slide-2:checked) [data-slide='2']": { display: "block" },
    "&:has(#hero-slide-3:checked) [data-slide='3']": { display: "block" },
  });
  // 選ばれていないスライドは display: none にして、loading="lazy" の写真を取得させない。
  const slide = css({
    display: "none",
    position: "absolute",
    inset: "0",
    zIndex: "10",
    h: "full",
    w: "full",
    _motionSafe: {
      transitionProperty: "opacity, display",
      transitionDuration: "1000ms",
      transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
      transitionBehavior: "allow-discrete",
      "@starting-style": { opacity: "0" },
    },
  });
  const wash = css({
    position: "absolute",
    inset: "0",
    h: "full",
    w: "full",
    objectFit: "cover",
    filter: "auto",
    blur: "sm",
    contrast: "125%",
    scale: "auto",
    scaleX: "110%",
    scaleY: "110%",
  });
  const stage = css({
    position: "relative",
    display: "flex",
    h: "full",
    w: "full",
    alignItems: "center",
    justifyContent: "center",
  });
  const photo = css({
    position: "relative",
    zIndex: "10",
    maxH: "full",
    maxW: "full",
    objectFit: "contain",
  });
  const scrim = css({
    pointerEvents: "none",
    position: "absolute",
    inset: "0",
    zIndex: "20",
    backgroundGradient: "photoScrim",
  });
  const navButton = {
    position: "absolute",
    top: "1/2",
    zIndex: "30",
    rounded: "full",
    bg: "overlay.scrim",
    p: "3",
    color: "overlay.fg",
  } as const;
  const prevButton = [button(), css({ ...navButton, left: "4", cursor: "pointer" })];
  const nextButton = [button(), css({ ...navButton, right: "4", cursor: "pointer" })];
  const navIcon = css({
    display: "block",
    w: "6",
    h: "6",
    fontSize: "2xl",
    lineHeight: "none",
  });
  const dots = css({
    position: "absolute",
    bottom: "4",
    left: "1/2",
    zIndex: "30",
    display: "flex",
    translate: "auto",
    translateX: "-1/2",
    gap: "1",
  });
  const radio = css({
    position: "absolute",
    w: "[1px]",
    h: "[1px]",
    opacity: "0",
  });
  const dotButton = [
    button(),
    css({
      p: "2.5",
      cursor: "pointer",
      "input:focus-visible + &": { outline: "2px solid", outlineColor: "overlay.fg" },
    }),
  ];
  const dot = css({
    display: "block",
    h: "1.5",
    w: "2",
    rounded: "full",
    bg: "overlay.fg",
    opacity: "0.4",
    "input:checked + * > &": { w: "8", opacity: "1" },
    _motionSafe: {
      transitionProperty: "width, opacity",
      transitionDuration: "150ms",
      transitionTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
    },
  });
  const statusText = css({
    position: "absolute",
    w: "[1px]",
    h: "[1px]",
    p: "0",
    m: "[-1px]",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    borderWidth: "0",
  });
</script>

<template>
  <!-- JS なしで配信する。表示中の写真はラジオボタンで選び、矢印は前後のラジオのラベル。 -->
  <div :class="frame" role="region" aria-roledescription="carousel" aria-label="写真">
    <div
      v-for="(image, index) in images"
      :key="image.src"
      :class="slide"
      :data-slide="index"
      role="group"
      aria-roledescription="slide"
      :aria-label="positionLabel(index)"
    >
      <!-- 先頭のぼかしは LCP と同じ URL。low にすると high の取得優先度まで下がる。 -->
      <img
        :src="image.src"
        alt=""
        :class="wash"
        loading="lazy"
        :fetchpriority="index === 0 ? undefined : 'low'"
      />
      <div :class="stage">
        <img
          :src="image.src"
          :alt="image.alt"
          :width="image.width"
          :height="image.height"
          :class="photo"
          :loading="index === 0 ? 'eager' : 'lazy'"
          :fetchpriority="index === 0 ? 'high' : 'low'"
        />
      </div>
      <div :class="scrim" />
      <label :for="slideId(wrap(index - 1))" :class="prevButton" aria-hidden="true">
        <span :class="navIcon"><IconRiArrowLeftSLine /></span>
      </label>
      <label :for="slideId(wrap(index + 1))" :class="nextButton" aria-hidden="true">
        <span :class="navIcon"><IconRiArrowRightSLine /></span>
      </label>
    </div>
    <div :class="dots" role="radiogroup" aria-label="表示する写真">
      <template v-for="(_, index) in images" :key="index">
        <input
          :id="slideId(index)"
          type="radio"
          name="hero-slide"
          :class="radio"
          :checked="index === 0"
        />
        <label :for="slideId(index)" :class="dotButton">
          <span :class="dot" />
          <span :class="statusText">{{ `${index + 1}枚目の写真` }}</span>
        </label>
      </template>
    </div>
  </div>
</template>
