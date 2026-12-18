import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingForm } from "@/app/components/booking-form";
import { MessageHostForm } from "@/app/components/message-host-form";
import { GoogleMap } from "@/app/components/google-map";
import { demoStays } from "@/app/lib/demo-data";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/app/lib/supabase/server";
import type { Stay } from "@/app/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const stay = demoStays.find((item) => item.id === id);
  return { title: stay ? stay.name : "Stay details" };
}

async function findStay(id: string): Promise<{ stay: Stay; demo: boolean } | null> {
  const sample = demoStays.find((item) => item.id === id);
  if (sample) return { stay: sample, demo: true };
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("properties")
    .select("id,name,location,description,price_zmw,price_usd,cover_image_url,gallery_image_urls,property_type,rating,review_count,amenities,host_name,owner_user_id,max_guests,latitude,longitude")
    .eq("id", id).eq("status", "approved").single();
  if (error || !data) return null;
  return { stay: data as Stay, demo: false };
}

export default async function StayDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await findStay(id);
  if (!result) notFound();
  const { stay, demo } = result;
  const photos = [stay.cover_image_url, ...(stay.gallery_image_urls ?? [])].slice(0, 5);
  const supabase = !demo ? await createSupabaseServerClient() : null;
  let reviews: { rating: number; body: string; created_at: string }[] = [];
  if (supabase) {
    const { data, error } = await supabase.from("reviews").select("rating,body,created_at")
      .eq("listing_type", "accommodation").eq("listing_id", stay.id)
      .order("created_at", { ascending: false }).limit(10);
    if (error) throw new Error(`Could not load guest reviews: ${error.message}`);
    reviews = data ?? [];
  }
  return (
    <section className="section container">
      <Link className="text-link" href="/stays">← All stays</Link>
      <span className="eyebrow">{stay.location}</span>
      <h1 style={{ font: "500 44px 'Playfair Display',serif", color: "var(--green)", margin: "8px 0" }}>{stay.name}</h1>
      <p>★ {stay.rating.toFixed(1)} · {stay.review_count} reviews · {stay.property_type}</p>
      <div className="image-grid">
        {photos.map((image, index) => <div key={index} style={{ backgroundImage: `url("${image}")` }} role="img" aria-label={`${stay.name} photo ${index + 1}`} />)}
      </div>
      <div className="property-layout">
        <div>
          <h2>About this stay</h2><p>{stay.description}</p>
          <h2>What this place offers</h2><div className="pill-list">{stay.amenities.map((amenity) => <span className="pill" key={amenity}>{amenity}</span>)}</div>
          <h2>Location</h2>
          <GoogleMap location={stay.location} latitude={stay.latitude} longitude={stay.longitude} />
          <h2>Meet your host</h2><p>{stay.host_name} welcomes guests to {stay.name}.</p>
          {!demo && <MessageHostForm listingId={stay.id} listingType="accommodation" />}
          <h2>Guest reviews</h2><p>★ {stay.rating.toFixed(1)} from {stay.review_count} guest reviews</p>
          {reviews?.map((review, index) => <article key={`${review.created_at}-${index}`} className="panel"><strong>★ {review.rating} · Verified guest</strong><p>{review.body}</p><small>{new Date(review.created_at).toLocaleDateString()}</small></article>)}
          {demo && <div className="legacy-note">Preview listing: sample content is not live inventory and cannot be booked.</div>}
        </div>
        <aside className="booking-box">
          <span className="eyebrow">PLAN YOUR STAY</span>
          <h2>ZMW {stay.price_zmw.toLocaleString()} <small>/ night</small></h2>
          <p>Approx. ${stay.price_usd} USD per night</p>
          {demo ? <button className="btn btn-primary full" type="button" disabled>Bookings open when listing is live</button> : <BookingForm listingId={stay.id} listingType="accommodation" />}
          <p className="form-note">Dates are checked against the live availability calendar before checkout.</p>
        </aside>
      </div>
    </section>
  );
}
