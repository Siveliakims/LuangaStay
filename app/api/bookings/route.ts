import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

type BookingInput = {
  listing_id?: unknown;
  listing_type?: unknown;
  starts_on?: unknown;
  ends_on?: unknown;
  guest_count?: unknown;
  pricing_option?: unknown;
};

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
function isCalendarDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function POST(request: Request) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Secure checkout is not configured yet. Please contact the host." }, { status: 503 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Booking services are not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in before booking." }, { status: 401 });

  let input: BookingInput;
  try {
    input = await request.json() as BookingInput;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const listingId = typeof input.listing_id === "string" ? input.listing_id : "";
  const listingType = input.listing_type;
  const startsOn = input.starts_on;
  const endsOn = input.ends_on;
  const guestCount = input.guest_count;
  const pricingOption = typeof input.pricing_option === "string" ? input.pricing_option : "standard";
  if (!listingId || !["accommodation", "guide", "experience"].includes(String(listingType))) {
    return NextResponse.json({ error: "Choose a valid listing." }, { status: 400 });
  }
  if (typeof startsOn !== "string" || typeof endsOn !== "string" ||
      !datePattern.test(startsOn) || !datePattern.test(endsOn) ||
      !isCalendarDate(startsOn) || !isCalendarDate(endsOn) ||
      endsOn <= startsOn || startsOn < new Date().toISOString().slice(0, 10)) {
    return NextResponse.json({ error: "Choose valid future dates. Check-out must be after check-in." }, { status: 400 });
  }
  if (!Number.isInteger(guestCount) || Number(guestCount) < 1 || Number(guestCount) > 20) {
    return NextResponse.json({ error: "Guest count must be between 1 and 20." }, { status: 400 });
  }
  if ((listingType === "guide" && !["daily", "package"].includes(pricingOption)) ||
      (listingType !== "guide" && pricingOption !== "standard")) {
    return NextResponse.json({ error: "Choose a valid pricing option." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("create_booking", {
    p_listing_type: listingType,
    p_listing_id: listingId,
    p_starts_on: startsOn,
    p_ends_on: endsOn,
    p_guest_count: guestCount,
    p_pricing_option: pricingOption,
  });
  if (error) {
    const unavailable = error.message.toLowerCase().includes("unavailable");
    return NextResponse.json({ error: unavailable ? "Those dates are no longer available. Please choose another range." : "We couldn't reserve these dates. Please try again." }, { status: unavailable ? 409 : 400 });
  }
  const booking = data as { id?: string; total_usd?: number };
  const totalUsd = Number(booking?.total_usd);
  if (!booking?.id || !Number.isFinite(totalUsd) || totalUsd <= 0) {
    return NextResponse.json({ error: "The booking quote could not be verified." }, { status: 500 });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      allowed_payment_method_types: ["card"],
      client_reference_id: booking.id,
      metadata: { booking_id: booking.id, user_id: user.id },
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: Math.round(totalUsd * 100),
          product_data: { name: `LuangwaStay ${listingType} booking` },
        },
      }],
      success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/dashboard?booking=payment_cancelled`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL.");
    return NextResponse.json({ checkout_url: session.url });
  } catch (error) {
    console.error("Could not start Stripe Checkout", error);
    return NextResponse.json({ error: "We couldn't start secure checkout. Your temporary hold will expire shortly." }, { status: 502 });
  }
}
