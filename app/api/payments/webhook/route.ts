import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createSupabaseAdminClient } from "@/app/lib/supabase/server";

export async function POST(request: Request) {
  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeSecret || !webhookSecret) {
    return NextResponse.json({ error: "Payment webhook is not configured." }, { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });

  let event: Stripe.Event;
  try {
    const stripe = new Stripe(stripeSecret);
    event = stripe.webhooks.constructEvent(await request.text(), signature, webhookSecret);
  } catch (error) {
    console.warn("Rejected Stripe webhook signature", error);
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }
  if (!["checkout.session.completed", "checkout.session.async_payment_failed", "checkout.session.expired"].includes(event.type)) {
    return NextResponse.json({ received: true });
  }
  const session = event.data.object as Stripe.Checkout.Session;
  const bookingId = session.metadata?.booking_id;
  if (!bookingId) return NextResponse.json({ error: "Checkout session is missing its booking reference." }, { status: 400 });

  try {
    const supabase = createSupabaseAdminClient();
    const paymentSucceeded = event.type === "checkout.session.completed" && session.payment_status === "paid";
    if (!paymentSucceeded) {
      const nextStatus = event.type === "checkout.session.expired" ? "expired" : "payment_failed";
      const { error } = await supabase.from("bookings").update({ status: nextStatus })
        .eq("id", bookingId).eq("status", "pending");
      if (error) throw error;
      return NextResponse.json({ received: true });
    }

    const { data: completed, error: completionError } = await supabase.rpc("complete_booking", {
      p_booking_id: bookingId,
      p_stripe_session_id: session.id,
    });
    if (completionError) throw completionError;
    if (!completed) {
      const paymentIntent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id;
      if (!paymentIntent) throw new Error("The completed checkout has no payment intent to refund.");
      const stripe = new Stripe(stripeSecret);
      await stripe.refunds.create(
        { payment_intent: paymentIntent, reason: "requested_by_customer" },
        { idempotencyKey: `late-booking-refund-${session.id}` },
      );
      const { error: refundRecordError } = await supabase.from("payments").upsert({
        booking_id: bookingId,
        provider: "stripe",
        provider_reference: session.id,
        amount_usd: (session.amount_total ?? 0) / 100,
        status: "refunded",
      }, { onConflict: "provider,provider_reference" });
      if (refundRecordError) throw refundRecordError;
      return NextResponse.json({ received: true, refunded: true });
    }

    const { error: paymentError } = await supabase.from("payments").upsert({
      booking_id: bookingId,
      provider: "stripe",
      provider_reference: session.id,
      amount_usd: (session.amount_total ?? 0) / 100,
      status: "paid",
      paid_at: new Date().toISOString(),
    }, { onConflict: "provider,provider_reference" });
    if (paymentError) throw paymentError;
    const { data: booking, error: bookingLookupError } = await supabase.from("bookings")
      .select("owner_user_id,total_zmw,total_usd,commission_zmw")
      .eq("id", bookingId).single();
    if (bookingLookupError || !booking) throw bookingLookupError ?? new Error("Booking was not found.");
    const ownerZmw = Number(booking.total_zmw) - Number(booking.commission_zmw);
    const ownerUsd = Number(booking.total_usd) * (ownerZmw / Number(booking.total_zmw));
    const { error: payoutError } = await supabase.from("owner_payouts").upsert({
      owner_user_id: booking.owner_user_id,
      booking_id: bookingId,
      amount_zmw: ownerZmw,
      amount_usd: ownerUsd,
      status: "pending",
      provider_reference: session.id,
    }, { onConflict: "booking_id" });
    if (payoutError) throw payoutError;
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Could not record Stripe webhook event", error);
    return NextResponse.json({ error: "Could not record payment event." }, { status: 500 });
  }
}
