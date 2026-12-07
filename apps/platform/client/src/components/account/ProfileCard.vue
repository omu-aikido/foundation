<template>
  <div :class="container">
    <div v-if="!profile" :class="[stack, pulse]" data-testid="skeleton">
      <div :class="header">
        <h3 :class="title">プロフィール</h3>
        <div :class="skeletonButton" />
      </div>
      <div :class="rows">
        <div :class="row">
          <span :class="fieldLabel">級段位</span>
          <span :class="skeletonValue">五段</span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">取得日</span>
          <span :class="skeletonValue">2024/01/01</span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">入部年</span>
          <span :class="skeletonValue">2024</span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">学年</span>
          <span :class="skeletonValue">学部4年</span>
        </div>
      </div>
    </div>

    <div v-else-if="!isEditing" :class="stack">
      <div v-if="needsProfileCompletion" :class="notice">
        プロフィール情報に未入力があります。誕生日を含む必要項目を登録してください。
      </div>
      <div :class="header">
        <h3 :class="title">プロフィール</h3>
        <button type="button" :class="editButton" @click="startEditing">
          {{ needsProfileCompletion ? "入力する" : "編集" }}
        </button>
      </div>
      <div :class="[rows, fieldLabel]">
        <div :class="row">
          <span :class="fieldLabel">誕生日</span>
          <span :class="fieldValue">{{ formatDateSlash(profile?.birthday) }}</span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">級段位</span>
          <span :class="fieldValue">{{ translateGrade(profile?.grade ?? "") || "-" }}</span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">取得日</span>
          <span :class="fieldValue">
            {{ profile?.getGradeAt ? new Date(profile.getGradeAt).toLocaleDateString() : "-" }}
          </span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">入部年</span>
          <span :class="fieldValue">{{ profile?.joinedAt || "-" }}</span>
        </div>
        <div :class="row">
          <span :class="fieldLabel">学年</span>
          <span :class="fieldValue">{{ translateYear(profile?.year ?? "") || "-" }}</span>
        </div>
      </div>
    </div>

    <form v-else @submit.prevent.stop="form.handleSubmit">
      <form.Subscribe>
        <template #default="{ canSubmit }">
          <FormPattern>
            <template #fields>
              <ProfileFields
                :grade="formValues.grade"
                :year="formValues.year ?? 'b1'"
                :joined-at="formValues.joinedAt"
                :get-grade-at="formValues.getGradeAt ?? ''"
                :birthday="formValues.birthday ?? ''"
                :disabled="isSubmitting"
                order="profile"
                required
                @update:grade="(value) => form.setFieldValue('grade', value)"
                @update:year="setYear"
                @update:joined-at="(value) => form.setFieldValue('joinedAt', value)"
                @update:get-grade-at="setGetGradeAt"
                @update:birthday="setBirthday"
              />
            </template>

            <template v-if="message || !canSubmit" #feedback>
              <p v-if="message" :class="[feedback, isError ? errorText : successText]">
                {{ message }}
              </p>
              <p v-if="!canSubmit" :class="[feedback, errorText]">入力内容を確認してください</p>
            </template>

            <template #secondary>
              <button type="button" :class="cancelButton" @click="cancelEdit">キャンセル</button>
            </template>
            <template #primary>
              <button type="submit" :class="saveButton" :disabled="isSubmitting || !canSubmit">
                {{ isSubmitting ? "保存中..." : "保存" }}
              </button>
            </template>
          </FormPattern>
        </template>
      </form.Subscribe>
    </form>
  </div>
</template>

