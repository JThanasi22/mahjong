import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { mergeGuestPoints } from "@/lib/supabase/profiles";

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const guestPoints = Number(body.guestPoints ?? 0);
  const guestLevels = Number(body.guestLevels ?? 0);

  if (guestPoints < 0 || guestLevels < 0) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (guestPoints === 0 && guestLevels === 0) {
    return NextResponse.json({ ok: true, merged: false });
  }

  try {
    const result = await mergeGuestPoints(userId, guestPoints, guestLevels);
    return NextResponse.json({ ok: true, ...result });
  } catch {
    return NextResponse.json({ error: "Merge failed" }, { status: 500 });
  }
}
