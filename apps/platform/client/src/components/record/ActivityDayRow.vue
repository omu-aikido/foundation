<script setup lang="ts">
  import IconLucidePlus from "~icons/lucide/plus";
  import type { Activity } from "record-domain";
  import { computed } from "vue";
  import { css } from "styled-system/css";
  import { ja } from "date-fns/locale";
  import * as dateFns from "date-fns";

  interface Props {
    date: Date;
    activities: readonly Activity[];
  }

  interface Emits {
    (e: "selectDate", date: string): void;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<Emits>();

  const totalPeriod = computed(() =>
    props.activities.reduce((sum, activity) => sum + activity.period, 0),
  );

  const handleDateClick = () => {
    emit("selectDate", dateFns.format(props.date, "yyyy-MM-dd"));
  };

  const formatDate = (date: Date) => {
    return dateFns.format(date, "yyyy年M月d日", { locale: ja });
  };

  const accessibleLabel = computed(() => {
    const dateLabel = formatDate(props.date);
    if (props.activities.length === 0) return `${dateLabel}、記録を追加`;
    return `${dateLabel}、合計${totalPeriod.value}時間、${props.activities.length}件の記録`;
  });

  const getDay = (date: Date) => {
    return dateFns.format(date, "d");
  };

  const getWeekday = (date: Date) => {
    return dateFns.format(date, "E", { locale: ja });
  };

  const isSunday = (date: Date) => {
    return date.getDay() === 0;
  };

  const isSaturday = (date: Date) => {
    return date.getDay() === 6;
  };

  const isToday = (date: Date) => {
    return dateFns.isSameDay(date, new Date());
  };

  const transitionColors = {
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
  } as const;

  const row = css({
    minH: "16",
    borderColor: "overlay.0",
    position: "relative",
    display: "flex",
    cursor: "pointer",
    alignItems: "stretch",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    ...transitionColors,
  });
  const today = css({ bg: "blue.50/10" });
  const otherDay = css({ _hover: { bg: "surface.0" } });
  const dateColumn = css({
    display: "flex",
    flexDirection: "column",
    gap: "4",
    w: "12",
    p: "2",
    flexShrink: "0",
    alignItems: "center",
    justifyContent: "center",
    ...transitionColors,
  });
  const dayNumber = css({ fontSize: "lg", fontWeight: "bold", lineHeight: "none" });
  const dayNumberColor = css({ color: "text" });
  const weekday = css({ fontSize: "xs", fontWeight: "medium", mt: "1", lineHeight: "none" });
  const weekdayColor = css({ color: "subtext" });
  const sunday = css({ color: "red.500" });
  const saturday = css({ color: "blue.500" });
  const summaryColumn = css({
    p: "2",
    display: "flex",
    flex: "1",
    flexDirection: "column",
    justifyContent: "center",
  });
  const summary = css({ display: "flex", alignItems: "center", justifyContent: "space-between" });
  const total = css({ gap: "2", display: "flex", alignItems: "baseline" });
  const sub = css({ textStyle: "sub", color: "subtext" });
  const totalValue = css({ fontSize: "xl", lineHeight: "xl", fontWeight: "bold", color: "text" });
  const addHint = css({
    display: "flex",
    h: "full",
    alignItems: "center",
    opacity: "0",
    _hover: { opacity: "1" },
  });
  const addLabel = css({
    gap: "1",
    color: "overlay.0",
    display: "inline-flex",
    alignItems: "center",
    transitionProperty: "opacity",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
  });
</script>

<template>
  <div
    :class="[row, isToday(date) ? today : otherDay]"
    role="button"
    tabindex="0"
    :aria-label="accessibleLabel"
    data-testid="day-item"
    @click="handleDateClick"
    @keydown.enter.prevent="handleDateClick"
    @keydown.space.prevent="handleDateClick"
  >
    <div :class="dateColumn">
      <span
        :class="[dayNumber, isSunday(date) ? sunday : isSaturday(date) ? saturday : dayNumberColor]"
      >
        {{ getDay(date) }}
      </span>
      <span
        :class="[weekday, isSunday(date) ? sunday : isSaturday(date) ? saturday : weekdayColor]"
      >
        {{ getWeekday(date) }}
      </span>
    </div>

    <div :class="summaryColumn">
      <div v-if="activities.length > 0" :class="summary">
        <div :class="total">
          <span :class="sub">合計</span>
          <span :class="totalValue">
            {{ totalPeriod }}
          </span>
          <span :class="sub">時間</span>
        </div>
        <span :class="sub"> {{ activities.length }}件の記録 </span>
      </div>

      <div v-else :class="addHint">
        <span :class="addLabel">
          <IconLucidePlus />
          記録を追加
        </span>
      </div>
    </div>
  </div>
</template>
