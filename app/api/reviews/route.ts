import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Reviews are not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to leave a review." }, { status: 401 });
  let input: Record<string, unknown>;
  try { input = await request.json() as Record<string, unknown>; } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const bookingId = typeof input.booking_id === "string" ? input.booking_id : "";
  const rating = Number(input.rating);
  const body = typeof input.body === "string" ? input.body.trim().slice(0, 2000) : "";
  if (!/^[0-9a-f-]{36}$/i.test(bookingId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || body.length < 10) {
    return NextResponse.json({ error: "Choose a rating and write a review of at least 10 characters." }, { status: 400 });
  }
  const { data: booking, error: bookingError } = await supabase.from("bookings")
    .select("listing_type,listing_id,ends_on,status").eq("id", bookingId).eq("guest_id", user.id).single();
  if (bookingError || !booking || booking.ends_on >= new Date().toISOString().slice(0, 10) ||
      !["confirmed", "completed"].includes(booking.status)) {
    return NextResponse.json({ error: "Only guests with a completed stay or experience may review it." }, { status: 403 });
  }
  const { error } = await supabase.from("reviews").insert({
    booking_id: bookingId,
    author_id: user.id,
    listing_type: booking.listing_type,
    listing_id: booking.listing_id,
    rating,
    body,
  });
  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "You already reviewed this booking." }, { status: 409 });
    console.error("Could not save guest review", error);
    return NextResponse.json({ error: "Could not save your review." }, { status: 400 });
  }
  return NextResponse.json({ submitted: true }, { status: 201 });
}
