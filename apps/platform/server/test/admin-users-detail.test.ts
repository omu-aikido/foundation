import { describe, expect, mock, test } from "bun:test";

const activityRows = [
  { id: "a3", userId: "target-user", date: "2024-05-03", period: 1.5 },
  { id: "a2", userId: "target-user", date: "2024-04-02", period: 3 },
];
const queries: Array<{ fields: string[]; limit?: number; offset?: number }> = [];

function query(fields: Record<string, unknown> | undefined) {
  const record: { fields: string[]; limit?: number; offset?: number } = {
    fields: Object.keys(fields ?? {}),
  };
  queries.push(record);
  const result = () => {
    if (!fields) return activityRows;
    if ("count" in fields) return [{ count: 3, hours: 6, days: 2 }];
    return [{ total: 4.5 }];
  };
  const chain = Object.assign(Promise.resolve().then(result), {
    from: () => chain,
    where: () => chain,
    orderBy: () => chain,
    limit: (value: number) => {
      record.limit = value;
      return chain;
    },
    offset: (value: number) => {
      record.offset = value;
      return chain;
    },
  });
  return chain;
}

await mock.module("@clerk/backend", () => ({
  createClerkClient: () => ({
    users: {
      getUser: async () => ({
        id: "target-user",
        username: "target",
        firstName: "T",
        lastName: "U",
        imageUrl: "https://img.example/t.png",
        emailAddresses: [],
        publicMetadata: { role: "member", grade: 0, getGradeAt: "2024-04-01", joinedAt: 2024 },
      }),
    },
  }),
}));

await mock.module("../src/db/drizzle", () => ({
  dbClient: () => ({ select: query }),
}));

const { default: usersApp } = await import("../src/app/admin/users");

describe("GET /:userId", () => {
  test("pages and totals activities in SQL", async () => {
    queries.length = 0;
    const res = await usersApp.request("http://localhost/target-user?page=2&limit=2", {}, {
      CLERK_SECRET_KEY: "test-secret",
    } as Env);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toMatchObject({
      activities: activityRows,
      page: 2,
      limit: 2,
      totalActivitiesCount: 3,
      totalEntries: 3,
      totalHours: 6,
      totalDays: 2,
      trainCount: 4,
      doneTrain: 3,
      user: { profile: { norm: { current: 3, required: 40 } } },
    });
    expect(queries.find((q) => q.limit !== undefined)).toMatchObject({ limit: 2, offset: 2 });
  });

  test("falls back to the default page size for invalid paging", async () => {
    queries.length = 0;
    const res = await usersApp.request("http://localhost/target-user?page=0&limit=-1", {}, {
      CLERK_SECRET_KEY: "test-secret",
    } as Env);

    expect(await res.json()).toMatchObject({ page: 1, limit: 10 });
    expect(queries.find((q) => q.limit !== undefined)).toMatchObject({ limit: 10, offset: 0 });
  });
});
