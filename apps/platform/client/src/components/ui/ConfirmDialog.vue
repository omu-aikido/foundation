<script setup lang="ts">
  import IconLucideTriangleAlert from "~icons/lucide/triangle-alert";
  import { css } from "styled-system/css";
  import { action, alert } from "styled-system/recipes";

  import UiDialog from "./UiDialog.vue";

  interface Props {
    open: boolean;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    error?: string;
    loading?: boolean;
  }
  interface Emits {
    (e: "confirm"): void;
    (e: "cancel"): void;
  }
  const props = withDefaults(defineProps<Props>(), {
    confirmText: "削除する",
    cancelText: "キャンセル",
    error: undefined,
    loading: false,
  });
  const emit = defineEmits<Emits>();

  const content = css({
    maxW: "96",
    borderRadius: "2xl",
    bg: "surface.0",
    p: "6",
    boxShadow: "xl",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "currentColor",
  });
  const heading = css({
    display: "inline-flex",
    alignItems: "center",
    gap: "2",
    fontSize: "lg",
    lineHeight: "lg",
    fontWeight: "bold",
    color: "text",
  });
  const icon = css({ w: "6", h: "6" });
  const descriptionText = css({ mt: "2", textStyle: "sub", color: "subtext" });
  const body = css({ mt: "6", display: "flex", flexDirection: "column", gap: "3" });
  const errorAlert = [alert({ tone: "error" }), css({ mt: "0" })];
  const buttons = css({ display: "flex", justifyContent: "flex-end", gap: "3" });
  const cancelButton = action({ tone: "secondary" });
  const confirmButton = action({ tone: "danger" });
</script>

<template>
  <UiDialog
    :open="open"
    :title="title"
    :description="description"
    :content-class="content"
    test-id="confirm-dialog"
    @update:open="!$event && emit('cancel')"
  >
    <template #title>
      <h2 :class="heading" data-testid="confirm-title">
        <IconLucideTriangleAlert :class="icon" />
        {{ title }}
      </h2>
    </template>
    <template #description>
      <p :class="descriptionText">{{ description }}</p>
    </template>

    <div :class="body">
      <p v-if="props.error" :class="errorAlert" role="alert">{{ props.error }}</p>
      <div :class="buttons">
        <button
          type="button"
          :class="cancelButton"
          autofocus
          :disabled="props.loading"
          data-testid="cancel-btn"
          @click="emit('cancel')"
        >
          {{ props.cancelText }}
        </button>
        <button
          type="button"
          :class="confirmButton"
          :disabled="props.loading"
          data-testid="confirm-btn"
          @click="emit('confirm')"
        >
          {{ props.loading ? "処理中..." : props.confirmText }}
        </button>
      </div>
    </div>
  </UiDialog>
</template>
