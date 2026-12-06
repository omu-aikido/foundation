<template>
  <div :class="stack">
    <div v-if="!user" :class="[header, pulse]">
      <div :class="identity">
        <div :class="avatarSkeleton" />
        <div :class="nameSkeletons">
          <div :class="nameSkeleton">User Name</div>
          <div :class="usernameSkeleton">@username</div>
        </div>
      </div>
      <div :class="buttonSkeleton" />
    </div>

    <div v-else-if="!isEditing" :class="header">
      <div :class="identity">
        <div :class="avatarFrame">
          <img :src="safeImageUrl" :alt="user?.firstName || 'Profile'" :class="avatarImage" />
        </div>
        <div :class="nameBlock">
          <h2 :class="fullName">{{ user?.lastName }} {{ user?.firstName }}</h2>
          <p :class="username">
            {{ user?.username ? "@" + user?.username : "" }}
          </p>
        </div>
      </div>
      <button type="button" :class="editButton" @click="isEditing = true">編集</button>
    </div>

    <form v-else @submit.prevent="handleSubmit">
      <FormPattern>
        <template #fields>
          <div :class="stack">
            <div :class="usernameRow">
              <div class="group" :class="avatarFrame">
                <img
                  :src="safePreviewImageUrl"
                  :alt="user?.firstName || 'Profile'"
                  :class="avatarImage"
                />
                <label :class="imagePicker">
                  <span :class="imagePickerLabel">変更</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    :class="imageInput"
                    @change="handleImageChange"
                  />
                </label>
              </div>
              <Input v-model="formData.username" label="ユーザー名" />
            </div>

            <div :class="nameFields">
              <Input v-model="formData.lastName" label="姓" />
              <Input v-model="formData.firstName" label="名" />
            </div>
          </div>
        </template>

        <template v-if="message" #feedback>
          <p :class="[feedback, isError ? errorText : successText]">
            {{ message }}
          </p>
        </template>

        <template #secondary>
          <button type="button" :class="cancelButton" @click="cancelEdit">キャンセル</button>
        </template>
        <template #primary>
          <button type="submit" :class="saveButton" :disabled="isSubmitting">
            {{ isSubmitting ? "保存中..." : "保存" }}
          </button>
        </template>
      </FormPattern>
    </form>
  </div>
</template>

