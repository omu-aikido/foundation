<template>
  <AuthFlowLayout :class="card">
    <template #heading>
      <h1 :class="heading">サインアップ</h1>
    </template>

    <template #context>
      <ProgressIndicator :step="step" />
    </template>

    <form @submit.prevent="handleSubmit">
      <template v-if="step === 'basic'">
        <SignUpStepBasic
          :form-values="formValues"
          :form-errors="formErrors"
          :is-sign-up-created="isSignUpCreated"
          :handle-next="handleNext"
          @update:form-value="setFormValue"
        />
      </template>

      <template v-if="step === 'personal'">
        <SignUpStepPersonal
          :form-values="formValues"
          :form-errors="formErrors"
          :is-sign-up-created="isSignUpCreated"
          :handle-next="handleNext"
          :prev-step="prevStep"
          @update:form-value="setFormValue"
        />
      </template>

      <template v-if="step === 'profile'">
        <SignUpStepProfile
          :form-values="formValues"
          :form-errors="formErrors"
          :is-sign-up-created="isSignUpCreated"
          :can-submit="!isSignUpCreated"
          :prev-step="prevStep"
          @update:form-value="setFormValue"
        />
      </template>
    </form>

    <div v-if="formErrors.general || clerkErrors.length > 0" :class="errors">
      <div v-if="formErrors.general">{{ formErrors.general }}</div>
      <div v-if="clerkErrors.length > 0">
        <div v-for="(e, i) in clerkErrors" :key="i">
          {{ e.longMessage ?? e.message }}
        </div>
      </div>
    </div>

    <template #continuation>
      <div :class="continuation">
        既にアカウントをお持ちですか？<br />
        <RouterLink to="/sign-in" :class="link"> こちら </RouterLink>
        からサインインしてください。
      </div>
    </template>
  </AuthFlowLayout>
</template>

<script setup lang="ts">
  import AuthFlowLayout from "@/components/auth/AuthFlowLayout.vue";
  import { css } from "styled-system/css";
  import { panel } from "styled-system/recipes";
  import { onMounted } from "vue";
  import ProgressIndicator from "@/components/signup/ProgressIndicator.vue";
  import SignUpStepBasic from "@/components/signup/SignUpStepBasic.vue";
  import SignUpStepPersonal from "@/components/signup/SignUpStepPersonal.vue";
  import SignUpStepProfile from "@/components/signup/SignUpStepProfile.vue";
  import { useRouter } from "vue-router";
  import { useSignUpForm } from "@/composable/useSignUpForm";

  const card = [panel(), css({ w: "full", maxW: "md", h: "full", mx: "auto" })];
  const heading = css({ textStyle: "heading1", color: "text" });
  const errors = css({ display: "flex", flexDirection: "column", gap: "4", color: "red.500" });
  const continuation = css({ color: "subtext", textAlign: "center" });
  const link = css({
    color: "blue.500",
    textDecorationLine: "underline",
    _hover: { color: "blue.600" },
  });

  const router = useRouter();
  const currentYear = new Date().getFullYear();

  const {
    step,
    formValues,
    formErrors,
    clerkErrors,
    isSignUpCreated,
    validateStep,
    nextStep,
    prevStep,
    setFormValue,
    handleClerkSignUp,
  } = useSignUpForm(currentYear);

  onMounted(() => {
    document.title = "サインアップ - 稽古記録";
  });

  const handleNext = () => {
    if (validateStep(step.value)) {
      nextStep();
    }
  };

  const handleSubmit = async () => {
    if (!validateStep("profile")) return;

    const success = await handleClerkSignUp();
    if (success) {
      router.push("/sign-up/verify");
    }
  };
</script>
