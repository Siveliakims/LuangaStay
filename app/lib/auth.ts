import { redirect } from "next/navigation";
import type { Role } from "@/app/lib/types";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export async function getCurrentProfile() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, avatar_url")
    .eq("id", user.id)
    .single();
  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  return { user, profile };
}

export async function requireUser() {
  const current = await getCurrentProfile();
  if (!current) redirect("/login");
  return current;
}

export async function requireRole(role: Role) {
  const current = await requireUser();
  if (current.profile.role !== role) redirect("/dashboard");
  return current;
}

export async function getRoleFromRequest() {
  const current = await getCurrentProfile();
  return current?.profile.role ?? null;
}
