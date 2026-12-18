import { notFound } from "next/navigation";
import { BookingForm } from "@/app/components/booking-form";
import { demoGuides } from "@/app/lib/demo-data";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/app/lib/supabase/server";
import type { Guide } from "@/app/lib/types";

export default async function GuideDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const preview = demoGuides.find((guide) => guide.id === id);
  let guide: Guide | null = preview ?? null;
  if (!preview && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.from("guide_profiles")
        .select("id,name,location,description,price_zmw,price_usd,package_price_zmw,package_price_usd,package_days,image_url,languages,certifications,rating,review_count")
        .eq("id", id).eq("status", "approved").single();
      guide = data as Guide | null;
    }
  }
  if (!guide) notFound();
  return (
    <section className="section container">
      <span className="eyebrow">{guide.location} · SAFARI GUIDE</span>
      <h1 style={{ font: "500 44px 'Playfair Display',serif", color: "var(--green)" }}>{guide.name}</h1>
      <p>★ {guide.rating.toFixed(1)} · {guide.review_count} reviews</p>
      <div className="property-layout">
        <div>
          <div className="property-cover" style={{ backgroundImage: `url("${guide.image_url}")` }} />
          <h2>About {guide.name.split(" ")[0]}</h2><p>{guide.description}</p>
          <h2>Languages spoken</h2><div className="pill-list">{guide.languages.map((language) => <span className="pill" key={language}>{language}</span>)}</div>
          <h2>Experience & certifications</h2><div className="pill-list">{guide.certifications.map((certificate) => <span className="pill" key={certificate}>{certificate}</span>)}</div>
        </div>
        <aside className="booking-box">
          <span className="eyebrow">BOOK DIRECT</span><h2>ZMW {guide.price_zmw.toLocaleString()} <small>/ day</small></h2>
          <p>Approx. ${guide.price_usd} USD per day</p>
          {preview ? <button className="btn btn-primary full" type="button" disabled>Bookings open when profile is live</button> : <BookingForm listingId={guide.id} listingType="guide" packageDays={guide.package_days ?? undefined} packagePriceZmw={guide.package_price_zmw ?? undefined} packagePriceUsd={guide.package_price_usd ?? undefined} />}
          <p className="form-note">Guide availability is verified before checkout.</p>
        </aside>
      </div>
    </section>
  );
}
