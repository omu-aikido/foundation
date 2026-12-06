<template>
  <div :class="stack">
    <div :class="columns">
      <Input
        id="lastName"
        name="lastName"
        label="姓"
        :model-value="formValues.lastName"
        required
        placeholder="山田"
        :disabled="isSignUpCreated"
        :error="formErrors.lastName"
        @update:model-value="onUpdate('lastName', $event ?? '')"
      />
      <Input
        id="firstName"
        name="firstName"
        label="名"
        :model-value="formValues.firstName"
        required
        placeholder="太郎"
        :disabled="isSignUpCreated"
        :error="formErrors.firstName"
        @update:model-value="onUpdate('firstName', $event ?? '')"
      />
    </div>

    <Input
      id="username"
      name="username"
      label="ユーザー名 (任意・6文字以上)"
      type="text"
      autocomplete="username"
      :model-value="formValues.username"
      placeholder="aikido_taro"
      :disabled="isSignUpCreated"
      :error="formErrors.username"
      @update:model-value="onUpdate('username', $event ?? '')"
    />

    <div :class="actions">
      <button type="button" :class="backButton" :disabled="isSignUpCreated" @click="prevStep">
        戻る
      </button>
      <button type="button" :class="nextButton" :disabled="isSignUpCreated" @click="handleNext">
        次へ
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import { action } from "styled-system/recipes";
  import Input from "@/components/ui/UiInput.vue";
  import type { FormErrors, SignUpFormData } from "@/composable/useSignUpForm";

  defineProps<{
    formValues: Partial<SignUpFormData>;
    formErrors: Partial<FormErrors>;
    isSignUpCreated: boolean;
    handleNext: () => void;
    prevStep: () => void;
  }>();
  const emit = defineEmits<{
    (e: "update:formValue", key: keyof SignUpFormData, value: string | number): void;
  }>();
  const onUpdate = (key: keyof SignUpFormData, value: string | number) => {
    emit("update:formValue", key, value);
  };

  const stack = css({ display: "flex", flexDirection: "column", gap: "4" });
  const columns = css({
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "4",
  });
  const actions = css({ display: "flex", justifyContent: "space-between", pt: "2" });
  const backButton = action({ tone: "secondary" });
  const nextButton = action({ tone: "primary" });
</script>
