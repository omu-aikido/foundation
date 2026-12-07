import { beforeEach, describe, expect, mock, test } from "bun:test";
import type { RateLimit } from "@cloudflare/workers-types";

const updateUserMetadataMock = mock(async (_userId: string, payload: Record<string, unknown>) => ({
  id: "member-user",
  publicMetadata: payload.publicMetadata,
}));
const updateUserMock = mock(async (_userId: string, payload: Record<string, unknown>) => ({
  id: "member-user",
  username: payload.username,
  firstName: payload.firstName,
  lastName: payload.lastName,
  imageUrl: "https://img.example/avatar.png",
}));
const updateUserProfileImageMock = mock(async () => undefined);

const clerkUsers = {
  getUser: mock(async (userId: string) => {
    if (userId === "member-user") {
      return {
        id: "member-user",
        username: "aikido-user",
        firstName: "Aiko",
        lastName: "Do",
        imageUrl: "https://img.example/avatar.png",
        privateMetadata: { secret: "do-not-return" },
        unsafeMetadata: { internal: "do-not-return" },
        emailAddresses: [{ emailAddress: "aikido@example.com" }],
        publicMetadata: {
          role: "member",
          grade: null,
          getGradeAt: null,
          joinedAt: null,
          year: "",
          birthday: "",
        },
      };
    }

    throw new Error("user not found");
  }),
  updateUserMetadata: updateUserMetadataMock,
  updateUser: updateUserMock,
  updateUserProfileImage: updateUserProfileImageMock,
};

let sessionClaims: Record<string, unknown> | undefined;
await mock.module("@clerk/hono", () => ({
  getAuth: () => ({
    userId: "member-user",
    isAuthenticated: true,
    sessionClaims,
  }),
}));

await mock.module("@clerk/backend", () => ({
  createClerkClient: () => ({
    users: clerkUsers,
  }),
}));

await mock.module("@/src/lib/observability", () => ({
  notify: mock(() => {}),
}));

const { clerk } = await import("../src/app/user/clerk");

const allowedAccountLimiter: RateLimit = {
  limit: async () => ({ success: true }),
};
const testEnv = {
  CLERK_SECRET_KEY: "test-secret",
  ACCOUNT_MUTATION_RATE_LIMIT: allowedAccountLimiter,
} as Env;

const accountLimitCalls: Array<{ key: string }> = [];
const deniedAccountLimiter: RateLimit = {
  limit: async (options) => {
    accountLimitCalls.push(options);
    return { success: false };
  },
};

const claimedMetadata = {
  role: "captain",
  grade: 1,
  getGradeAt: "2024-04-01",
  joinedAt: 2024,
  year: "b2",
  birthday: "2001-02-03",
};

describe("GET /profile", () => {
  beforeEach(() => {
    clerkUsers.getUser.mockClear();
    sessionClaims = undefined;
  });

  test("reads the profile from session claims without calling Clerk", async () => {
    sessionClaims = { userId: "member-user", metadata: claimedMetadata };
    const res = await clerk.request("http://localhost/profile", {}, testEnv);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      needsProfileCompletion: false,
      profile: { id: "member-user", role: "captain", grade: 1, year: "b2" },
    });
    expect(clerkUsers.getUser).not.toHaveBeenCalled();
  });

  test("reads Clerk when the claimed metadata has no role yet", async () => {
    sessionClaims = { userId: "member-user", metadata: {} };
    const res = await clerk.request("http://localhost/profile", {}, testEnv);

    expect(await res.json()).toMatchObject({ profile: { role: "member" } });
    expect(clerkUsers.getUser).toHaveBeenCalledTimes(1);
  });

  test("returns editable incomplete profile instead of 404", async () => {
    const res = await clerk.request("http://localhost/profile", {}, testEnv);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toMatchObject({
      needsProfileCompletion: true,
      profile: {
        id: "member-user",
        role: "member",
        grade: null,
        joinedAt: null,
        year: "",
        birthday: "",
      },
    });
  });

  test("preserves the chief role from public metadata", async () => {
    clerkUsers.getUser.mockImplementationOnce(async () => ({
      id: "member-user",
      username: "aikido-user",
      firstName: "Aiko",
      lastName: "Do",
      imageUrl: "https://img.example/avatar.png",
      privateMetadata: { secret: "do-not-return" },
      unsafeMetadata: { internal: "do-not-return" },
      emailAddresses: [{ emailAddress: "aikido@example.com" }],
      publicMetadata: {
        role: "chief",
        grade: null,
        getGradeAt: null,
        joinedAt: null,
        year: "",
        birthday: "",
      },
    }));

    const res = await clerk.request("http://localhost/profile", {}, testEnv);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toMatchObject({ profile: { role: "chief" } });
  });
});

