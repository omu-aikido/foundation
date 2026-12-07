import { useClerk } from "@clerk/vue";
import { type Ref, watch } from "vue";
import { createRouter, createWebHistory, type RouteLocationNormalized } from "vue-router";

import { getPublicMetadataRole, isAdminRole } from "./adminGuard";

const HomeView = () => import("@/pages/Home.vue");
const NotFoundView = () => import("@/pages/NotFound.vue");
const RecordView = () => import("@/pages/Record.vue");
const SignInView = () => import("@/pages/SignIn.vue");
const SignUpView = () => import("@/pages/SignUp.vue");
const SignUpVerifyView = () => import("@/pages/SignUpVerify.vue");
const ReleasesView = () => import("@/pages/Releases.vue");
const UserView = () => import("@/pages/account/User.vue");
const AdminAccountsView = () => import("@/pages/admin/Accounts.vue");

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "home",
      component: HomeView,
      meta: { requiresAuth: true },
    },
    {
      path: "/record",
      name: "record",
      component: RecordView,
      meta: { requiresAuth: true },
    },
    {
      path: "/sign-in",
      name: "signIn",
      component: SignInView,
      meta: { requiresAuth: false },
    },
    {
      path: "/sign-up",
      name: "signUp",
      component: SignUpView,
      meta: { requiresAuth: false },
    },
    {
      path: "/sign-up/verify",
      name: "signUpVerify",
      component: SignUpVerifyView,
      meta: { requiresAuth: false },
    },
    {
      path: "/releases",
      name: "releases",
      component: ReleasesView,
      meta: { requiresAuth: true },
    },
    {
      path: "/account",
      name: "accountPortal",
      component: UserView,
      meta: { requiresAuth: true },
    },
    {
      path: "/admin",
      name: "adminDashboard",
      component: () => import("@/pages/admin/Dashboard.vue"),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: "/admin/accounts",
      name: "adminAccounts",
      component: AdminAccountsView,
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: "/admin/users/:userId",
      name: "adminUserDetail",
      component: () => import("@/pages/admin/UserDetail.vue"),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: "/:pathMatch(.*)*",
      name: "notFound",
      component: NotFoundView,
      meta: { requiresAuth: false },
    },
  ],
});

interface ClerkUser {
  publicMetadata: unknown;
}

interface ClerkClient {
  user: ClerkUser | null | undefined;
  loaded: boolean;
}

const CLERK_WAIT_TIMEOUT_MS = 5_000;

// Clerkが利用可能になるまで待つ。ロードに失敗した場合は有限時間で拒否する。
// @clerk/vue はロード完了時に clerk の shallowRef を trigger するので、ポーリングせずに監視する。
export function waitForClerk(
  clerk: Readonly<Ref<ClerkClient | null | undefined>> = useClerk(),
  timeoutMs = CLERK_WAIT_TIMEOUT_MS,
): Promise<ClerkClient> {
  if (clerk.value?.loaded === true) return Promise.resolve(clerk.value);

  return new Promise((resolve, reject) => {
    const stop = watch(clerk, (value) => {
      if (value?.loaded !== true) return;
      clearTimeout(timer);
      stop();
      resolve(value);
    });
    const timer = setTimeout(() => {
      stop();
      reject(new Error("Clerk failed to load before the timeout"));
    }, timeoutMs);
  });
}

// ナビゲーションガード：Clerkの認証を確認
export async function navigationGuard(
  to: Pick<RouteLocationNormalized, "meta" | "name">,
  _from: RouteLocationNormalized,
  waitForClerkFn: () => Promise<ClerkClient> = () => waitForClerk(),
) {
  const requiresAuth = to.meta.requiresAuth === true;
  const requiresAdmin = to.meta.requiresAdmin === true;

  try {
    const clerk = await waitForClerkFn();
    const isAuthenticated = clerk.user !== null && clerk.user !== undefined;

    // 1. 認証が必要だが未ログイン
    if (requiresAuth && !isAuthenticated) {
      return { name: "signIn" };
    }

    // 2. 管理者権限チェック
    if (requiresAdmin) {
      if (!isAuthenticated) {
        return { name: "signIn" };
      }

      const roleValue = getPublicMetadataRole(clerk.user?.publicMetadata);
      const isAdmin = isAdminRole(roleValue);

      if (!isAdmin) {
        return { name: "home" };
      }
    }

    // 3. ログイン済みでサインイン/サインアップ画面に行こうとした場合
    if (
      isAuthenticated &&
      (to.name === "signIn" || to.name === "signUp" || to.name === "signUpVerify")
    ) {
      return { name: "home" };
    }

    return true;
  } catch (error) {
    console.error("Router guard error:", error);
    return requiresAuth || requiresAdmin ? { name: "signIn" } : true;
  }
}

router.beforeEach((to, from) => navigationGuard(to, from));

export default router;