<script setup lang="ts">
  import { ArkErrors } from "arktype";
  import FormPattern from "@/components/ui/FormPattern.vue";
  import hc from "@/lib/honoClient";
  import ProfileFields from "@/components/account/ProfileFields.vue";
  import { queryKeys } from "@/lib/queryKeys";
  import { useForm } from "@tanstack/vue-form";
  import {
    AccountMetadata,
    formatDateSlash,
    isProfileComplete,
    translateGrade,
    translateYear,
  } from "record-domain";
  import { computed, ref, watch } from "vue";
  import { css } from "styled-system/css";
  import { action } from "styled-system/recipes";
  import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
  import { useClerk } from "@clerk/vue";

  const profileFormSchema = AccountMetadata.omit("role");
  type ProfileFormData = typeof profileFormSchema.infer;

  const queryClient = useQueryClient();
  const clerk = useClerk();
  const refreshSessionToken = async () => {
    await clerk.value?.session?.getToken({ skipCache: true }).catch(() => null);
  };

  const isEditing = ref(false);
  const message = ref("");
  const isError = ref(false);

  const { data: profileData } = useQuery({
    queryKey: queryKeys.user.clerk.profile(),
    queryFn: async () => {
      const res = await hc.user.clerk.profile.$get();
      if (!res.ok) throw new Error("Failed to fetch profile");
      const data = await res.json();
      if (data.profile) {
        const profileParsed = AccountMetadata(data.profile);
        if (profileParsed instanceof ArkErrors) {
          if (import.meta.env.DEV) console.error("Invalid profile response");
          throw new Error("Invalid profile data");
        }
        return {
          profile: profileParsed,
          needsProfileCompletion: Boolean(data.needsProfileCompletion),
        };
      }
      return { profile: null, needsProfileCompletion: true };
    },
  });

  const profile = computed(() => profileData.value?.profile ?? null);
  const needsProfileCompletion = computed(() => profileData.value?.needsProfileCompletion ?? true);

  function getDefaultValues(newProfile: typeof profile.value): ProfileFormData {
    return {
      grade: newProfile?.grade ?? 0,
      getGradeAt: newProfile?.getGradeAt ?? "",
      joinedAt: newProfile?.joinedAt ?? new Date().getFullYear(),
      year: newProfile?.year || "b1",
      birthday: newProfile?.birthday ?? "",
    };
  }

  const { mutate: updateProfile, isPending: isSubmitting } = useMutation({
    mutationFn: async (json: {
      grade: number;
      getGradeAt: `${number}-${number}-${number}` | null;
      joinedAt: number | null;
      year: `b${number}` | `m${number}` | `d${number}`;
      birthday: `${number}-${number}-${number}` | null;
    }) => {
      const res = await hc.user.clerk.profile.$patch({ json });
      if (!res.ok) throw new Error("プロフィールの更新に失敗しました");
      return res.json();
    },
    onSuccess: (responseData) => {
      // サーバーはセッショントークンの metadata クレームからプロフィールを読む。
      // トークンを更新してから、プロフィールに依存する稽古回数を取り直す。
      void refreshSessionToken().then(() =>
        queryClient.invalidateQueries({ queryKey: queryKeys.user.record.count(), exact: true }),
      );

      if (
        typeof responseData === "object" &&
        responseData !== null &&
        "profile" in responseData &&
        responseData.profile
      ) {
        const validatedProfile = AccountMetadata(responseData.profile);
        if (validatedProfile instanceof ArkErrors) {
          if (import.meta.env.DEV) console.error("Invalid updated profile response");
          void refreshSessionToken().then(() =>
            queryClient.invalidateQueries({ queryKey: queryKeys.user.clerk.profile() }),
          );
        } else {
          queryClient.setQueryData(queryKeys.user.clerk.profile(), {
            profile: validatedProfile,
            needsProfileCompletion: !isProfileComplete(validatedProfile),
          });
        }
      }

      message.value = "プロフィールを更新しました";
      isEditing.value = false;
    },
    onError: (error) => {
      isError.value = true;
      message.value = error instanceof Error ? error.message : "プロフィールの更新に失敗しました";
    },
  });

  const form = useForm({
    defaultValues: getDefaultValues(null),
    validators: {
      onChange: profileFormSchema,
      onSubmit: profileFormSchema,
    },
    onSubmit: ({ value }) => {
      message.value = "";
      isError.value = false;

      updateProfile({
        grade: value.grade ?? 0,
        getGradeAt: (value.getGradeAt || null) as `${number}-${number}-${number}` | null,
        joinedAt: value.joinedAt,
        year: (value.year || "b1") as `b${number}` | `m${number}` | `d${number}`,
        birthday: (value.birthday || null) as `${number}-${number}-${number}` | null,
      });
    },
  });
  const formValues = form.useStore((state) => state.values);
  const setYear = (value: string) => form.setFieldValue("year", value as ProfileFormData["year"]);
  const setGetGradeAt = (value: string) =>
    form.setFieldValue("getGradeAt", value as ProfileFormData["getGradeAt"]);
  const setBirthday = (value: string) =>
    form.setFieldValue("birthday", value as ProfileFormData["birthday"]);

  watch(
    profile,
    (newProfile) => {
      if (!isEditing.value) form.reset(getDefaultValues(newProfile));
    },
    { immediate: true },
  );

  function startEditing() {
    form.reset(getDefaultValues(profile.value));
    message.value = "";
    isError.value = false;
    isEditing.value = true;
  }

  function cancelEdit() {
    form.reset(getDefaultValues(profile.value));
    isEditing.value = false;
    message.value = "";
    isError.value = false;
  }

  const container = css({ py: "2" });
  const stack = css({ display: "flex", flexDirection: "column", gap: "4" });
  const pulse = css({ animation: "pulse" });
  const header = css({ display: "flex", alignItems: "center", justifyContent: "space-between" });
  const title = css({ fontSize: "lg", lineHeight: "lg", fontWeight: "bold", color: "text" });
  const skeletonButton = css({ h: "8", w: "12", borderRadius: "md" });
  const rows = css({ gap: "3", display: "flex", flexDirection: "column" });
  const row = css({
    py: "1",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  });
  const fieldLabel = css({ color: "subtext" });
  const fieldValue = css({ fontWeight: "medium", color: "text" });
  const skeletonValue = css({ fontWeight: "medium", borderRadius: "md", color: "transparent" });
  const notice = css({
    borderRadius: "md",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "amber.500/30",
    bg: "amber.500/10",
    px: "4",
    py: "3",
    fontSize: "sm",
    lineHeight: "sm",
    color: "amber.700",
  });
  const editButton = [
    action({ tone: "secondary" }),
    css({ px: "3", py: "1.5", fontSize: "sm", lineHeight: "sm" }),
  ];
  const feedback = css({ fontSize: "sm", lineHeight: "sm", fontWeight: "medium" });
  const errorText = css({ color: "red.500" });
  const successText = css({ color: "green.500" });
  const cancelButton = [action({ tone: "secondary" }), css({ w: "full" })];
  const saveButton = [action({ tone: "primary" }), css({ w: "full" })];
</script>
