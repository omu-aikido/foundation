<script setup lang="ts">
  import IconLucideChevronLeft from "~icons/lucide/chevron-left";
  import IconLucideChevronRight from "~icons/lucide/chevron-right";
  import type { Activity } from "record-domain";
  import ActivityDayRow from "@/components/record/ActivityDayRow.vue";
  import { computed } from "vue";
  import { ja } from "date-fns/locale";
  import * as dateFns from "date-fns";
  import { css } from "styled-system/css";

  interface Props {
    activities: readonly Activity[];
    loading?: boolean;
    currentMonth?: Date;
  }

  interface Emits {
    (e: "changeMonth", date: Date): void;
    (e: "selectDate", date: string): void;
  }

  const props = withDefaults(defineProps<Props>(), {
    currentMonth: () => new Date(),
  });

  const emit = defineEmits<Emits>();

  const daysInMonth = computed(() => {
    const start = dateFns.startOfMonth(props.currentMonth);
    const end = dateFns.endOfMonth(props.currentMonth);
    return dateFns.eachDayOfInterval({ start, end });
  });

  const activitiesByDate = computed(() => {
    const grouped = new Map<string, Activity[]>();

    for (const activity of props.activities) {
      const parsedDate = dateFns.parseISO(activity.date);
      if (Number.isNaN(parsedDate.getTime())) continue;

      const dateKey = dateFns.format(parsedDate, "yyyy-MM-dd");
      const activitiesForDate = grouped.get(dateKey);
      if (activitiesForDate) {
        activitiesForDate.push(activity);
      } else {
        grouped.set(dateKey, [activity]);
      }
    }

    return grouped;
  });

  const dayRows = computed(() => {
    return daysInMonth.value.map((date) => ({
      date,
      activities: activitiesByDate.value.get(dateFns.format(date, "yyyy-MM-dd")) ?? [],
    }));
  });

  const handlePrevMonth = () => {
    emit("changeMonth", dateFns.subMonths(props.currentMonth, 1));
  };

  const handleNextMonth = () => {
    emit("changeMonth", dateFns.addMonths(props.currentMonth, 1));
  };

  const handleDateSelect = (date: string) => {
    emit("selectDate", date);
  };

  const formatHeader = (date: Date) => {
    return dateFns.format(date, "yyyy年 M月", { locale: ja });
  };

  const header = css({
    top: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    p: "3",
    px: "4",
    bg: "base",
    position: "sticky",
    zIndex: "20",
  });
  const monthButton = css({
    p: "1",
    color: "subtext",
    cursor: "pointer",
    borderRadius: "full",
    borderStyle: "none",
    bg: "transparent",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
  });
  const monthTitle = css({ fontSize: "lg", lineHeight: "lg", fontWeight: "bold", color: "text" });
  const list = css({
    p: "0",
    display: "flex",
    h: "full",
    flex: "1",
    flexDirection: "column",
    overflow: "hidden",
    overflowY: "auto",
  });
  const skeletonList = css({ p: "4", display: "flex", flexDirection: "column", gap: "4" });
  const skeletonRow = css({ gap: "4", animation: "pulse", display: "flex", alignItems: "center" });
  const skeletonDay = css({
    w: "12",
    h: "12",
    borderRadius: "lg",
    bg: "overlay.1",
    flexShrink: "0",
  });
  const skeletonBar = css({ h: "4", borderRadius: "md", bg: "overlay.1", w: "1/3" });
  const days = css({ display: "flex", flexDirection: "column" });
</script>

<template>
  <div :class="header">
    <button
      type="button"
      aria-label="前の月"
      :class="monthButton"
      data-testid="prev-month-btn"
      @click="handlePrevMonth"
    >
      <IconLucideChevronLeft />
    </button>

    <h2 :class="monthTitle" data-testid="month-header">
      {{ formatHeader(currentMonth) }}
    </h2>

    <button
      type="button"
      aria-label="次の月"
      :class="monthButton"
      data-testid="next-month-btn"
      @click="handleNextMonth"
    >
      <IconLucideChevronRight />
    </button>
  </div>

  <div :class="list" data-testid="activity-list">
    <div v-if="loading && activities.length === 0" :class="skeletonList">
      <div v-for="i in 28" :key="i" :class="skeletonRow">
        <div :class="skeletonDay" />
        <div :class="skeletonBar" />
      </div>
    </div>

    <div v-else :class="days">
      <ActivityDayRow
        v-for="day in dayRows"
        :key="day.date.toISOString()"
        :date="day.date"
        :activities="day.activities"
        @select-date="handleDateSelect"
      />
    </div>
  </div>
</template>
