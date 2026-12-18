import Link from "next/link";
import Stripe from "stripe";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="section container narrow"><div className="form-card"><h1>Payment status</h1><p>Payment services are not configured.</p></div></section>;
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  if (!sessionId || !process.env.STRIPE_SECRET_KEY || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    return <section className="section container narrow"><div className="form-card"><h1>Payment status</h1><p>We couldn&apos;t verify this checkout session.</p><Link className="btn btn-primary" href="/dashboard">Go to dashboard</Link></div></section>;
  }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  let paid = false;
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    paid = session.payment_status === "paid" && session.metadata?.user_id === user.id;
  } catch (verificationError) {
    console.error("Could not verify checkout success page", verificationError);
  }
  return (
    <section className="section container narrow">
      <div className="form-card">
        <span className="eyebrow">{paid ? "PAYMENT RECEIVED" : "CHECKING PAYMENT"}</span>
        <h1>{paid ? "Your trip is taking shape." : "Your payment is still being confirmed."}</h1>
        <p>{paid
          ? "Your payment was received. The booking will appear in your dashboard once our payment confirmation webhook completes."
          : "If you completed checkout, allow a moment for the payment provider to confirm it. You can check your booking status from your dashboard."}</p>
        <Link className="btn btn-primary" href="/dashboard">View dashboard</Link>
      </div>
    </section>
  );
}
