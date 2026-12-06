<script setup lang="ts">
  import IconLucideTrash2 from "~icons/lucide/trash-2";
  import IconLucideX from "~icons/lucide/x";
  import ActivityForm from "@/components/record/ActivityForm.vue";
  import ActivityList from "@/components/record/ActivityList.vue";
  import ConfirmDialog from "@/components/ui/ConfirmDialog.vue";
  import { Show } from "@clerk/vue";
  import UiDialog from "@/components/ui/UiDialog.vue";
  import { computed, ref } from "vue";
  import { endOfMonth, format, isSameDay, parseISO, startOfMonth } from "date-fns";
  import { css } from "styled-system/css";
  import { useActivities, useAddActivity, useDeleteActivity } from "@/composable/useActivity";

  // Mutations
  const { mutateAsync: addActivity, isPending: isAddingActivity } = useAddActivity();
  const { mutateAsync: deleteActivity, isPending: isDeletingActivity } = useDeleteActivity();
  // State
  const currentMonth = ref(new Date());
  const isModalOpen = ref(false);
  const selectedDate = ref(format(new Date(), "yyyy-MM-dd"));
  const activityError = ref<string | null>(null);
  const activityFormResetKey = ref(0);
  const confirmDialogOpen = ref(false);
  const deleteError = ref<string | null>(null);
  const activityToDelete = ref<string | null>(null);
  // Query
  const filters = computed(() => ({
    startDate: format(startOfMonth(currentMonth.value), "yyyy-MM-dd"),
    endDate: format(endOfMonth(currentMonth.value), "yyyy-MM-dd"),
  }));
  const { data: activitiesRaw, isLoading: loading, error: queryError } = useActivities(filters);
  const activities = computed(() => activitiesRaw.value ?? []);
  const error = computed(() => (queryError.value ? "活動記録の取得に失敗しました" : null));
  const handleDelete = (id: string) => {
    activityToDelete.value = id;
    deleteError.value = null;
    confirmDialogOpen.value = true;
  };
  const handleConfirmDelete = async () => {
    if (!activityToDelete.value) return;

    deleteError.value = null;
    try {
      await deleteActivity([activityToDelete.value]);
      confirmDialogOpen.value = false;
      activityToDelete.value = null;
    } catch {
      deleteError.value = "記録の削除に失敗しました。時間をおいて再試行してください";
    }
  };
  const handleCancelDelete = () => {
    confirmDialogOpen.value = false;
    deleteError.value = null;
    activityToDelete.value = null;
  };
  const handleChangeMonth = (date: Date) => {
    currentMonth.value = date;
  };
  const handleSelectDate = (date: string) => {
    selectedDate.value = date;
    activityError.value = null;
    isModalOpen.value = true;
  };
  const closeModal = () => {
    isModalOpen.value = false;
    activityError.value = null;
  };
  const handleModalOpenChange = (open: boolean) => {
    if (open) {
      isModalOpen.value = true;
      return;
    }
    closeModal();
  };
  const handleSubmit = async (date: string, period: number) => {
    activityError.value = null;
    try {
      await addActivity({ date, period });
      activityFormResetKey.value += 1;
      closeModal();
    } catch {
      activityError.value = "記録の追加に失敗しました。時間をおいて再試行してください";
    }
  };
  const selectedDateActivities = computed(() => {
    return activities.value.filter((a) =>
      isSameDay(parseISO(a.date), parseISO(selectedDate.value)),
    );
  });

  const transitionColors = {
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
  } as const;
  const iconButton = {
    color: "subtext",
    cursor: "pointer",
    borderRadius: "full",
    borderStyle: "none",
    bg: "transparent",
    ...transitionColors,
  } as const;

  const page = css({
    maxW: "7xl",
    px: "4",
    mx: "auto",
    display: "flex",
    minH: "[calc(100vh - 4rem)]",
    flexDirection: "column",
  });
  const content = css({
    maxW: "2xl",
    gap: "4",
    mx: "auto",
    display: "flex",
    w: "full",
    flex: "1",
    flexDirection: "column",
  });
  const heading = css({ textStyle: "heading1", color: "text", flexShrink: "0" });
  const errorBanner = css({
    bg: "red.500/10",
    color: "red.500",
    p: "4",
    borderRadius: "lg",
    flexShrink: "0",
  });
  const listArea = css({ minH: "0", flex: "1" });
  const dialog = css({
    maxW: "md",
    bg: "surface.0",
    borderRadius: "xl",
    boxShadow: "md",
    p: "6",
    borderColor: "overlay.0",
    maxH: "[90vh]",
    overflowY: "auto",
    borderWidth: "1px",
    borderStyle: "solid",
  });
  const dialogHeader = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    mb: "4",
  });
  const emphasis = css({ fontSize: "lg", lineHeight: "lg", fontWeight: "bold", color: "text" });
  const closeButton = css({ p: "1", ...iconButton });
  const dayRecords = css({
    mt: "8",
    pt: "6",
    borderColor: "overlay.0",
    borderTopWidth: "1px",
    borderTopStyle: "solid",
  });
  const dayRecordsTitle = css({
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "bold",
    color: "subtext",
    mb: "3",
  });
  const recordList = css({ gap: "2", display: "flex", flexDirection: "column" });
  const recordItem = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    p: "3",
    bg: "surface.0",
    borderRadius: "lg",
  });
  const periodLine = css({ gap: "2", display: "flex", alignItems: "baseline" });
  const sub = css({ textStyle: "sub", color: "subtext" });
  const deleteButton = css({ p: "2", ...iconButton, _hover: { color: "red.500" } });
  const deleteIcon = css({ w: "5", h: "5" });
