import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

const tables = {
  accommodation: "properties",
  guide: "guide_profiles",
  experience: "experiences",
} as const;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Admin services are not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in with an administrator account." }, { status: 401 });
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profileError || profile?.role !== "administrator") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const { kind, id } = await params;
  if (!(kind in tables) || !/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid listing reference." }, { status: 400 });
  let status: unknown;
  try { status = (await request.json() as { status?: unknown }).status; } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (status !== "approved" && status !== "rejected") return NextResponse.json({ error: "Choose an approval decision." }, { status: 400 });
  const table = tables[kind as keyof typeof tables];
  const { error } = await supabase.from(table).update({ status }).eq("id", id).eq("status", "pending");
  if (error) {
    console.error("Could not moderate listing", error);
    return NextResponse.json({ error: "Could not update listing status." }, { status: 400 });
  }
  return NextResponse.json({ status });
}
