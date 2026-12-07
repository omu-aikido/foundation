<script setup lang="ts">
  import IconLucideCalendar from "~icons/lucide/calendar";
  import IconLucideClipboardList from "~icons/lucide/clipboard-list";
  import IconLucideLayoutDashboard from "~icons/lucide/layout-dashboard";
  import IconLucideLogOut from "~icons/lucide/log-out";
  import IconLucideMenu from "~icons/lucide/menu";
  import IconLucidePanelRightClose from "~icons/lucide/panel-right-close";
  import IconLucideToolCase from "~icons/lucide/tool-case";
  import { onBeforeUnmount, ref, useId } from "vue";
  import { RouterLink, useRoute } from "vue-router";
  import { Show, SignOutButton, UserAvatar } from "@clerk/vue";
  import { css } from "styled-system/css";

  const route = useRoute();
  const dialogId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = ref<HTMLDialogElement | null>(null);
  const expanded = ref(false);
  let pressedOutside = false;
  let acceptClose = true;

  const needsOutsideDismiss =
    typeof HTMLDialogElement !== "undefined" && !("closedBy" in HTMLDialogElement.prototype);

  function outsideDialog(event: PointerEvent) {
    const dialog = dialogRef.value;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  function onPointerDown(event: PointerEvent) {
    if (!needsOutsideDismiss || event.button !== 0) return;
    pressedOutside = outsideDialog(event);
  }

  function onPointerUp(event: PointerEvent) {
    if (!needsOutsideDismiss) return;
    const dismiss = pressedOutside && event.button === 0 && outsideDialog(event);
    pressedOutside = false;
    if (dismiss) dialogRef.value?.close();
  }

  function onPointerCancel() {
    pressedOutside = false;
  }

  function openMenu() {
    const dialog = dialogRef.value;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    expanded.value = true;
  }

  function closeMenu() {
    dialogRef.value?.close();
  }

  function onDialogClose() {
    if (!acceptClose) return;
    expanded.value = false;
  }

  function current(path: string) {
    return route.path === path ? "page" : undefined;
  }

  onBeforeUnmount(() => {
    acceptClose = false;
    if (dialogRef.value?.open) dialogRef.value.close();
  });

  const menuButton = css({ w: "8", h: "8", m: "4" });
  const dialog = css({
    position: "fixed",
    top: "0",
    right: "0",
    bottom: "0",
    left: "auto",
    w: "[min(100%, 20rem)]",
    h: "full",
    maxH: "full",
    m: "0",
    border: "none",
    p: "0",
    bg: "base",
    color: "text",
    opacity: "0.9",
    "&:modal": { overscrollBehavior: "contain" },
    _backdrop: {
      overflow: "hidden",
      overscrollBehavior: "contain",
      bg: "black/50",
      backdropFilter: "[blur(4px)]",
    },
    _motionSafe: {
      transform: "translateX(100%)",
      transitionProperty: "transform, overlay, display",
      transitionDuration: "normal",
      transitionTimingFunction: "[ease-in]",
      transitionBehavior: "allow-discrete",
      _backdrop: {
        bg: "transparent",
        transitionProperty: "background-color, overlay, display",
        transitionDuration: "normal",
        transitionTimingFunction: "[ease-in]",
        transitionBehavior: "allow-discrete",
      },
      _open: {
        transform: "translateX(0)",
        transitionDuration: "slow",
        transitionTimingFunction: "[ease-out]",
        _backdrop: {
          bg: "black/50",
          transitionDuration: "slow",
          transitionTimingFunction: "[ease-out]",
        },
        _starting: {
          transform: "translateX(100%)",
          _backdrop: { bg: "transparent" },
        },
      },
    },
  });
  const hidden = css({ srOnly: true });
  const drawerHeader = css({ mt: "4", mr: "4", display: "flex", justifyContent: "flex-end" });
  const body = css({ mx: "5" });
  const nav = css({ mt: "6", gap: "5", display: "flex", flexDirection: "column" });
  const navLink = css({ display: "inline-flex", gap: "2", color: "text", alignItems: "center" });
  const divider = css({ my: "5", mx: "2" });
  const signOut = css({
    gap: "2",
    mx: "5",
    color: "text",
    display: "flex",
    w: "full",
    alignItems: "center",
  });
</script>

<template>
  <button
    type="button"
    :class="menuButton"
    aria-label="メニューを開く"
    :aria-expanded="expanded ? 'true' : 'false'"
    :aria-controls="dialogId"
    @click="openMenu"
  >
    <IconLucideMenu />
  </button>

  <dialog
    :id="dialogId"
    ref="dialogRef"
    :class="dialog"
    closedby="any"
    :aria-labelledby="titleId"
    :aria-describedby="descriptionId"
    @close="onDialogClose"
    @pointercancel="onPointerCancel"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
  >
    <h2 :id="titleId" :class="hidden">サイドメニュー</h2>
    <p :id="descriptionId" :class="hidden">メニューを開いてページを移動できます</p>

    <div :class="drawerHeader">
      <button type="button" aria-label="メニューを閉じる" autofocus @click="closeMenu">
        <IconLucidePanelRightClose />
      </button>
    </div>

    <div :class="body">
      <Show when="signed-in">
        <nav :class="nav">
          <RouterLink to="/" :class="navLink" :aria-current="current('/')" @click="closeMenu">
            <IconLucideLayoutDashboard />
            トップ
          </RouterLink>
          <RouterLink
            to="/record"
            :class="navLink"
            :aria-current="current('/record')"
            @click="closeMenu"
          >
            <IconLucideClipboardList />
            活動記録
          </RouterLink>
          <RouterLink
            to="/account"
            :class="navLink"
            :aria-current="current('/account')"
            @click="closeMenu"
          >
            <UserAvatar alt="User Avatar" rounded />
            アカウント設定
          </RouterLink>
          <hr />
          <a
            href="https://omu-aikido.com/calendar"
            :class="navLink"
            target="_blank"
            rel="noopener noreferrer"
            @click="closeMenu"
          >
            <IconLucideCalendar />
            カレンダー ↗
          </a>
          <a
            href="https://omu-aikido.com/apps"
            :class="navLink"
            target="_blank"
            rel="noopener noreferrer"
            @click="closeMenu"
          >
            <IconLucideToolCase />
            便利ツール ↗
          </a>
        </nav>
      </Show>
    </div>

    <Show when="signed-in">
      <hr :class="divider" />
      <SignOutButton>
        <button type="button" :class="signOut">
          <IconLucideLogOut />
          ログアウト
        </button>
      </SignOutButton>
    </Show>
  </dialog>
</template>
