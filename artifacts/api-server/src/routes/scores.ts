import { Router, type IRouter } from "express";
import { desc, sql } from "drizzle-orm";
import { db, scoresTable } from "@workspace/db";
import { ListScoresQueryParams, CreateScoreBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatDateTime(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

function serializeScore(row: typeof scoresTable.$inferSelect) {
  const dt = row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt);
  const formatted = formatDateTime(dt);
  return {
    id: row.id,
    playerName: row.playerName,
    score: row.score,
    dateTime: formatted,
    timestamp: dt.toISOString(),
  };
}

router.get("/scores", async (req, res) => {
  const parsed = ListScoresQueryParams.safeParse({
    limit: req.query.limit !== undefined ? Number(req.query.limit) : undefined,
  });

  const limit = parsed.success && parsed.data.limit ? parsed.data.limit : 20;

  try {
    const rows = await db
      .select()
      .from(scoresTable)
      .orderBy(desc(scoresTable.score), desc(scoresTable.createdAt))
      .limit(limit);

    res.json(rows.map(serializeScore));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch leaderboard scores");
    res.status(500).json({ error: "Failed to fetch leaderboard scores" });
  }
});

router.get("/scores/summary", async (req, res) => {
  try {
    const [stats] = await db
      .select({
        totalRuns: sql<number>`count(*)::int`,
        uniquePlayers: sql<number>`count(distinct lower(${scoresTable.playerName}))::int`,
        topScore: sql<number>`coalesce(max(${scoresTable.score}), 0)::int`,
      })
      .from(scoresTable);

    const [topRow] = await db
      .select({ playerName: scoresTable.playerName })
      .from(scoresTable)
      .orderBy(desc(scoresTable.score), desc(scoresTable.createdAt))
      .limit(1);

    res.json({
      totalRuns: stats?.totalRuns ?? 0,
      uniquePlayers: stats?.uniquePlayers ?? 0,
      topScore: stats?.topScore ?? 0,
      topPlayer: topRow?.playerName ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch leaderboard summary");
    res.status(500).json({ error: "Failed to fetch leaderboard summary" });
  }
});

router.post("/scores", async (req, res) => {
  const parsed = CreateScoreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid playerName or score" });
    return;
  }

  const playerName = parsed.data.playerName.trim();
  const score = Math.round(parsed.data.score);

  if (!playerName || score <= 0) {
    res.status(400).json({ error: "Invalid playerName or score" });
    return;
  }

  try {
    const [inserted] = await db
      .insert(scoresTable)
      .values({ playerName, score })
      .returning();

    res.status(201).json(serializeScore(inserted));
  } catch (err) {
    req.log.error({ err }, "Failed to save score");
    res.status(500).json({ error: "Failed to save score" });
  }
});

export default router;
