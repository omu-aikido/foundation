<template>
  <AdminPageLayout>
    <div :class="toolbar">
      <div :class="searchBox">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="名前・メアドで検索..."
          aria-label="名前・メールアドレスで検索"
          :class="searchInput"
        />
      </div>

      <div :class="filterBar">
        <div :class="statusFilters">
          <button
            :class="[filterButton, statusFilter === 'all' ? filterSelected : filterIdle]"
            @click="statusFilter = 'all'"
          >
            全員
          </button>
          <button
            :class="[filterButton, statusFilter === 'unmet' ? filterSelectedUnmet : filterIdle]"
            @click="statusFilter = 'unmet'"
          >
            未達
          </button>
          <button
            :class="[filterButton, statusFilter === 'met' ? filterSelectedMet : filterIdle]"
            @click="statusFilter = 'met'"
          >
            達成済
          </button>
        </div>

        <div :class="gradeField">
          <label for="grade-filter" :class="formLabel">級段位</label>
          <select id="grade-filter" v-model.number="gradeFilter" :class="gradeSelect">
            <option :value="ALL_GRADES">全級段位</option>
            <option v-for="option in gradeOptions" :key="option.grade" :value="option.grade">
              {{ option.name }}
            </option>
          </select>
        </div>
      </div>
    </div>

    <div v-if="loading" :class="loadingContainer">
      <div :class="loadingSpinner" />
      <p :class="sub">Loading...</p>
    </div>

    <div v-else-if="error" :class="errorBox">
      <p>アカウント一覧を読み込めませんでした。検索語や絞り込み条件はそのままで再試行できます。</p>
      <button type="button" :class="retryButton" :disabled="isFetching" @click="refetch()">
        {{ isFetching ? "再取得中..." : "再試行" }}
      </button>
    </div>

    <div v-else :class="results">
      <div v-if="isWide" :class="tableWrap">
        <table :class="usersTable">
          <thead :class="tableHead">
            <tr>
              <th
                scope="col"
                :aria-sort="getAriaSort('name')"
                :class="sortableHeadCell"
                @click.self="toggleSort('name')"
              >
                <button
                  type="button"
                  :class="sortButton"
                  :aria-label="getSortAriaLabel('名前', 'name')"
                  @click="toggleSort('name')"
                >
                  名前
                  <span v-if="sortBy === 'name'" aria-hidden="true" :class="sortMark">
                    {{ sortOrder === "asc" ? "↑" : "↓" }}
                  </span>
                </button>
              </th>
              <th
                scope="col"
                :aria-sort="getAriaSort('role')"
                :class="sortableHeadCell"
                @click.self="toggleSort('role')"
              >
                <button
                  type="button"
                  :class="sortButton"
                  :aria-label="getSortAriaLabel('役職', 'role')"
                  @click="toggleSort('role')"
                >
                  役職
                  <span v-if="sortBy === 'role'" aria-hidden="true" :class="sortMark">
                    {{ sortOrder === "asc" ? "↑" : "↓" }}
                  </span>
                </button>
              </th>
              <th
                scope="col"
                :aria-sort="getAriaSort('grade')"
                :class="sortableHeadCell"
                @click.self="toggleSort('grade')"
              >
                <button
                  type="button"
                  :class="sortButton"
                  :aria-label="getSortAriaLabel('級段位', 'grade')"
                  @click="toggleSort('grade')"
                >
                  級段位
                  <span v-if="sortBy === 'grade'" aria-hidden="true" :class="sortMark">
                    {{ sortOrder === "asc" ? "↑" : "↓" }}
                  </span>
                </button>
              </th>
              <th
                scope="col"
                :aria-sort="getAriaSort('year')"
                :class="sortableHeadCell"
                @click.self="toggleSort('year')"
              >
                <button
                  type="button"
                  :class="sortButton"
                  :aria-label="getSortAriaLabel('学年', 'year')"
                  @click="toggleSort('year')"
                >
                  学年
                  <span v-if="sortBy === 'year'" aria-hidden="true" :class="sortMark">
                    {{ sortOrder === "asc" ? "↑" : "↓" }}
                  </span>
                </button>
              </th>
              <th :class="headCell">級段位取得日</th>
              <th :class="headCell">誕生日</th>
              <th :class="headCellCentered">稽古回数</th>
              <th :class="headCellCentered">必要回数</th>
              <th :class="headCellCentered">達成状態</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="user in sortedUsers"
              :key="user.id"
              :class="userRow"
              @click="openUser(user.id)"
            >
              <td :class="bodyCell">
                <RouterLink
                  :to="{ name: 'adminUserDetail', params: { userId: user.id } }"
                  :aria-label="getUserAriaLabel(user)"
                  :class="userLink"
                  @click.stop
                >
                  <img
                    :src="avatarSrc(user.imageUrl, 24)"
                    alt=""
                    :class="rowAvatar"
                    loading="lazy"
                    decoding="async"
                  />
                  <span :class="userIdentity">
                    <span :class="userName">{{ user.lastName }} {{ user.firstName }}</span>
                    <small :class="sub">{{ user.emailAddress }}</small>
                  </span>
                </RouterLink>
              </td>
              <td :class="bodyCellCentered">{{ user.profile.roleLabel }}</td>
              <td :class="bodyCellCentered">{{ user.profile.gradeLabel }}</td>
              <td :class="bodyCellCentered">{{ user.profile.yearLabel }}</td>
              <td :class="bodyCellCentered">
                {{ formatDateSlash(user.profile.getGradeAt) }}
              </td>
              <td :class="bodyCellCentered">
                {{ formatDateSlash(user.profile.birthday) }}
              </td>
              <td :class="bodyCellCentered">{{ user.profile.norm?.current ?? "-" }}</td>
              <td :class="bodyCellCentered">{{ user.profile.norm?.required ?? "-" }}</td>
              <td :class="bodyCellCentered">
                <template v-if="user.profile.norm">
                  {{ user.profile.norm.isMet ? "達成" : "未達成" }}
                </template>
                <span v-else :class="sub">情報なし</span>
              </td>
            </tr>
            <tr v-if="sortedUsers.length === 0">
              <td colspan="9" :class="emptyCell">ユーザーが見つかりませんでした</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else :class="cards">
        <button
          v-for="user in sortedUsers"
          :key="user.id"
          type="button"
          :class="userCard"
          @click="openUser(user.id)"
        >
          <div :class="cardHeader">
            <img
              :src="avatarSrc(user.imageUrl, 40)"
              alt=""
              :class="cardAvatar"
              loading="lazy"
              decoding="async"
            />
            <div :class="cardIdentity">
              <div :class="userName">{{ user.lastName }} {{ user.firstName }}</div>
              <div :class="email">{{ user.emailAddress }}</div>
            </div>
          </div>

          <div :class="details">
            <div>
              <div :class="sub">学年</div>
              <div :class="detailValue">{{ user.profile.yearLabel }}</div>
            </div>
            <div>
              <div :class="sub">生年月日</div>
              <div :class="detailValue">{{ formatDateSlash(user.profile.birthday) }}</div>
            </div>
            <div>
              <div :class="sub">役職</div>
              <div :class="detailValue">{{ user.profile.roleLabel }}</div>
            </div>
            <div>
              <div :class="sub">級段位</div>
              <div :class="detailValue">{{ user.profile.gradeLabel }}</div>
            </div>
            <div>
              <div :class="sub">取得日</div>
              <div :class="detailValue">{{ formatDateSlash(user.profile.getGradeAt) }}</div>
            </div>
          </div>

          <NormSummary v-if="user.profile.norm" :norm="user.profile.norm" />
          <div v-else :class="noNorm">情報なし</div>
        </button>
      </div>

      <div v-if="!isWide && sortedUsers.length === 0" :class="emptyCards">
        ユーザーが見つかりませんでした
      </div>
    </div>
  </AdminPageLayout>
