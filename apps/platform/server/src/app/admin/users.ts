import { activity } from "../../db/schema";
import { createClerkClient } from "@clerk/backend";
import { dbClient } from "../../db/drizzle";
import { getAuth } from "@clerk/hono";
import { Hono } from "hono";
import { notify } from "../../lib/observability";
import {
  buildPromotionProgressFromPracticeCount,
  countPracticeDays,
  resolvePromotionSince,
  Role,
} from "record-domain";
import { type } from "arktype";
import * as drizzleOrm from "drizzle-orm";
import * as helpers from "./helpers";
import type { AdminEnv } from "../../middleware/admin";
import { schema } from "../../lib/handler";
import { createFactory } from "hono/factory";

import { getUsersNorm } from "./stats";

// ============================================================
// Helper Functions
// ============================================================

const getUserActivityPage = (env: Env, userId: string, page: number, limit: number) =>
  dbClient(env)
    .select()
    .from(activity)
    .where(drizzleOrm.eq(activity.userId, userId))
    .orderBy(drizzleOrm.desc(activity.date))
    .limit(limit)
    .offset((page - 1) * limit);

const getUserActivityTotals = async (env: Env, userId: string) => {
  const [totals] = await dbClient(env)
    .select({
      count: drizzleOrm.sql<number>`COUNT(*)`,
      hours: drizzleOrm.sql<number>`COALESCE(SUM(${activity.period}), 0)`,
      days: drizzleOrm.sql<number>`COUNT(DISTINCT ${activity.date})`,
    })
    .from(activity)
    .where(drizzleOrm.eq(activity.userId, userId));
  return {
    count: Number(totals?.count ?? 0),
    hours: Number(totals?.hours ?? 0),
    days: Number(totals?.days ?? 0),
  };
};

const getUserPeriodSince = async (env: Env, userId: string, since: string) => {
  const [result] = await dbClient(env)
    .select({ total: drizzleOrm.sql<number>`COALESCE(SUM(${activity.period}), 0)` })
    .from(activity)
    .where(
      drizzleOrm.and(drizzleOrm.eq(activity.userId, userId), drizzleOrm.gte(activity.date, since)),
    );
  return Number(result?.total ?? 0);
};

function validateAdminJoinedAt(joinedAt: number | null) {
  const currentYear = new Date().getFullYear();
  const minJoinedAt = currentYear - 4;
  const maxJoinedAt = currentYear + 1;

  if (joinedAt !== null && (joinedAt < minJoinedAt || joinedAt > maxJoinedAt)) {
    return `入部年度は${minJoinedAt}年から${maxJoinedAt}年の間で入力してください`;
  }

  return null;
}

async function getTargetRole(
  clerkClient: ReturnType<typeof createClerkClient>,
  targetUserId: string,
) {
  const targetUser = await clerkClient.users.getUser(targetUserId);
  const targetProfileParsed = helpers.publicMetadataProfileSchema(
    helpers.coerceProfileMetadata(targetUser.publicMetadata),
  );
  return targetProfileParsed instanceof type.errors
    ? Role.MEMBER
    : (Role.fromString(targetProfileParsed.role ?? "member") ?? Role.MEMBER);
}

