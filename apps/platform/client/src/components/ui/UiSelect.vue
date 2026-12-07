<script setup lang="ts">
  import IconLucideChevronsUpDown from "~icons/lucide/chevrons-up-down";
  import { css } from "styled-system/css";
  import { computed, useAttrs, useId } from "vue";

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

  function onChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    const option = props.options.find((candidate) => String(candidate.value) === value);
    if (option) emit("update:modelValue", option.value);
  }

  const wrapper = css({ display: "flex", flexDirection: "column", gap: "1.5", w: "full" });
  const label = css({ textStyle: "label", color: "subtext" });
  const requiredMark = css({ ml: "0.5", color: "red.500" });
  const field = css({ position: "relative", w: "full" });
  const trigger = css({
    appearance: "none",
    w: "full",
    cursor: "pointer",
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
  const errorText = css({ fontSize: "sm", lineHeight: "sm", color: "red.500" });
</script>

<template>
  <div :class="wrapper">
    <label v-if="props.label" :for="selectId" :class="label">
      {{ props.label }}
      <span v-if="props.required" :class="requiredMark">*</span>
    </label>

    <div :class="field">
      <select
        v-bind="$attrs"
        :id="selectId"
        :name="props.name"
        :required="props.required"
        :disabled="props.disabled"
        :value="props.modelValue === null ? '' : String(props.modelValue)"
        :aria-invalid="props.error ? 'true' : undefined"
        :aria-describedby="describedBy"
        :class="[trigger, props.error ? invalidTrigger : validTrigger]"
        @change="onChange"
      >
        <option v-if="props.modelValue === null" value="" disabled>{{ props.placeholder }}</option>
        <option v-for="option in props.options" :key="option.value" :value="String(option.value)">
          {{ option.label }}
        </option>
      </select>
      <span :class="chevron">
        <IconLucideChevronsUpDown :class="chevronIcon" aria-hidden="true" />
      </span>
    </div>

    <p v-if="props.error" :id="errorId" :class="errorText" role="alert">
      {{ props.error }}
    </p>
  </div>
</template>
