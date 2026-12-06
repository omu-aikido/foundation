<script setup lang="ts">
  import IconLucideCheck from "~icons/lucide/check";
  import IconLucideChevronsUpDown from "~icons/lucide/chevrons-up-down";
  import { css } from "styled-system/css";
  import { computed, useAttrs, useId } from "vue";
  import {
    SelectContent,
    SelectIcon,
    SelectItem,
    SelectItemIndicator,
    SelectItemText,
    SelectPortal,
    SelectRoot,
    SelectTrigger,
    SelectValue,
    SelectViewport,
  } from "reka-ui";

  type SelectValueType = string | number;

  interface Option {
    label: string;
    value: SelectValueType;
  }

  interface Props {
    modelValue?: SelectValueType | null;
    options: Option[];
    placeholder?: string;
    label?: string;
    id?: string;
    name?: string;
    error?: string | undefined;
    disabled?: boolean;
    required?: boolean;
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: null,
    placeholder: "",
    disabled: false,
    required: false,
  });
  const emit = defineEmits<{
    "update:modelValue": [value: SelectValueType];
  }>();

  const attrs = useAttrs();
  const generatedId = useId();
  const selectId = computed(() => props.id || generatedId);
  const errorId = computed(() => `${selectId.value}-error`);
  const describedBy = computed(() => {
    const ids =
      typeof attrs["aria-describedby"] === "string" ? attrs["aria-describedby"].split(/\s+/u) : [];
    if (props.error) ids.push(errorId.value);
    return ids.filter(Boolean).join(" ") || undefined;
  });

  defineOptions({
    inheritAttrs: false,
  });

  const wrapper = css({ display: "flex", flexDirection: "column", gap: "1.5", w: "full" });
  const label = css({ textStyle: "label", color: "subtext" });
  const requiredMark = css({ ml: "0.5", color: "red.500" });
  const trigger = css({
    position: "relative",
    w: "full",
    cursor: "default",
    borderRadius: "md",
    borderWidth: "1px",
    borderStyle: "solid",
    bg: "surface.0",
    pl: "3",
    pr: "10",
    py: "2",
    color: "text",
    textAlign: "left",
    _focus: { outlineStyle: "none" },
    _disabled: { cursor: "not-allowed", opacity: "0.5", bg: "overlay.1" },
  });
  const validTrigger = css({ borderColor: "overlay.0", _focus: { boxShadow: "focusRing" } });
  const invalidTrigger = css({
    borderColor: "red.500/50",
    _focus: {
      borderColor: "red.500",
      boxShadow: "[0 0 0 2px color-mix(in oklab, {colors.red.500} 50%, transparent)]",
    },
  });
  const chevron = css({
    position: "absolute",
    insetBlock: "0",
    right: "0",
    display: "flex",
    alignItems: "center",
    pr: "2",
    pointerEvents: "none",
  });
  const chevronIcon = css({ w: "4", h: "4", color: "subtext" });
  const content = css({
    zIndex: "60",
    maxH: "60",
    overflow: "hidden",
    borderRadius: "md",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "overlay.0",
    bg: "surface.0",
    p: "1",
    boxShadow: "md",
  });
  const item = css({
    position: "relative",
    display: "flex",
    alignItems: "center",
    py: "2",
    pl: "4",
    pr: "10",
    color: "text",
    cursor: "default",
    userSelect: "none",
    outlineStyle: "none",
    "&[data-state=checked]": { color: "blue.500" },
  });
  const indicator = css({ position: "absolute", right: "0", pr: "4" });
  const checkIcon = css({ w: "4", h: "4", color: "blue.500" });
  const errorText = css({ fontSize: "sm", lineHeight: "sm", color: "red.500" });
</script>

<template>
  <div :class="wrapper">
    <label v-if="props.label" :for="selectId" :class="label">
      {{ props.label }}
      <span v-if="props.required" :class="requiredMark">*</span>
    </label>

    <SelectRoot
      :model-value="props.modelValue ?? undefined"
      :name="props.name"
      :required="props.required"
      :disabled="props.disabled"
      @update:model-value="emit('update:modelValue', $event as SelectValueType)"
    >
      <SelectTrigger
        v-bind="$attrs"
        :id="selectId"
        :aria-invalid="props.error ? 'true' : undefined"
        :aria-describedby="describedBy"
        :class="[trigger, props.error ? invalidTrigger : validTrigger]"
      >
        <SelectValue :placeholder="props.placeholder" />
        <SelectIcon :class="chevron">
          <IconLucideChevronsUpDown :class="chevronIcon" aria-hidden="true" />
        </SelectIcon>
      </SelectTrigger>
      <SelectPortal>
        <SelectContent
          position="popper"
          :side-offset="4"
          :class="content"
          :style="{ width: 'var(--reka-select-trigger-width)' }"
        >
          <SelectViewport>
            <SelectItem
              v-for="option in props.options"
              :key="option.value"
              :value="option.value"
              :class="item"
            >
              <SelectItemText>{{ option.label }}</SelectItemText>
              <SelectItemIndicator :class="indicator">
                <IconLucideCheck :class="checkIcon" aria-hidden="true" />
              </SelectItemIndicator>
            </SelectItem>
          </SelectViewport>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>

    <p v-if="props.error" :id="errorId" :class="errorText" role="alert">
      {{ props.error }}
    </p>
  </div>
</template>