<script setup lang="ts">
  import FormPattern from "@/components/ui/FormPattern.vue";
  import hc from "@/lib/honoClient";
  import Input from "@/components/ui/UiInput.vue";
  import { useUser } from "@clerk/vue";
  import { validateProfileImage } from "@/composable/profileImage";
  import { computed, reactive, ref, watch } from "vue";
  import { css } from "styled-system/css";
  import { action, avatar } from "styled-system/recipes";

  const $accountPatch = hc.user.clerk.account.$patch;
  const { user: clerkUser } = useUser();

  const emit = defineEmits<{ updated: [] }>();

  interface ClerkUser {
    username?: string | null;
    lastName?: string | null;
    firstName?: string | null;
    imageUrl?: string;
  }

  const props = defineProps<{ user: ClerkUser | null }>();

  const isEditing = ref(false);
  const isSubmitting = ref(false);
  const message = ref("");
  const isError = ref(false);
  const previewImage = ref<string | null>(null);
  const selectedFile = ref<File | null>(null);

  interface FormData {
    username: string;
    lastName: string;
    firstName: string;
  }

  const formData = reactive<FormData>({
    username: props.user?.username || "",
    lastName: props.user?.lastName || "",
    firstName: props.user?.firstName || "",
  });

  function isSafeImageUrl(url: string): boolean {
    if (!url) return false;
    if (typeof url !== "string") return false;
    return (
      ((url.startsWith("http://") || url.startsWith("https://")) && !url.includes(" ")) ||
      url.startsWith("data:image/")
    );
  }

  const safeImageUrl = computed(() => {
    const imageUrl = props.user?.imageUrl;
    return isSafeImageUrl(imageUrl || "") ? imageUrl : "";
  });

  const safePreviewImageUrl = computed(() => {
    return previewImage.value || safeImageUrl.value;
  });

  watch(
    () => props.user,
    (newUser) => {
      if (newUser && !isEditing.value) {
        formData.username = newUser.username || "";
        formData.lastName = newUser.lastName || "";
        formData.firstName = newUser.firstName || "";
        previewImage.value = null;
        selectedFile.value = null;
      }
    },
    { deep: true },
  );

  function updateFormData() {
    if (props.user) {
      formData.username = props.user.username || "";
      formData.lastName = props.user.lastName || "";
      formData.firstName = props.user.firstName || "";
      previewImage.value = null;
      selectedFile.value = null;
    }
  }

  function handleImageChange(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];

    if (file) {
      const validationError = validateProfileImage(file);
      if (validationError) {
        selectedFile.value = null;
        previewImage.value = null;
        isError.value = true;
        message.value = validationError;
        target.value = "";
        return;
      }

      isError.value = false;
      message.value = "";
      selectedFile.value = file;
      const reader = new FileReader();
      reader.onload = (e) => {
        previewImage.value = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  async function handleSubmit() {
    message.value = "";
    isError.value = false;
    isSubmitting.value = true;

    try {
      const res = await $accountPatch({
        form: {
          username: formData.username,
          lastName: formData.lastName,
          firstName: formData.firstName,
        },
      });

      if (!res.ok) throw new Error("アカウント情報の更新に失敗しました");

      if (selectedFile.value) {
        if (!clerkUser.value) throw new Error("プロフィール画像の更新に失敗しました");
        await clerkUser.value.setProfileImage({ file: selectedFile.value });
      }

      message.value = "アカウント情報を更新しました";
      emit("updated");

      setTimeout(() => {
        isEditing.value = false;
        message.value = "";
      }, 1000);
    } catch {
      isError.value = true;
      message.value = "アカウント情報の更新に失敗しました。時間をおいて再試行してください";
    } finally {
      isSubmitting.value = false;
    }
  }

  function cancelEdit() {
    updateFormData();
    isEditing.value = false;
  }

  const stack = css({ display: "flex", flexDirection: "column", gap: "4" });
  const pulse = css({ animation: "pulse" });
  const header = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "4",
  });
  const identity = css({ gap: "4", minW: "0", display: "flex", alignItems: "center" });
  const avatarSkeleton = avatar({ size: "lg" });
  const nameSkeletons = css({ minW: "0", gap: "1", display: "flex", flexDirection: "column" });
  const nameSkeleton = css({
    h: "[1.75rem]",
    w: "32",
    bg: "overlay.1",
    borderRadius: "md",
    fontSize: "lg",
    lineHeight: "lg",
    fontWeight: "bold",
    color: "transparent",
  });
  const usernameSkeleton = css({
    h: "5",
    w: "24",
    bg: "overlay.1",
    borderRadius: "md",
    color: "transparent",
  });
  const buttonSkeleton = css({
    h: "8",
    w: "14",
    borderRadius: "md",
    bg: "overlay.1",
    flexShrink: "0",
  });
  const avatarFrame = css({
    w: "14",
    h: "14",
    position: "relative",
    flexShrink: "0",
    overflow: "hidden",
    borderRadius: "full",
    boxShadow: "[0 0 0 2px {colors.overlay.0}]",
  });
  const avatarImage = css({ w: "full", h: "full", objectFit: "cover", borderRadius: "sm" });
  const nameBlock = css({ minW: "0" });
  const fullName = css({
    fontSize: "lg",
    lineHeight: "lg",
    fontWeight: "bold",
    color: "text",
    my: "0",
    truncate: true,
  });
  const username = css({ color: "subtext", my: "0", truncate: true });
  const editButton = [
    action({ tone: "secondary" }),
    css({ px: "3", py: "1.5", fontSize: "sm", lineHeight: "sm" }),
  ];
  const usernameRow = css({ gap: "4", display: "flex", alignItems: "flex-start" });
  const imagePicker = css({
    inset: "0",
    bg: "black/60",
    position: "absolute",
    display: "flex",
    cursor: "pointer",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    opacity: "0.6",
    transitionProperty: "opacity",
    transitionTimingFunction: "default",
    transitionDuration: "normal",
    _groupHover: { opacity: "1" },
  });
  const imagePickerLabel = css({ color: "white", fontWeight: "medium", fontSize: "[0.625rem]" });
  const imageInput = css({
    inset: "0",
    position: "absolute",
    h: "full",
    w: "full",
    cursor: "pointer",
    opacity: "0",
  });
  const nameFields = css({
    gap: "3",
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  });
  const feedback = css({ fontSize: "sm", lineHeight: "sm", fontWeight: "medium" });
  const errorText = css({ color: "red.500" });
  const successText = css({ color: "green.500" });
  const cancelButton = [action({ tone: "secondary" }), css({ w: "full" })];
  const saveButton = [action({ tone: "primary" }), css({ w: "full" })];
</script>
