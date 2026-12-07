<script setup lang="ts">
  import { css } from "styled-system/css";
  import { field } from "styled-system/recipes";
  import { computed, useAttrs, useId } from "vue";

  interface Props {
    modelValue?: string | number | null | undefined;
    type?: string;
    placeholder?: string;
    disabled?: boolean;
    label?: string;
    id?: string;
    error?: string | undefined;
    required?: boolean;
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: "",
    type: "text",
    placeholder: "",
    disabled: false,
    required: false,
  });

  const emit = defineEmits<{
    (e: "update:modelValue", value: string | number | null): void;
  }>();

  const attrs = useAttrs();
  const generatedId = useId();
  const inputId = computed(() => props.id || generatedId);
  const errorId = computed(() => `${inputId.value}-error`);
  const describedBy = computed(() => {
    const ids =
      typeof attrs["aria-describedby"] === "string" ? attrs["aria-describedby"].split(/\s+/u) : [];
    if (props.error) ids.push(errorId.value);
    return ids.filter(Boolean).join(" ") || undefined;
  });

  const handleInput = (event: Event) => {
    const value = (event.target as HTMLInputElement).value;
    if (props.type === "number") {
      emit("update:modelValue", value === "" ? null : Number(value));
      return;
    }
    emit("update:modelValue", value);
  };

  defineOptions({
    inheritAttrs: false,
  });

  const wrapper = css({ display: "flex", flexDirection: "column", gap: "1.5", w: "full" });
  const label = css({ textStyle: "label", color: "subtext" });
  const requiredMark = css({ ml: "0.5", color: "red.500" });
  const control = css({ position: "relative", display: "flex", alignItems: "center" });
  const input = [field(), css({ _placeholder: { color: "overlay.1" } })];
  const invalidInput = css({
    borderColor: "red.500/50",
    _focus: {
      borderColor: "red.500",
      boxShadow: "[0 0 0 2px color-mix(in oklab, {colors.red.500} 50%, transparent)]",
    },
  });
  const suffix = css({
    position: "absolute",
    right: "3",
    display: "flex",
    alignItems: "center",
    color: "subtext",
    pointerEvents: "none",
  });
  const errorText = css({ fontSize: "sm", lineHeight: "sm", color: "red.500" });
</script>

<template>
  <div :class="wrapper">
    <label v-if="props.label" :for="inputId" :class="label">
      {{ props.label }}
      <span v-if="props.required" :class="requiredMark">*</span>
    </label>

    <div :class="control">
      <input
        v-bind="$attrs"
        :id="inputId"
        :type="props.type"
        :value="props.modelValue"
        :placeholder="props.placeholder"
        :disabled="props.disabled"
        :required="props.required"
        :aria-invalid="props.error ? 'true' : undefined"
        :aria-describedby="describedBy"
        :class="[input, props.error && invalidInput]"
        @input="handleInput"
      />
      <div v-if="$slots.suffix" :class="suffix">
        <slot name="suffix" />
      </div>
    </div>

    <p v-if="props.error" :id="errorId" :class="errorText" role="alert">
      {{ props.error }}
    </p>
  </div>
</template>
