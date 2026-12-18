import Link from "next/link";
import { requireRole } from "@/app/lib/auth";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";
import { AdminReviewButton } from "@/app/components/admin-review-button";

export default async function AdminPage() {
  await requireRole("administrator");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <section className="section container"><div className="empty-state">Administrator services are not configured.</div></section>;
  const [users, properties, guides, experiences, bookings, pendingProperties, pendingGuides, pendingExperiences] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("properties").select("id", { count: "exact", head: true }),
    supabase.from("guide_profiles").select("id", { count: "exact", head: true }),
    supabase.from("experiences").select("id", { count: "exact", head: true }),
    supabase.from("bookings").select("id,status,total_zmw,created_at").order("created_at", { ascending: false }).limit(10),
    supabase.from("properties").select("id,name,location,description,price_zmw,price_usd,cover_image_url,status").eq("status", "pending").limit(15),
    supabase.from("guide_profiles").select("id,name,location,description,price_zmw,price_usd,image_url,status").eq("status", "pending").limit(15),
    supabase.from("experiences").select("id,name,location,description,price_zmw,price_usd,image_url,status").eq("status", "pending").limit(15),
  ]);
  const failed = [users, properties, guides, experiences, bookings, pendingProperties, pendingGuides, pendingExperiences].find((result) => result.error);
  if (failed?.error) throw new Error(`Could not load administrator metrics: ${failed.error.message}`);
  const pending = [
    ...(pendingProperties.data ?? []).map((listing) => ({ ...listing, kind: "accommodation" as const })),
    ...(pendingGuides.data ?? []).map((listing) => ({ ...listing, kind: "guide" as const })),
    ...(pendingExperiences.data ?? []).map((listing) => ({ ...listing, kind: "experience" as const })),
  ];
  const totals = (bookings.data ?? []).filter((booking) => booking.status === "confirmed").reduce((sum, booking) => sum + Number(booking.total_zmw), 0);
  return (
    <section className="section container">
      <div className="dashboard-layout">
        <aside className="side-nav"><h3>Administration</h3><Link href="/admin">Overview</Link><Link href="#pending">Pending stays</Link><Link href="#bookings">Recent bookings</Link></aside>
        <div className="dashboard-content">
          <span className="eyebrow">PLATFORM MANAGEMENT</span><h1>Administrator dashboard</h1>
          <div className="stat-grid">
            <div className="stat-card"><strong>{users.count ?? 0}</strong><span>Users</span></div>
            <div className="stat-card"><strong>{(properties.count ?? 0) + (guides.count ?? 0) + (experiences.count ?? 0)}</strong><span>Listings across all marketplaces</span></div>
            <div className="stat-card"><strong>ZMW {Math.round(totals).toLocaleString()}</strong><span>Confirmed recent booking revenue</span></div>
          </div>
          <h2 id="pending">Stays awaiting review</h2>
          {pending.length ? <div className="panel">{pending.map((listing) => <article key={`${listing.kind}-${listing.id}`} style={{ borderBottom: "1px solid var(--line)", padding: "18px 0" }}><strong>{listing.name}</strong><p>{listing.location} · {listing.kind}</p><p>{listing.description}</p><p>ZMW {Number(listing.price_zmw).toLocaleString()} / USD {Number(listing.price_usd).toLocaleString()}</p><AdminReviewButton kind={listing.kind} id={listing.id} /></article>)}</div> : <p className="empty-state">No listings are waiting for review.</p>}
          <h2 id="bookings">Recent bookings</h2>
          {(bookings.data ?? []).length ? <div className="panel" style={{ overflowX: "auto" }}><table className="data-table"><thead><tr><th>Created</th><th>Status</th><th>Value</th></tr></thead><tbody>
            {bookings.data?.map((booking) => <tr key={booking.id}><td>{new Date(booking.created_at).toLocaleDateString()}</td><td>{booking.status}</td><td>ZMW {Number(booking.total_zmw).toLocaleString()}</td></tr>)}
          </tbody></table></div> : <p className="empty-state">No bookings yet.</p>}
        </div>
      </div>
    </section>
  );
}
