<template>
  <AdminPageLayout>
    <div :class="breadcrumb">
      <router-link to="/admin/accounts" :class="breadcrumbLink"> アカウント一覧 </router-link>
      <span :class="separator">/</span>
      <span :class="breadcrumbCurrent">ユーザー詳細</span>
    </div>

    <div v-if="loading" :class="loadingContainer">
      <div :class="loadingSpinner" />
      <p :class="sub">Loading...</p>
    </div>

    <div v-else-if="error" :class="errorAlert">
      {{ error }}
    </div>

    <div v-else-if="user" :class="content">
      <div :class="column">
        <div :class="stack">
          <div :class="profileHeader">
            <div :class="profile">
              <img :src="user.imageUrl" alt="" :class="profileAvatar" />
              <div :class="column">
                <div :class="nameRow">
                  <h1 :class="userName">{{ user.lastName }} {{ user.firstName }}</h1>
                  <div v-if="!isEditing" :class="badges">
                    <span :class="grayBadge">
                      {{ roleLabels[user.profile?.role as string] || "部員" }}
                    </span>
                    <span :class="grayBadge">
                      {{ displayGrade(user.profile?.grade) }}
                    </span>
                  </div>
                </div>
                <div :class="meta">
                  <span>{{ user.emailAddress }}</span>
                  <template v-if="!isEditing">
                    <span :class="dot" />
                    <span>{{ displayYear(user.profile?.year) }}</span>
                    <span :class="dot" />
                    <span>{{
                      user.profile?.joinedAt ? `${user.profile.joinedAt}年度入部` : "入部年度未登録"
                    }}</span>
                    <span :class="dot" />
                    <span>誕生日: {{ formatDateSlash(user.profile?.birthday) }}</span>
                  </template>
                </div>
              </div>
            </div>

            <button v-if="!isEditing" :class="editButton" title="編集" @click="startEditing">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              </svg>
            </button>
          </div>

          <form v-if="isEditing" :class="card" @submit.prevent="handleUpdateProfile">
            <FormPattern variant="compact">
              <template #fields>
                <div :class="formGrid">
                  <div :class="roleField">
                    <label :class="formLabel">役職</label>
                    <select v-model="formData.role" :class="roleSelect">
                      <option v-for="(label, key) in roleLabels" :key="key" :value="key">
                        {{ label }}
                      </option>
                    </select>
                  </div>
                  <ProfileFields
                    v-model:grade="formData.grade"
                    v-model:year="formData.year"
                    v-model:joined-at="formData.joinedAt"
                    v-model:get-grade-at="formData.getGradeAt"
                    v-model:birthday="formData.birthday"
                    joined-at-label="入部年度"
                    :joined-at-min="1950"
                    :joined-at-max="new Date().getFullYear() + 1"
                    get-grade-at-label="級段位取得日"
                  />
                </div>
              </template>

              <template #secondary>
                <button type="button" :class="secondaryButton" @click="cancelEditing">
                  キャンセル
                </button>
              </template>
              <template #primary>
                <button type="submit" :class="primaryButton" :disabled="updating">
                  {{ updating ? "更新中..." : "更新" }}
                </button>
              </template>
            </FormPattern>
          </form>
          <div v-if="updateError" :class="errorAlert">{{ updateError }}</div>
          <div v-if="updateSuccess" :class="successAlert">{{ updateSuccess }}</div>
        </div>
      </div>

      <div v-if="stats" :class="statsGrid">
        <div :class="statsColumnStart">
          <div :class="statTop">
            <p :class="statValue">
              {{ stats.trainCount }}
            </p>
            <span :class="sub">総稽古回数</span>
          </div>
          <div :class="statBottom">
            <p :class="statValue">
              {{ stats.doneTrain }}
            </p>
            <span :class="sub">現在の級での稽古</span>
          </div>
        </div>
        <div :class="column">
          <div :class="statTop">
            <p :class="statValue">
              {{ stats.totalDays }}
            </p>
            <span :class="sub">稽古日数</span>
          </div>
          <div :class="statBottom">
            <p :class="statValue">
              {{ stats.totalHours }}
            </p>
            <span :class="sub">総時間</span>
          </div>
        </div>
      </div>

      <div v-if="user.profile?.norm" :class="card">
        <NormSummary :norm="user.profile.norm" />
      </div>

      <div :class="stack">
        <h3 :class="historyTitle">アクティビティ履歴</h3>

        <div v-if="activities.length > 0">
          <div :class="historyTableWrap">
            <table :class="historyTable">
              <thead :class="rowDivider">
                <tr>
                  <th :class="headCell">日時</th>
                  <th :class="headCell">時間 (h)</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="activity in activities" :key="activity.id" :class="rowDivider">
                  <td :class="bodyCell">
                    {{ new Date(activity.date).toLocaleDateString() }}
                  </td>
                  <td :class="bodyCell">{{ activity.period }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div :class="pager">
            <button
              :disabled="page <= 1"
              :class="previousButton"
              @click="page > 1 && changePage(page - 1)"
            >
              前へ
            </button>
            <span :class="sub">{{ page }} ページ目</span>
            <button
              :disabled="activities.length < limit"
              :class="nextButton"
              @click="changePage(page + 1)"
            >
              次へ
            </button>
          </div>
        </div>

        <div v-else :class="noHistory">履歴はありません</div>
      </div>

      <div :class="dangerZone">
        <div :class="dangerHeader">
          <h3 :class="dangerTitle">危険な操作</h3>
        </div>
        <div :class="dangerBody">
          <div :class="dangerRow">
            <p :class="dangerLabel">ユーザーを削除</p>
            <button
              v-if="!showDeleteConfirm"
              :class="deleteButton"
              @click="showDeleteConfirm = true"
            >
              削除
            </button>
          </div>
          <p :class="sub">
            このユーザーとそのすべてのデータを完全に削除します。<strong
              >この操作は取り消せません。</strong
            >
          </p>

          <div v-if="showDeleteConfirm && !showFinalConfirm" :class="confirmBox">
            <p :class="confirmText">
              削除操作を続行するには、以下に
              <strong>{{ user?.lastName }}{{ user?.firstName }}</strong>
              と入力してください：
            </p>
            <label for="delete-confirm-name" :class="visuallyHidden">削除するユーザー名</label>
            <input
              id="delete-confirm-name"
              v-model="deleteConfirmName"
              type="text"
              placeholder="ユーザー名を入力"
              :class="confirmInput"
            />
            <div :class="confirmActions">
              <button
                :class="cancelDeleteButton"
                @click="
                  showDeleteConfirm = false;
                  deleteConfirmName = '';
                "
              >
                キャンセル
              </button>
              <button
                :class="dangerButton"
                :disabled="deleteConfirmName !== (user?.lastName ?? '') + (user?.firstName ?? '')"
                @click="showFinalConfirm = true"
              >
                次へ
              </button>
            </div>
          </div>

          <ConfirmDialog
            :open="showFinalConfirm"
            title="本当に削除しますか？"
            :description="`${user?.lastName ?? ''} ${user?.firstName ?? ''}さんのアカウントとすべての活動記録が削除されます。この操作は元に戻せません。`"
            confirm-text="削除する"
            cancel-text="キャンセル"
            :error="deleteError || undefined"
            :loading="deleting"
            @confirm="handleDeleteUser"
            @cancel="cancelFinalDelete"
          />
        </div>
      </div>
    </div>
  </AdminPageLayout>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import {
    action,
    alert,
    avatar,
    badge,
    cell,
    field,
    panel,
    spinner,
    table,
  } from "styled-system/recipes";
  import AdminPageLayout from "@/components/admin/AdminPageLayout.vue";
  import ConfirmDialog from "@/components/ui/ConfirmDialog.vue";
  import FormPattern from "@/components/ui/FormPattern.vue";
  import hc from "@/lib/honoClient";
  import NormSummary from "@/components/admin/NormSummary.vue";
  import ProfileFields from "@/components/account/ProfileFields.vue";
  import { queryKeys } from "@/lib/queryKeys";
  import { computed, ref, watch } from "vue";
  import { formatDateSlash, translateGrade, translateYear } from "record-domain";
  import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
  import { useRoute, useRouter } from "vue-router";

  const route = useRoute();
  const router = useRouter();
  const userId = (
    Array.isArray(route.params.userId) ? route.params.userId[0] : route.params.userId
  ) as string;

  // Labels configuration
  const roleLabels: Record<string, string> = {
    admin: "管理者",
    captain: "主将",
    "vice-captain": "副主将",
    treasurer: "会計",
    chief: "主務",
    member: "部員",
  };
  const displayGrade = (value: number | null | undefined) => {
    const label = translateGrade(value ?? 0);
    return label === "不明" ? "無級" : label;
  };

  const displayYear = (value: string | null | undefined) => {
    if (!value) return "";
    const label = translateYear(value);
    return label === "不明" ? value : label;
  };

  // Reactivity via standard refs
  const page = ref(1);
  const limit = 10;
  const queryClient = useQueryClient();

  // Query
  const {
    data: apiData,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: computed(() => queryKeys.admin.users(userId, { page: page.value, limit })),
    queryFn: async () => {
      if (!userId) throw new Error("Invalid User ID");
      const res = await hc.admin.users[":userId"].$get({
        param: { userId },
        query: { page: page.value, limit },
      });
      if (!res.ok) throw new Error("Failed to fetch user data");
      return res.json();
    },
    placeholderData: (previousData) => previousData,
  });

  const user = computed(() => apiData.value?.user ?? null);

  interface Activity {
    id: string;
    date: string;
    period: number;
  }

  const activities = computed(() => (apiData.value?.activities as Activity[]) ?? []);
  const stats = computed(() => {
    if (!apiData.value) return null;
    return {
      trainCount: apiData.value.trainCount,
      doneTrain: apiData.value.doneTrain,
      totalDays: apiData.value.totalDays,
      totalHours: apiData.value.totalHours,
      totalActivitiesCount: apiData.value.totalActivitiesCount,
    };
  });

  const error = computed(() => (queryError.value ? "ユーザー情報の読み込みに失敗しました" : ""));

  // Edit form state
  const formData = ref({
    role: "member",
    grade: 0,
    year: "b1",
    joinedAt: null as number | null,
    getGradeAt: "",
    birthday: "",
  });
  const updateSuccess = ref("");
  const updateError = ref("");
  const isEditing = ref(false);

  // Delete state
  const showDeleteConfirm = ref(false);
  const showFinalConfirm = ref(false);
  const deleteConfirmName = ref("");
  const deleteError = ref("");

  // Initialize form data when data arrives or changes
  watch(
    user,
    (newUser) => {
      if (newUser && newUser.profile) {
        formData.value = {
          role: (newUser.profile.role as string) || "member",
          grade: Number(newUser.profile.grade || 0),
          year: (newUser.profile.year as string) || "b1",
          joinedAt: newUser.profile.joinedAt ? Number(newUser.profile.joinedAt) : null,
          getGradeAt: newUser.profile.getGradeAt
            ? new Date(newUser.profile.getGradeAt).toISOString().split("T")[0]!
            : "",
          birthday: newUser.profile.birthday
            ? new Date(newUser.profile.birthday).toISOString().split("T")[0]!
            : "",
        };
      } else {
        formData.value = {
          role: "member",
          grade: 0,
          year: "b1",
          joinedAt: null,
          getGradeAt: "",
          birthday: "",
        };
      }
    },
    { immediate: true },
  );

  const startEditing = () => {
    isEditing.value = true;
    updateSuccess.value = "";
    updateError.value = "";
  };

  const cancelEditing = () => {
    isEditing.value = false;
    updateSuccess.value = "";
    updateError.value = "";
  };

  const cancelFinalDelete = () => {
    showFinalConfirm.value = false;
    showDeleteConfirm.value = false;
    deleteConfirmName.value = "";
  };

  const changePage = (newPage: number) => {
    page.value = newPage;
  };

  // Mutations
  const { mutateAsync: updateProfile, isPending: updating } = useMutation({
    mutationFn: async (payload: {
      role: string;
      grade: number;
      year: string;
      joinedAt: number | null;
      getGradeAt: string | null;
      birthday: string | null;
    }) => {
      const res = await hc.admin.users[":userId"].profile.$patch({
        param: { userId },
        json: payload,
      });
      if (!res.ok) {
        const errData = (await res.json()) as { error?: string };
        throw new Error(errData.error || "更新に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "users"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "accounts"],
      });
      updateSuccess.value = "プロファイルを更新しました";
      isEditing.value = false;
    },
    onError: (e) => {
      updateError.value = e instanceof Error ? e.message : "更新中にエラーが発生しました";
    },
  });

  const handleUpdateProfile = async () => {
    updateError.value = "";
    updateSuccess.value = "";

    if (!userId) {
      updateError.value = "ユーザーIDが無効です";
      return;
    }

    const payload = {
      role: formData.value.role,
      grade: formData.value.grade,
      year: formData.value.year,
      joinedAt: formData.value.joinedAt,
      getGradeAt: formData.value.getGradeAt ? formData.value.getGradeAt : null,
      birthday: formData.value.birthday ? formData.value.birthday : null,
    };

    try {
      await updateProfile(payload);
    } catch {
      // Error handled in onError
    }
  };

  const { mutateAsync: deleteUserMutation, isPending: deleting } = useMutation({
    mutationFn: async () => {
      const res = await hc.admin.users[":userId"].$delete({ param: { userId } });
      if (!res.ok) {
        const errData = (await res.json()) as { error?: string };
        throw new Error(errData.error || "削除に失敗しました");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      router.push("/admin/accounts");
    },
    onError: (e) => {
      deleteError.value = e instanceof Error ? e.message : "削除中にエラーが発生しました";
    },
  });

  const handleDeleteUser = async () => {
    if (deleting.value) return;

    deleteError.value = "";
    try {
      await deleteUserMutation();
    } catch {
      // Error handled in onError
    }
  };

  const breadcrumb = css({
    display: "flex",
    alignItems: "center",
    gap: "2",
    textStyle: "sub",
    color: "subtext",
  });
  const breadcrumbLink = css({ _hover: { color: "blue.500", textDecorationLine: "underline" } });
  const separator = css({ color: "subtext" });
  const breadcrumbCurrent = css({ fontWeight: "medium", color: "text" });
  const loadingContainer = css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minH: "[12.5rem]",
  });
  const loadingSpinner = spinner();
  const sub = css({ textStyle: "sub", color: "subtext" });
  const errorAlert = alert({ tone: "error" });
  const successAlert = alert({ tone: "success" });
  const content = css({ display: "flex", flexDirection: "column", gap: "6" });
  const column = css({ display: "flex", flexDirection: "column" });
  const stack = css({ display: "flex", flexDirection: "column", gap: "4" });
  const profileHeader = css({
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "4",
  });
  const profile = css({ display: "flex", alignItems: "center", gap: "4" });
  const profileAvatar = avatar({ size: "lg" });
  const nameRow = css({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2" });
  const userName = css({ textStyle: "heading2", color: "text" });
  const badges = css({ display: "flex", alignItems: "center", gap: "1.5" });
  const grayBadge = badge({ tone: "gray" });
  const meta = css({
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "2",
    mt: "1",
    textStyle: "sub",
    color: "subtext",
  });
  const dot = css({ w: "1", h: "1", bg: "subtext", borderRadius: "full" });
  const editButton = css({
    p: "2",
    color: "subtext",
    bg: "transparent",
    borderStyle: "none",
    borderRadius: "full",
    cursor: "pointer",
    transitionProperty: "all",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { color: "blue.500", bg: "overlay.1" },
  });
  const card = panel();
  const formGrid = css({
    display: "grid",
    gridTemplateColumns: {
      base: "repeat(1, minmax(0, 1fr))",
      md: "repeat(2, minmax(0, 1fr))",
    },
    gap: "4",
  });
  const roleField = css({ display: "flex", flexDirection: "column", gap: "1" });
  const formLabel = css({ textStyle: "label", color: "subtext" });
  const roleSelect = [field(), css({ h: "fit" })];
  const secondaryButton = action({ tone: "secondary" });
  const primaryButton = action({ tone: "primary" });
  const statsGrid = css({
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    overflow: "hidden",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "overlay.0",
    borderRadius: "lg",
  });
  const statsColumnStart = css({
    display: "flex",
    flexDirection: "column",
    borderRightWidth: "1px",
    borderRightStyle: "solid",
    borderColor: "overlay.0",
  });
  const statTop = css({
    p: "4",
    textAlign: "center",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.0",
  });
  const statBottom = css({ p: "4", textAlign: "center" });
  const statValue = css({ textStyle: "heading1", color: "text" });
  const historyTitle = css({ fontWeight: "medium", color: "base" });
  const historyTableWrap = css({ overflowX: "auto" });
  const historyTable = table();
  const rowDivider = css({
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.0",
  });
  const headCell = cell({ head: true });
  const bodyCell = [cell(), css({ whiteSpace: "nowrap" })];
  const pager = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    py: "4",
    borderTopWidth: "1px",
    borderTopStyle: "solid",
    borderColor: "overlay.0",
  });
  const pageButton = css({
    px: "3",
    py: "1",
    fontSize: "sm",
    lineHeight: "sm",
    color: "text",
    bg: "transparent",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "overlay.0",
    borderRadius: "md",
    cursor: "pointer",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _disabled: { cursor: "not-allowed", opacity: "0.5" },
  });
  const previousButton = [pageButton, css({ _hover: { bg: "overlay.0" } })];
  const nextButton = [pageButton, css({ _hover: { bg: "overlay.1" } })];
  const noHistory = css({ p: "8", textStyle: "sub", color: "subtext", textAlign: "center" });
  const dangerZone = css({
    mt: "8",
    overflow: "hidden",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "red.500/30",
    borderRadius: "lg",
  });
  const dangerHeader = css({
    px: "4",
    py: "3",
    bg: "red.500/10",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "red.500/20",
  });
  const dangerTitle = css({
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "medium",
    color: "red.500",
  });
  const dangerBody = css({ display: "flex", flexDirection: "column", gap: "4", p: "4" });
  const dangerRow = css({ display: "flex", alignItems: "center", justifyContent: "space-between" });
  const dangerLabel = css({
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "medium",
    color: "text",
  });
  const deleteButton = css({
    px: "4",
    py: "1.5",
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "medium",
    color: "red.500",
    bg: "transparent",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "red.500",
    borderRadius: "md",
    cursor: "pointer",
    transitionProperty: "all",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "red.500/10" },
  });
  const confirmBox = css({
    display: "flex",
    flexDirection: "column",
    gap: "3",
    p: "4",
    bg: "red.500/5",
    borderRadius: "md",
  });
  const confirmText = css({ fontSize: "sm", lineHeight: "sm", color: "red.500" });
  const visuallyHidden = css({ srOnly: true });
  const confirmInput = css({
    w: "full",
    px: "3",
    py: "2",
    color: "base",
    bg: "base",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "red.500/30",
    borderRadius: "md",
    _focus: { outlineStyle: "none", boxShadow: "[0 0 0 2px {colors.red.500}]" },
  });
  const confirmActions = css({ display: "flex", gap: "2" });
  const cancelDeleteButton = [
    action(),
    css({ color: "subtext", bg: "transparent", _hover: { color: "text" } }),
  ];
  const dangerButton = action({ tone: "danger" });
</script>