function positiveInteger(value: string | number | undefined, fallback: number) {
  const number = Math.trunc(Number(value));
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function normalizeOptionalDate(dateText: string | null | undefined) {
  return typeof dateText === "string" ? new Date(`${dateText}T00:00:00.000Z`) : null;
}

const { defineHandler } = createFactory<AdminEnv>();

const userIdParam = schema(type({ userId: "string" }));

// ============================================================
// Routes
// ============================================================

const app = new Hono<AdminEnv>()
  // List all users (from accounts.ts)
  .get(
    "/",
    defineHandler({ query: schema(helpers.accountsQuerySchema) })(
      async (c, { query: { query, limit } }) => {
        const clerkClient = createClerkClient({
          secretKey: c.env.CLERK_SECRET_KEY,
        });

        const userLimit = Number(limit ?? 20);

        const clerkUsers = await clerkClient.users.getUserList({
          limit: userLimit,
          query: query ?? "",
          orderBy: "created_at",
        });

        const norms = await getUsersNorm(c.env, clerkUsers.data);
        const users = clerkUsers.data.map((clerkUser) => {
          const user = helpers.toAdminUser(clerkUser);
          const norm = norms.find((item) => item.userId === clerkUser.id);
          if (!norm) return user;
          return Object.assign({}, user, {
            profile: Object.assign({}, user.profile, { norm }),
          });
        });
        return c.json({ users, query: query ?? "" });
      },
    ),
  )

  // Get single user details
  .get(
    "/:userId",
    defineHandler({ param: userIdParam, query: schema(helpers.userActivitiesQuerySchema) })(
      async (c, { param: { userId }, query: { page: rawPage, limit: rawLimit } }) => {
        const page = positiveInteger(rawPage, 1);
        const limit = Math.min(positiveInteger(rawLimit, 10), 100);

        const clerkClient = createClerkClient({
          secretKey: c.env.CLERK_SECRET_KEY,
        });

        try {
          const [clerkUser, activities, totals] = await Promise.all([
            clerkClient.users.getUser(userId),
            getUserActivityPage(c.env, userId, page, limit),
            getUserActivityTotals(c.env, userId),
          ]);
          const user = helpers.toAdminUser(clerkUser);

          const profileParse = helpers.publicMetadataProfileSchema(
            helpers.coerceProfileMetadata(clerkUser.publicMetadata),
          );
          const profile =
            profileParse instanceof type.errors ? null : { ...profileParse, id: clerkUser.id };

          const periodSince = await getUserPeriodSince(
            c.env,
            userId,
            resolvePromotionSince(profile),
          );
          const norm = buildPromotionProgressFromPracticeCount(
            profile?.grade,
            countPracticeDays(periodSince),
          );
          const totalActivitiesCount = totals.count;
          const totalHours = totals.hours;
          const totalDays = totals.days;
          const trainCount = Math.floor(totalHours / 1.5);
          const doneTrain = norm.current;

          return c.json({
            user: Object.assign({}, user, {
              profile: Object.assign({}, user.profile, { norm }),
            }),
            profile,
            activities,
            trainCount,
            doneTrain,
            page,
            totalActivitiesCount,
            limit,
            totalDays,
            totalEntries: totalActivitiesCount,
            totalHours,
          });
        } catch (e) {
          const error = e instanceof Error ? e : new Error(String(e));
          notify(c, error, { statusCode: 404, userId });
          return c.json({ error: "User not found" }, 404);
        }
      },
    ),
  )

  .patch(
    "/:userId/profile",
    defineHandler({ param: userIdParam, json: schema(helpers.adminProfileUpdateSchema) })(
      async (c, { param: { userId: targetUserId }, json: parsed }) => {
        const auth = getAuth(c);
        if (!auth.isAuthenticated) return c.json({ error: "認証されていません" }, 401);

        const { year, grade, role, joinedAt, birthday } = parsed;

        const joinedAtError = validateAdminJoinedAt(joinedAt);
        if (joinedAtError !== null) return c.json({ error: joinedAtError }, 400);

        const clerkClient = createClerkClient({
          secretKey: c.env.CLERK_SECRET_KEY,
        });

        const adminRole = c.get("adminRole");
        const targetCurrentRole = await getTargetRole(clerkClient, targetUserId);

        if (Role.compare(adminRole.role, targetCurrentRole.role) > 0) {
          return c.json({ error: "現在の権限より上書きできません" }, 403);
        }

        const requestedRole = Role.fromString(role);
        if (!requestedRole || Role.compare(adminRole.role, requestedRole.role) > 0) {
          return c.json({ error: "権限が不足しています" }, 403);
        }

        const normalizedGetGradeAt = normalizeOptionalDate(parsed.getGradeAt);
        if (normalizedGetGradeAt && Number.isNaN(normalizedGetGradeAt.getTime())) {
          return c.json({ error: "級段位取得日の形式が正しくありません" }, 400);
        }

        const normalizedBirthday = normalizeOptionalDate(birthday);
        if (normalizedBirthday && Number.isNaN(normalizedBirthday.getTime())) {
          return c.json({ error: "誕生日の形式が正しくありません" }, 400);
        }

        const updatedMetadata = {
          grade,
          getGradeAt: normalizedGetGradeAt
            ? helpers.formatDateToJSTString(normalizedGetGradeAt)
            : null,
          joinedAt,
          year,
          birthday: normalizedBirthday ? helpers.formatDateToJSTString(normalizedBirthday) : null,
          role,
        };

        await clerkClient.users.updateUserMetadata(targetUserId, {
          publicMetadata: updatedMetadata,
        });

        return c.json({ success: true, updatedMetadata }, 200);
      },
    ),
  )

  .delete("/:userId", async (c) => {
    const auth = getAuth(c);
    if (!auth.isAuthenticated) return c.json({ error: "認証されていません" }, 401);

    const targetUserId = c.req.param("userId");

    if (auth.userId === targetUserId) {
      return c.json({ error: "自分自身を削除することはできません" }, 400);
    }

    const clerkClient = createClerkClient({
      secretKey: c.env.CLERK_SECRET_KEY,
    });

    const adminRole = c.get("adminRole");

    try {
      const targetRole = await getTargetRole(clerkClient, targetUserId);

      if (Role.compare(adminRole.role, targetRole.role) >= 0) {
        return c.json({ error: "自分以上の権限を持つユーザーは削除できません" }, 403);
      }

      try {
        const db = dbClient(c.env);
        await db.delete(activity).where(drizzleOrm.eq(activity.userId, targetUserId));
      } catch (activityDeleteError) {
        const error =
          activityDeleteError instanceof Error
            ? activityDeleteError
            : new Error(String(activityDeleteError));
        notify(c, error, {
          statusCode: 500,
          targetUserId,
          activityDeleteFailed: true,
        });
        return c.json({ error: "活動記録の削除に失敗しました" }, 500);
      }
      await clerkClient.users.deleteUser(targetUserId);
      return c.json({ success: true }, 200);
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      notify(c, error, { statusCode: 500, targetUserId });
      return c.json({ error: "ユーザーの削除に失敗しました" }, 500);
    }
  });

export default app;
