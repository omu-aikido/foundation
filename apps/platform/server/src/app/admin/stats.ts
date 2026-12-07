import { activity } from "../../db/schema";
import { dbClient } from "../../db/drizzle";
import { Hono } from "hono";
import { type } from "arktype";
import { createClerkClient, type User } from "@clerk/backend";
import * as drizzleOrm from "drizzle-orm";
import * as helpers from "./helpers";
import * as share from "record-domain";

// ============================================================
// Dashboard - Inactive Users
// ============================================================

const getDashboardStats = async (env: Env, secretKey: string) => {
  const clerkClient = createClerkClient({ secretKey });
  const db = dbClient(env);

  // Define "Inactive" threshold (3 weeks ago)
  const now = helpers.getJST(new Date());
  const threeWeeksAgo = new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000);
  const threeWeeksAgoStr = threeWeeksAgo.toISOString().split("T")[0];

  const [usersRes, activeUsersQuery] = await Promise.all([
    clerkClient.users.getUserList({ limit: 100 }),
    db
      .selectDistinct({ userId: activity.userId })
      .from(activity)
      .where(drizzleOrm.gte(activity.date, threeWeeksAgoStr)),
  ]);
  const allUsers = usersRes.data;

  const activeUserIds = new Set(activeUsersQuery.map((a) => a.userId));

  // Filter users without recent activity
  const inactiveClerkUsers = allUsers.filter((user) => !activeUserIds.has(user.id));

  return {
    inactiveUsers: inactiveClerkUsers.map((u) => helpers.toAdminUser(u)),
    thresholdDate: threeWeeksAgoStr,
  };
};

// ============================================================
// Norms - Training Progress
// ============================================================

export async function getUsersNorm(env: Env, clerkUsers: User[]) {
  const db = dbClient(env);

  const validProfiles = clerkUsers
    .map((u) => {
      const result = helpers.publicMetadataProfileSchema(u.publicMetadata);
      if (result instanceof type.errors) return null;
      return { ...result, id: u.id };
    })
    .filter(
      (
        p,
      ): p is {
        id: string;
      } & typeof helpers.publicMetadataProfileSchema.infer => p !== null,
    );

  if (validProfiles.length === 0) return [];

  const conditions = validProfiles.map((profile) => {
    const gradeDate = share.resolvePromotionSince(profile);
    return drizzleOrm.and(
      drizzleOrm.eq(activity.userId, profile.id),
      drizzleOrm.gte(activity.date, gradeDate),
    );
  });

  const totals = await db
    .select({
      userId: activity.userId,
      total: drizzleOrm.sql<number>`COALESCE(SUM(${activity.period}), 0)`,
    })
    .from(activity)
    .where(drizzleOrm.or(...conditions))
    .groupBy(activity.userId);
  const totalByUser = new Map(totals.map((row) => [row.userId, Number(row.total)]));

  return validProfiles.map((profile) => {
    const summary = share.buildPromotionProgressFromPracticeCount(
      profile.grade,
      share.countPracticeDays(totalByUser.get(profile.id) ?? 0),
    );

    return Object.assign({}, summary, {
      userId: profile.id,
      grade: Number(profile.grade ?? 0),
      gradeLabel: share.translateGrade(profile.grade ?? 0),
      lastPromotionDate: profile.getGradeAt ?? null,
    });
  });
}

// ============================================================
// Routes
// ============================================================

const app = new Hono<{ Bindings: Env }>().get("/dashboard", async (c) => {
  const stats = await getDashboardStats(c.env, c.env.CLERK_SECRET_KEY);
  return c.json(stats);
});

export default app;
