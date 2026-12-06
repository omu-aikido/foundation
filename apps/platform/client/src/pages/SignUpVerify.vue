<template>
  <AuthFlowLayout :class="card">
    <template #heading>
      <h1 :class="heading">認証コードの確認</h1>
    </template>

    <template #context>
      <p :class="context">メールアドレスに送信された認証コードを入力してください。</p>
    </template>

    <form :class="stack" @submit.prevent="handleVerify">
      <Input
        id="code"
        v-model="code"
        label="認証コード"
        name="code"
        required
        placeholder="123456"
        :disabled="isLoading"
      />

      <div v-if="error" :class="errorText">
        {{ error }}
      </div>

      <button type="submit" :class="submitButton" :disabled="isLoading">
        {{ isLoading ? "確認中..." : "確認する" }}
      </button>
    </form>
  </AuthFlowLayout>
</template>

<script setup lang="ts">
  import AuthFlowLayout from "@/components/auth/AuthFlowLayout.vue";
  import Input from "@/components/ui/UiInput.vue";
  import { css } from "styled-system/css";
  import { action, panel } from "styled-system/recipes";
  import { useClerk } from "@clerk/vue";
  import { useRouter } from "vue-router";
  import { useSignUpVerify } from "@/composable/useSignUpVerify";
  import { onMounted, watch } from "vue";

  const card = [panel(), css({ w: "full", maxW: "md", h: "full", mx: "auto" })];
  const heading = css({ textStyle: "heading1", color: "text" });
  const context = css({ color: "subtext" });
  const stack = css({ display: "flex", flexDirection: "column", gap: "4" });
  const errorText = css({ color: "red.500" });
  const submitButton = [action({ tone: "primary" }), css({ w: "full" })];

  const router = useRouter();
  const clerk = useClerk();
  const { code, isLoading, error, verifyCode } = useSignUpVerify();

  const handleVerify = async () => {
    const success = await verifyCode();
    if (success) {
      router.push("/");
    }
  };

  const checkSignUpStatus = () => {
    // If clerk is not ready, we wait
    if (!clerk.value?.loaded) return;

    const signUp = clerk.value.client?.signUp;
    if (!signUp || signUp.status !== "missing_requirements") {
      // router.replace("/sign-up")
    }
  };

  onMounted(() => {
    document.title = "認証コードの確認 - 稽古記録";
    checkSignUpStatus();
  });

  watch(
    () => clerk.value?.loaded,
    () => {
      checkSignUpStatus();
    },
  );
</script>
