<template>
  <div v-if="hasError" :class="page" data-testid="error-boundary">
    <div :class="content">
      <img
        src="../../assets/500 InternalServerError.png"
        alt="500 Internal Server Error"
        :class="illustration"
      />
      <p :class="lead">
        予期せぬエラーが発生しました。しばらく時間を置いてから再度お試しください。
      </p>
      <div v-if="showErrorDetails && errorMessage" :class="details" data-testid="error-content">
        <p :class="detailsText">
          {{ errorMessage }}
        </p>
      </div>

      <div :class="actions">
        <button :class="reloadButton" data-testid="reload-btn" @click="handleReload">
          ページを再読み込み
        </button>
        <button :class="homeButton" data-testid="home-btn" @click="handleGoHome">
          ホームに戻る
        </button>
      </div>
    </div>
  </div>
  <slot v-else />
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import { isIgnoredBrowserInternalError } from "@/lib/browserInternalError";
  import { useRouter } from "vue-router";
  import { onErrorCaptured, onMounted, onUnmounted, ref } from "vue";

  const router = useRouter();

  const page = css({
    display: "flex",
    minH: "screen",
    alignItems: "center",
    justifyContent: "center",
    bg: "base",
    p: "4",
  });
  const content = css({ w: "full", maxW: "lg", textAlign: "center" });
  const illustration = css({ mx: "auto", mb: "8", w: "full", h: "auto", userSelect: "none" });
  const lead = css({ mb: "8", color: "subtext" });
  const details = css({
    mb: "6",
    p: "4",
    borderRadius: "lg",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "red.500",
    bg: "red.500/10",
  });
  const detailsText = css({
    fontFamily:
      '[ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace]',
    fontSize: "sm",
    lineHeight: "sm",
    color: "red.500",
    textAlign: "left",
    overflowWrap: "break-word",
  });
  const actions = css({ display: "flex", flexDirection: "column", gap: "3" });
  const reloadButton = css({
    w: "full",
    px: "6",
    py: "3",
    borderRadius: "lg",
    borderStyle: "none",
    bg: "blue.500",
    color: "white",
    fontWeight: "medium",
    cursor: "pointer",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "blue.600" },
  });
  const homeButton = css({
    w: "full",
    px: "6",
    py: "3",
    borderRadius: "lg",
    borderStyle: "none",
    bg: "overlay.1",
    color: "text",
    fontWeight: "medium",
    cursor: "pointer",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "overlay.0" },
  });

  const showErrorDetails = import.meta.env.DEV === true;
  const hasError = ref(false);
  const errorMessage = ref("");

  const handleReload = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    hasError.value = false;
    errorMessage.value = "";
    router.push("/");
  };

  // エラーキャプチャハンドラー
  const handleError = (err: Error, _instance: unknown, info: string) => {
    console.error("ErrorBoundary caught an error:", err, info);
    hasError.value = true;
    errorMessage.value = showErrorDetails ? err.message || "不明なエラーが発生しました" : "";

    // エラーを伝播させない
    return false;
  };

  onErrorCaptured(handleError);

  // グローバルエラーハンドラー
  const handleGlobalError = (event: ErrorEvent) => {
    if (isIgnoredBrowserInternalError(event)) {
      return;
    }

    console.error("Global error handler:", event.error);
  };

  const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
    if (isIgnoredBrowserInternalError(event)) {
      return;
    }

    console.error("Unhandled promise rejection:", event.reason);
  };

  // グローバルエラーハンドラーの登録
  onMounted(() => {
    window.addEventListener("error", handleGlobalError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
  });

  // クリーンアップ
  onUnmounted(() => {
    window.removeEventListener("error", handleGlobalError);
    window.removeEventListener("unhandledrejection", handleUnhandledRejection);
  });
</script>
