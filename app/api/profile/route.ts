import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ensureProfile } from "@/lib/supabase/profiles";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const user = await currentUser();
    const profile = await ensureProfile(
      userId,
      user?.firstName ?? user?.username ?? null
    );
    return NextResponse.json(profile);
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
