import { NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/supabase/profiles";

export const revalidate = 60;

export async function GET() {
  try {
    const rows = await getLeaderboard(50);
    return NextResponse.json({ rows });
  } catch {
    return NextResponse.json({ rows: [] });
  }
}
