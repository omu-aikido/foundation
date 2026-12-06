<script setup lang="ts">
  import { css } from "styled-system/css";
  import { onBeforeUnmount, onMounted, ref, useId, watch } from "vue";

  interface Props {
    open: boolean;
    title: string;
    description?: string;
    contentClass?: string;
    testId?: string;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<{
    "update:open": [open: boolean];
  }>();

  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = ref<HTMLDialogElement | null>(null);
  let pressedOutside = false;
  let acceptClose = true;

  // closedbyはSafari未対応。対象要素ではなく、枠の外で押して離したときだけ閉じる
  const needsOutsideDismiss =
    typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);

  function outsideDialog(event: PointerEvent) {
    const dialog = dialogRef.value;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  function onPointerDown(event: PointerEvent) {
    if (!needsOutsideDismiss || event.button !== 0) return;
    pressedOutside = outsideDialog(event);
  }

  function onPointerUp(event: PointerEvent) {
    if (!needsOutsideDismiss) return;
    const dismiss = pressedOutside && event.button === 0 && outsideDialog(event);
    pressedOutside = false;
    if (dismiss) dialogRef.value?.close();
  }

  function onPointerCancel() {
    pressedOutside = false;
  }

  function syncDialog(open: boolean) {
    const dialog = dialogRef.value;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      return;
    }
    if (dialog.open) dialog.close();
  }

  function onDialogClose() {
    if (acceptClose && props.open) emit("update:open", false);
  }

  watch(
    () => props.open,
    (open) => {
      syncDialog(open);
    },
  );

  onMounted(() => {
    syncDialog(props.open);
  });

  onBeforeUnmount(() => {
    acceptClose = false;
    if (dialogRef.value?.open) dialogRef.value.close();
  });

  const frame = css({
    w: "[calc(100% - 2rem)]",
    "&:modal": {
      // preflight の margin:0 が UA の inset:0 + margin:auto 中央寄せを潰すので明示する
      inset: "0",
      m: "auto",
      overscrollBehavior: "contain",
    },
    _backdrop: {
      overflow: "hidden",
      overscrollBehavior: "contain",
      bg: "black/50",
      backdropFilter: "[blur(4px)]",
    },
  });
  const heading = css({ fontSize: "lg", lineHeight: "lg", fontWeight: "bold", color: "text" });
  const descriptionText = css({ mt: "2", textStyle: "sub", color: "subtext" });
</script>

<template>
  <dialog
    ref="dialogRef"
    closedby="any"
    :class="[frame, contentClass]"
    :aria-labelledby="titleId"
    :aria-describedby="description ? descriptionId : undefined"
    :data-testid="testId"
    @close="onDialogClose"
    @pointercancel="onPointerCancel"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
  >
    <div :id="titleId">
      <slot name="title">
        <h2 :class="heading">{{ title }}</h2>
      </slot>
    </div>
    <div v-if="description" :id="descriptionId">
      <slot name="description">
        <p :class="descriptionText">{{ description }}</p>
      </slot>
    </div>
    <slot />
  </dialog>
</template>
