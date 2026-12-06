<script setup lang="ts">
  import IconLucideEye from "~icons/lucide/eye";
  import IconLucideEyeOff from "~icons/lucide/eye-off";
  import { css } from "styled-system/css";
  import { computed, ref } from "vue";

  import UiInput from "./UiInput.vue";

  interface Props {
    modelValue?: string | number | null | undefined;
    placeholder?: string;
    disabled?: boolean;
    label?: string;
    id?: string;
    error?: string | undefined;
    required?: boolean;
  }

  const props = withDefaults(defineProps<Props>(), {
    modelValue: "",
    placeholder: "",
    disabled: false,
    required: false,
  });

  const emit = defineEmits<{
    (e: "update:modelValue", value: string | number | null): void;
  }>();

  const isPasswordVisible = ref(false);
  const inputType = computed(() => (isPasswordVisible.value ? "text" : "password"));
  const toggleLabel = computed(() =>
    isPasswordVisible.value ? "パスワードを隠す" : "パスワードを表示",
  );

  defineOptions({
    inheritAttrs: false,
  });

  const toggle = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    p: "0",
    color: "subtext",
    bg: "transparent",
    borderStyle: "none",
    cursor: "pointer",
    pointerEvents: "auto",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { color: "text" },
    _disabled: { cursor: "not-allowed", opacity: "0.5" },
  });
  const icon = css({ w: "5", h: "5" });
</script>

<template>
  <UiInput
    v-bind="$attrs"
    :id="props.id"
    :label="props.label"
    :error="props.error"
    :required="props.required"
    :disabled="props.disabled"
    :model-value="props.modelValue"
    :placeholder="props.placeholder"
    :type="inputType"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #suffix>
      <button
        type="button"
        :disabled="props.disabled"
        :aria-label="toggleLabel"
        :aria-pressed="isPasswordVisible"
        :class="toggle"
        @click="isPasswordVisible = !isPasswordVisible"
      >
        <IconLucideEye v-if="!isPasswordVisible" :class="icon" aria-hidden="true" />
        <IconLucideEyeOff v-else :class="icon" aria-hidden="true" />
      </button>
    </template>
  </UiInput>
</template>
