import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { addRunAndPoints, ensureProfile } from "@/lib/supabase/profiles";
import { TIERS } from "@/lib/game/tiers";
import type { Tier } from "@/lib/game/types";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const tier = body.tier as Tier;
  const seed = String(body.seed ?? "");
  const pointsEarned = Number(body.pointsEarned ?? 0);
  const durationMs = Number(body.durationMs ?? 0);

  if (!TIERS.includes(tier) || !seed || pointsEarned < 0) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  try {
    const user = await currentUser();
    const profile = await ensureProfile(
      userId,
      user?.firstName ?? user?.username ?? null
    );
    await addRunAndPoints(profile.id, tier, seed, pointsEarned, durationMs);
    return NextResponse.json({ ok: true, total_points: profile.total_points + pointsEarned });
  } catch {
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
