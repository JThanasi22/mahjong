import { createServiceClient } from "./server";

export type Profile = {
  id: string;
  clerk_user_id: string;
  display_name: string | null;
  total_points: number;
  created_at: string;
};

export async function ensureProfile(
  clerkUserId: string,
  displayName: string | null
): Promise<Profile> {
  const supabase = createServiceClient();
  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();

  if (existing) return existing as Profile;

  const { data, error } = await supabase
    .from("profiles")
    .insert({
      clerk_user_id: clerkUserId,
      display_name: displayName,
      total_points: 0,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function addRunAndPoints(
  profileId: string,
  tier: string,
  seed: string,
  pointsEarned: number,
  durationMs: number
) {
  const supabase = createServiceClient();
  const { error: runError } = await supabase.from("game_runs").insert({
    profile_id: profileId,
    tier,
    seed,
    points_earned: pointsEarned,
    duration_ms: durationMs,
  });
  if (runError) throw runError;

  const { data: profile } = await supabase
    .from("profiles")
    .select("total_points")
    .eq("id", profileId)
    .single();

  const { error: updateError } = await supabase
    .from("profiles")
    .update({
      total_points: (profile?.total_points ?? 0) + pointsEarned,
    })
    .eq("id", profileId);

  if (updateError) throw updateError;
}

export async function mergeGuestPoints(
  clerkUserId: string,
  guestPoints: number,
  guestLevels: number
) {
  const profile = await ensureProfile(clerkUserId, null);
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      total_points: profile.total_points + guestPoints,
    })
    .eq("id", profile.id);
  if (error) throw error;
  return { profileId: profile.id, mergedPoints: guestPoints, mergedLevels: guestLevels };
}

export async function getLeaderboard(limit = 50) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, total_points, clerk_user_id")
    .order("total_points", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}