describe("GET /clerk/account", () => {
  test("returns only the public account DTO", async () => {
    const res = await clerk.request("http://localhost/account", {}, testEnv);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({
      userId: "member-user",
      username: "aikido-user",
      firstName: "Aiko",
      lastName: "Do",
      imageUrl: "https://img.example/avatar.png",
    });
    expect(json).not.toHaveProperty("privateMetadata");
    expect(json).not.toHaveProperty("unsafeMetadata");
    expect(json).not.toHaveProperty("emailAddresses");
  });
});

describe("PATCH /profile", () => {
  beforeEach(() => {
    clerkUsers.getUser.mockClear();
    updateUserMetadataMock.mockClear();
    sessionClaims = undefined;
  });

  test("keeps the role stored in Clerk, not the possibly stale claim", async () => {
    sessionClaims = { userId: "member-user", metadata: claimedMetadata };
    const res = await clerk.request(
      "http://localhost/profile",
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          grade: 0,
          getGradeAt: null,
          joinedAt: 2024,
          year: "b1",
          birthday: "2001-02-03",
        }),
      },
      testEnv,
    );

    expect(res.status).toBe(200);
    expect(clerkUsers.getUser).toHaveBeenCalledTimes(1);
    expect(updateUserMetadataMock).toHaveBeenCalledWith(
      "member-user",
      expect.objectContaining({ publicMetadata: expect.objectContaining({ role: "member" }) }),
    );
  });

  test("updates birthday on profile payload", async () => {
    const res = await clerk.request(
      "http://localhost/profile",
      {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          grade: 0,
          getGradeAt: null,
          joinedAt: 2024,
          year: "b1",
          birthday: "2001-02-03",
        }),
      },
      testEnv,
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(updateUserMetadataMock).toHaveBeenCalledWith(
      "member-user",
      expect.objectContaining({
        publicMetadata: expect.objectContaining({
          birthday: "2001-02-03",
        }),
      }),
    );
    expect(json).toMatchObject({
      needsProfileCompletion: false,
      profile: {
        id: "member-user",
        birthday: "2001-02-03",
      },
    });
  });
});

describe("PATCH /clerk/account", () => {
  beforeEach(() => {
    clerkUsers.getUser.mockClear();
    updateUserMock.mockClear();
    updateUserProfileImageMock.mockClear();
    accountLimitCalls.length = 0;
  });

  test("returns the user Clerk returns from the update", async () => {
    const body = new FormData();
    body.set("firstName", "Aiko");
    body.set("lastName", "Do");

    const res = await clerk.request("http://localhost/account", { method: "PATCH", body }, testEnv);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      userId: "member-user",
      username: "",
      firstName: "Aiko",
      lastName: "Do",
      imageUrl: "https://img.example/avatar.png",
    });
    expect(clerkUsers.getUser).not.toHaveBeenCalled();
  });

  test("rejects a multipart image and never proxies it to Clerk's Backend API", async () => {
    const body = new FormData();
    body.set("firstName", "Aiko");
    body.set("profileImage", new File(["image"], "avatar.png", { type: "image/png" }));

    const res = await clerk.request("http://localhost/account", { method: "PATCH", body }, testEnv);

    expect(res.status).toBe(400);
    expect(updateUserMock).not.toHaveBeenCalled();
    expect(updateUserProfileImageMock).not.toHaveBeenCalled();
  });

  test("rate-limits before invoking Clerk account updates", async () => {
    const body = new FormData();
    body.set("firstName", "Aiko");

    const res = await clerk.request(
      "http://localhost/account",
      { method: "PATCH", body },
      { ...testEnv, ACCOUNT_MUTATION_RATE_LIMIT: deniedAccountLimiter },
    );

    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("60");
    expect(accountLimitCalls).toEqual([{ key: "member-user:account-update" }]);
    expect(updateUserMock).not.toHaveBeenCalled();
  });
});