</template>

<script setup lang="ts">
  import { css } from "styled-system/css";
  import { action, avatar, cell, field, panel, spinner, table } from "styled-system/recipes";
  import AdminPageLayout from "@/components/admin/AdminPageLayout.vue";
  import hc from "@/lib/honoClient";
  import NormSummary from "@/components/admin/NormSummary.vue";
  import { queryKeys } from "@/lib/queryKeys";
  import { useQuery } from "@tanstack/vue-query";
  import { type AdminUserType, formatDateSlash, grade as gradeOptions, Role } from "record-domain";
  import { avatarSrc } from "@/composable/profileImage";
  import { computed, onUnmounted, ref, watch } from "vue";
  import { RouterLink, useRouter } from "vue-router";

  const ALL_GRADES = 999;

  const router = useRouter();
  const searchQuery = ref("");
  const debouncedSearchQuery = ref(searchQuery.value);
  const SEARCH_DEBOUNCE_MS = 300;
  let searchDebounceTimer: ReturnType<typeof setTimeout> | undefined;

  watch(searchQuery, (value) => {
    if (searchDebounceTimer !== undefined) clearTimeout(searchDebounceTimer);

    searchDebounceTimer = setTimeout(() => {
      debouncedSearchQuery.value = value;
      searchDebounceTimer = undefined;
    }, SEARCH_DEBOUNCE_MS);
  });

  onUnmounted(() => {
    if (searchDebounceTimer !== undefined) clearTimeout(searchDebounceTimer);
  });

  const statusFilter = ref<"all" | "met" | "unmet">("all");
  const gradeFilter = ref<number>(ALL_GRADES);
  const sortBy = ref<"role" | "grade" | "year" | "name">("role");
  const sortOrder = ref<"asc" | "desc">("asc");

  const {
    data,
    isLoading: loading,
    isFetching,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: computed(() =>
      queryKeys.admin.accounts({ query: { query: debouncedSearchQuery.value, limit: 100 } }),
    ),
    queryFn: async () => {
      const res = await hc.admin.accounts.$get({
        query: { query: debouncedSearchQuery.value, limit: 100 },
      });
      if (!res.ok) throw new Error("Failed to fetch accounts");
      return res.json();
    },
  });

  const users = computed(() => (data.value?.users ?? []) as AdminUserType[]);
  const error = computed(() => (queryError.value ? "データの取得に失敗しました" : ""));

  const getUserAriaLabel = (user: AdminUserType) => {
    const name = `${user.lastName ?? ""} ${user.firstName ?? ""}`.trim();
    return `${name || user.emailAddress || "ユーザー"}の詳細を開く`;
  };

  type SortField = "role" | "grade" | "year" | "name";

  const getAriaSort = (field: SortField): "ascending" | "descending" | "none" => {
    if (sortBy.value !== field) return "none";
    return sortOrder.value === "asc" ? "ascending" : "descending";
  };

  const getSortAriaLabel = (label: string, field: SortField) => {
    if (sortBy.value !== field) return `${label}で並べ替え`;
    return `${label}で並べ替え（現在${sortOrder.value === "asc" ? "昇順" : "降順"}）`;
  };

  const toggleSort = (field: SortField) => {
    if (sortBy.value === field) {
      sortOrder.value = sortOrder.value === "asc" ? "desc" : "asc";
      return;
    }

    sortBy.value = field;
    sortOrder.value = "asc";
  };

  const filteredUsers = computed(() => {
    return users.value.filter((user) => {
      if (gradeFilter.value !== ALL_GRADES && user.profile.grade !== gradeFilter.value) {
        return false;
      }

      if (statusFilter.value === "met" && !user.profile.norm?.isMet) {
        return false;
      }

      if (statusFilter.value === "unmet" && (!user.profile.norm || user.profile.norm.isMet)) {
        return false;
      }

      return true;
    });
  });

  const sortedUsers = computed(() => {
    return [...filteredUsers.value].sort((a, b) => {
      switch (sortBy.value) {
        case "role": {
          const roleComparison = Role.compare(
            a.profile.role || "member",
            b.profile.role || "member",
          );
          return sortOrder.value === "asc" ? roleComparison : -roleComparison;
        }
        case "grade": {
          const gradeA = a.profile.grade ?? 99;
          const gradeB = b.profile.grade ?? 99;
          const gradeComparison = gradeA - gradeB;
          return sortOrder.value === "asc" ? gradeComparison : -gradeComparison;
        }
        case "year": {
          const yearA = a.profile.year || "";
          const yearB = b.profile.year || "";
          const yearComparison = yearA.localeCompare(yearB);
          return sortOrder.value === "asc" ? yearComparison : -yearComparison;
        }
        case "name": {
          const nameA = `${a.lastName} ${a.firstName}`;
          const nameB = `${b.lastName} ${b.firstName}`;
          const nameComparison = nameA.localeCompare(nameB, "ja");
          return sortOrder.value === "asc" ? nameComparison : -nameComparison;
        }
        default: {
          return 0;
        }
      }
    });
  });

  const openUser = (userId: string) => {
    router.push(`/admin/users/${userId}`);
  };

  const toolbar = css({ display: "flex", flexDirection: { base: "column", sm: "row" }, gap: "3" });
  const searchBox = css({
    display: "flex",
    gap: "2",
    w: { base: "full", sm: "auto" },
    ml: { sm: "auto" },
  });
  const searchInput = css({
    flex: "1",
    minW: "0",
    w: { sm: "72" },
    px: "3",
    py: "2",
    color: "text",
    bg: "base",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "overlay.0",
    borderRadius: "md",
    transitionProperty: "box-shadow",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _placeholder: { color: "subtext" },
    _focus: { outlineStyle: "none", boxShadow: "focusRing" },
  });
  const filterBar = css({ display: "flex", flexDirection: "row", alignItems: "center", gap: "2" });
  const statusFilters = css({
    display: "flex",
    w: "fit",
    p: "1",
    bg: "overlay.1",
    borderRadius: "lg",
  });
  const filterButton = css({
    px: "3",
    py: "1.5",
    fontSize: "sm",
    lineHeight: "sm",
    fontWeight: "medium",
    borderStyle: "none",
    borderRadius: "md",
    cursor: "pointer",
    transitionProperty: "all",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { color: "text" },
  });
  const filterIdle = css({ color: "subtext" });
  const filterSelected = css({ color: "text", bg: "surface.1", boxShadow: "sm" });
  const filterSelectedUnmet = css({ color: "red.500", bg: "surface.1", boxShadow: "sm" });
  const filterSelectedMet = css({ color: "green.500", bg: "surface.1", boxShadow: "sm" });
  const gradeField = css({ display: "flex", flexDirection: "column", gap: "1" });
  const formLabel = css({ textStyle: "label", color: "subtext" });
  const gradeSelect = [field(), css({ w: "fit" })];
  const loadingContainer = css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minH: "[12.5rem]",
  });
  const loadingSpinner = spinner();
  const sub = css({ textStyle: "sub", color: "subtext" });
  const errorBox = css({
    p: "4",
    color: "red.500",
    bg: "red.500/10",
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: "red.500/20",
    borderRadius: "md",
  });
  const retryButton = [action({ tone: "secondary" }), css({ mt: "3" })];
  const results = css({ w: "full" });
  // テーブルとカードの両方を描画しない。md 以上（48rem）でテーブル。
  const wideQuery = window.matchMedia("(min-width: 48rem)");
  const isWide = ref(wideQuery.matches);
  const onWideChange = (event: MediaQueryListEvent) => {
    isWide.value = event.matches;
  };
  wideQuery.addEventListener("change", onWideChange);
  onUnmounted(() => wideQuery.removeEventListener("change", onWideChange));
  const tableWrap = css({ overflowX: "auto" });
  const usersTable = table();
  const tableHead = css({
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.0",
  });
  const sortableHeadCell = [
    cell({ head: true }),
    css({
      px: { md: "6" },
      cursor: "pointer",
      userSelect: "none",
      transitionProperty:
        "color, background-color, border-color, text-decoration-color, fill, stroke",
      transitionTimingFunction: "default",
      transitionDuration: "fast",
      _hover: { bg: "overlay.0" },
    }),
  ];
  const sortButton = css({
    display: "flex",
    alignItems: "center",
    w: "full",
    p: "0",
    fontFamily: "inherit",
    color: "inherit",
    textAlign: "left",
    bg: "transparent",
    borderStyle: "none",
    borderRadius: "sm",
    cursor: "pointer",
    _focusVisible: { outlineStyle: "none", boxShadow: "focusRing" },
  });
  const sortMark = css({ ml: "1" });
  const headCell = [cell({ head: true }), css({ px: { md: "6" } })];
  const headCellCentered = [cell({ head: true }), css({ px: { md: "6" }, textAlign: "center" })];
  const userRow = css({
    cursor: "pointer",
    borderBottomWidth: "1px",
    borderBottomStyle: "solid",
    borderColor: "overlay.0",
    transitionProperty:
      "color, background-color, border-color, text-decoration-color, fill, stroke",
    transitionTimingFunction: "default",
    transitionDuration: "fast",
    _hover: { bg: "overlay.0" },
    _last: { borderBottomWidth: "0" },
  });
  const bodyCell = [cell(), css({ px: { md: "6" } })];
  const bodyCellCentered = [cell(), css({ px: { md: "6" }, textAlign: "center" })];
  const userLink = css({
    display: "flex",
    alignItems: "center",
    gap: "2",
    textDecoration: "none",
    borderRadius: "sm",
    _focusVisible: { outlineStyle: "none", boxShadow: "focusRing" },
  });
  const rowAvatar = [avatar({ size: "sm" }), css({ ml: "1" })];
  const userIdentity = css({ display: "flex", flexDirection: "column" });
  const userName = css({ fontWeight: "medium", color: "text" });
  const emptyCell = css({ p: "12", color: "subtext", textAlign: "center" });
  const cards = css({ display: "flex", flexDirection: "column", gap: "3" });
  const userCard = [
    panel(),
    css({ display: "flex", flexDirection: "column", gap: "4", textAlign: "left" }),
  ];
  const cardHeader = css({ display: "flex", alignItems: "center", gap: "3" });
  const cardAvatar = avatar({ size: "md" });
  const cardIdentity = css({ flex: "1", minW: "0" });
  const email = css({ truncate: true, textStyle: "sub", color: "subtext" });
  const details = css({
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "3",
    fontSize: "sm",
    lineHeight: "sm",
  });
  const detailValue = css({ color: "text" });
  const noNorm = css({
    px: "3",
    py: "2",
    textStyle: "sub",
    color: "subtext",
    bg: "overlay.0",
    borderRadius: "md",
  });
  const emptyCards = css({
    py: "12",
    color: "subtext",
    textAlign: "center",
  });
</script>
