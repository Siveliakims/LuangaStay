import Link from "next/link";
import { updateProfileAction } from "@/app/actions";
import { AvailabilityManager } from "@/app/components/availability-manager";
import { ReviewForm } from "@/app/components/review-form";
import { MessageReplyForm } from "@/app/components/message-reply-form";
import { requireUser } from "@/app/lib/auth";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

type Booking = {
  id: string;
  listing_type: string;
  starts_on: string;
  ends_on: string;
  total_zmw: number;
  status: string;
  reviews?: { id: string }[];
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; profile?: string }>;
}) {
  const params = await searchParams;
  const { user, profile } = await requireUser();
  if (profile.role === "administrator") {
    return <section className="section container"><div className="form-card"><h1>Administrator account</h1><p>Open the administration dashboard to manage the platform.</p><Link className="btn btn-primary" href="/admin">Go to admin dashboard</Link></div></section>;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="section container"><div className="empty-state">Dashboard services are not configured.</div></section>;

  const isPartner = profile.role === "property_owner" || profile.role === "safari_guide";
  const bookingQuery = supabase.from("bookings")
    .select("id,listing_type,starts_on,ends_on,total_zmw,status,reviews(id)")
    .eq(isPartner ? "owner_user_id" : "guest_id", user.id)
    .order("created_at", { ascending: false }).limit(50);
  const messageQuery = supabase.from("messages")
    .select("id,subject,body,created_at,sender_id")
    .eq("recipient_id", user.id).order("created_at", { ascending: false }).limit(10);
  const listingQueries = profile.role === "property_owner" || profile.role === "safari_guide"
    ? Promise.all([
        supabase.from("properties").select("id,name,status").eq("owner_user_id", user.id).limit(30),
        supabase.from("guide_profiles").select("id,name,status").eq("user_id", user.id).limit(30),
        supabase.from("experiences").select("id,name,status").eq("owner_user_id", user.id).limit(30),
      ])
    : Promise.resolve(null);
  const [bookingsResult, messagesResult, ownedListingResults] = await Promise.all([
    bookingQuery, messageQuery, listingQueries,
  ]);
  if (bookingsResult.error) throw new Error(`Could not load bookings: ${bookingsResult.error.message}`);
  if (messagesResult.error) throw new Error(`Could not load messages: ${messagesResult.error.message}`);
  const listingError = ownedListingResults?.find((result) => result.error)?.error;
  if (listingError) throw new Error(`Could not load listings: ${listingError.message}`);
  const bookings = (bookingsResult.data ?? []) as Booking[];
  const listings = ownedListingResults ? ownedListingResults.flatMap((result, index) =>
    (result.data ?? []).map((listing) => ({
      ...listing,
      listing_type: index === 0 ? "accommodation" as const : index === 1 ? "guide" as const : "experience" as const,
    })),
  ) : [];
  const revenue = bookings.filter((booking) => booking.status === "confirmed")
    .reduce((total, booking) => total + Number(booking.total_zmw), 0);

  return (
    <section className="section container">
      <div className="dashboard-layout">
        <aside className="side-nav">
          <h3>Your account</h3>
          <Link href="/dashboard">Overview</Link><Link href="/dashboard#bookings">Bookings</Link>
          {isPartner && <Link href="/list-your-service">Manage listings</Link>}
          <Link href="/dashboard#messages">Messages ({messagesResult.data?.length ?? 0})</Link>
          <Link href="/stays">Find a stay</Link>
        </aside>
        <div className="dashboard-content">
          <span className="eyebrow">{profile.role.replace("_", " ").toUpperCase()} DASHBOARD</span>
          <h1>Welcome, {profile.full_name || user.email}</h1>
          <div className="stat-grid">
            <div className="stat-card"><strong>{bookings.length}</strong><span>{isPartner ? "Recent bookings" : "Your bookings"}</span></div>
              <div className="stat-card"><strong>{isPartner ? listings.length : "—"}</strong><span>{isPartner ? "Your listings" : "Listings"}</span></div>
              <div className="stat-card"><strong>ZMW {Math.round(revenue).toLocaleString()}</strong><span>{isPartner ? "Confirmed booking revenue" : "Confirmed booking spend"}</span></div>
          </div>
            {params.error && <p className="form-error" role="alert">{params.error}</p>}
            {params.profile === "updated" && <p className="form-success" role="status">Profile updated.</p>}
          {isPartner && <p><Link className="btn btn-primary" href="/list-your-service">Add or manage a listing</Link></p>}
          <h2 id="bookings">Bookings</h2>
          {bookings.length === 0 ? <p className="empty-state">No bookings yet. Your reservations and guest requests will appear here.</p> : (
            <div className="panel" style={{ overflowX: "auto" }}>
              <table className="data-table"><thead><tr><th>Type</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>{bookings.map((booking) => <tr key={booking.id}><td>{booking.listing_type}</td><td>{booking.starts_on} – {booking.ends_on}</td><td>ZMW {Number(booking.total_zmw).toLocaleString()}</td><td>{booking.status}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          {!isPartner && bookings.filter((booking) => booking.ends_on < new Date().toISOString().slice(0, 10) && !booking.reviews?.length).map((booking) =>
            <div key={`review-${booking.id}`}><h3>How was your {booking.listing_type}?</h3><ReviewForm bookingId={booking.id} /></div>,
          )}
          {isPartner && <><h2>Your listings</h2>{listings.length ? <div className="panel"><ul>{listings.map((listing) => <li key={listing.id}><Link href={`/dashboard/listings/${listing.listing_type}/${listing.id}`}>{listing.name}</Link> — {listing.status}</li>)}</ul></div> : <p className="empty-state">You have no listings yet.</p>}
            <h2>Availability calendar</h2><AvailabilityManager listings={listings} /></>}
          <h2 id="messages">Messages</h2>
          {messagesResult.data?.length ? <div className="panel">{messagesResult.data.map((message) => <article key={message.id}><strong>{message.subject || "Message"}</strong><p>{message.body}</p><small>{new Date(message.created_at).toLocaleString()}</small><MessageReplyForm recipientId={message.sender_id} /></article>)}</div> : <p className="empty-state">No messages yet.</p>}
          <h2>Profile</h2>
          <form className="form-card" action={updateProfileAction}><label>Display name<input name="full_name" defaultValue={profile.full_name} minLength={2} maxLength={120} required /></label><button className="btn btn-outline" type="submit">Update profile</button></form>
        </div>
      </div>
    </section>
  );
}
