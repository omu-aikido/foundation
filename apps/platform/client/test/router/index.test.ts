import { describe, expect, mock, test } from "bun:test";
import { nextTick, shallowRef, triggerRef } from "vue";

type RegisteredGuard = (...args: unknown[]) => unknown;
let registeredGuard: RegisteredGuard | undefined;

await mock.module("vue-router", () => ({
  createWebHistory: () => ({}),
  createRouter: () => ({
    beforeEach: (guard: RegisteredGuard) => {
      registeredGuard = guard;
    },
  }),
}));

const pluginClerk = shallowRef<{ loaded: boolean; user: null } | null>(null);
await mock.module("@clerk/vue", () => ({ useClerk: () => pluginClerk }));

const { navigationGuard, waitForClerk } = await import("../../src/router/index");

describe("Clerk router waiting", () => {
  test("resolves when the plugin reports Clerk as loaded", async () => {
    const clerk = shallowRef<{ loaded: boolean; user: null } | null>(null);
    const waiting = waitForClerk(clerk, 1_000);

    clerk.value = { loaded: false, user: null };
    await nextTick();
    clerk.value.loaded = true;
    triggerRef(clerk);

    expect(await waiting).toBe(clerk.value);
  });

  test("rejects after a finite wait when Clerk never loads", async () => {
    const error = await waitForClerk(shallowRef(null), 10).then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("Clerk failed to load before the timeout");
  });
});

describe("Clerk navigation guard", () => {
  const getRegisteredGuard = () => {
    if (!registeredGuard) throw new Error("Router guard was not registered");
    return registeredGuard as unknown as (
      to: Parameters<typeof navigationGuard>[0],
      from: Parameters<typeof navigationGuard>[1],
    ) => ReturnType<typeof navigationGuard>;
  };

  const from = {} as Parameters<typeof navigationGuard>[1];
  const route = (meta: { requiresAuth?: boolean; requiresAdmin?: boolean }, name = "record") =>
    ({ meta, name }) as Parameters<typeof navigationGuard>[0];

  test("applies the registered guard after Clerk loads", async () => {
    const guard = getRegisteredGuard();
    pluginClerk.value = { loaded: true, user: null };

    expect(await guard(route({ requiresAuth: true }), from)).toEqual({ name: "signIn" });
  });

  test("fails closed for protected routes when Clerk fails", async () => {
    const waitThatFails = async () => {
      throw new Error("Clerk failed to load before the timeout");
    };
    const originalConsoleError = console.error;
    console.error = () => {};

    try {
      expect(await navigationGuard(route({ requiresAuth: true }), from, waitThatFails)).toEqual({
        name: "signIn",
      });
      expect(await navigationGuard(route({ requiresAdmin: true }), from, waitThatFails)).toEqual({
        name: "signIn",
      });
      expect(await navigationGuard(route({}, "notFound"), from, waitThatFails)).toBe(true);
    } finally {
      console.error = originalConsoleError;
    }
  });
});
