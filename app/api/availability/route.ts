import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Availability services are not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to manage availability." }, { status: 401 });
  let input: Record<string, unknown>;
  try { input = await request.json() as Record<string, unknown>; } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const listingId = typeof input.listing_id === "string" ? input.listing_id : "";
  const listingType = input.listing_type;
  const date = input.date;
  if (!/^[0-9a-f-]{36}$/i.test(listingId) ||
      !["accommodation", "guide", "experience"].includes(String(listingType)) ||
      typeof date !== "string" || !datePattern.test(date) || date < new Date().toISOString().slice(0, 10) ||
      typeof input.is_available !== "boolean") {
    return NextResponse.json({ error: "Choose a listing, a future date and an availability status." }, { status: 400 });
  }
  const { error } = await supabase.from("listing_availability").upsert({
    listing_type: listingType,
    listing_id: listingId,
    available_on: date,
    is_available: input.is_available,
  }, { onConflict: "listing_type,listing_id,available_on" });
  if (error) {
    console.error("Could not update listing calendar", error);
    return NextResponse.json({ error: "Could not update availability for this listing." }, { status: 403 });
  }
  return NextResponse.json({ updated: true });
}