</script>

<template>
  <div :class="page">
    <Show when="signed-in">
      <div :class="content">
        <h1 :class="heading">活動記録</h1>

        <div v-if="error" :class="errorBanner">
          {{ error }}
        </div>

        <div :class="listArea">
          <ActivityList
            :activities="activities"
            :loading="loading"
            :current-month="currentMonth"
            @change-month="handleChangeMonth"
            @select-date="handleSelectDate"
          />
        </div>
      </div>

      <UiDialog
        :open="isModalOpen"
        title="記録を追加・削除"
        :content-class="dialog"
        @update:open="handleModalOpenChange"
      >
        <template #title>
          <div :class="dialogHeader">
            <h2 :class="emphasis">記録を追加・削除</h2>
            <button type="button" aria-label="閉じる" :class="closeButton" @click="closeModal">
              <IconLucideX />
            </button>
          </div>
        </template>

        <ActivityForm
          :loading="isAddingActivity"
          :initial-date="selectedDate"
          :error="activityError ?? undefined"
          :reset-key="activityFormResetKey"
          @submit="handleSubmit"
        />

        <div v-if="selectedDateActivities.length > 0" :class="dayRecords">
          <h4 :class="dayRecordsTitle">この日の記録</h4>
          <div :class="recordList">
            <div v-for="activity in selectedDateActivities" :key="activity.id" :class="recordItem">
              <div :class="periodLine">
                <span :class="emphasis">{{ activity.period }}</span>
                <span :class="sub">時間</span>
              </div>
              <button :class="deleteButton" title="記録を削除" @click="handleDelete(activity.id)">
                <IconLucideTrash2 :class="deleteIcon" />
              </button>
            </div>
          </div>
        </div>
      </UiDialog>

      <ConfirmDialog
        :open="confirmDialogOpen"
        title="記録の削除"
        description="この記録を削除してもよろしいですか？この操作は取り消せません。"
        confirm-text="削除する"
        cancel-text="キャンセル"
        :error="deleteError ?? undefined"
        :loading="isDeletingActivity"
        @confirm="handleConfirmDelete"
        @cancel="handleCancelDelete"
      />
    </Show>
  </div>
</template>
