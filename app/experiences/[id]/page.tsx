import { notFound } from "next/navigation";
import { BookingForm } from "@/app/components/booking-form";
import { demoExperiences } from "@/app/lib/demo-data";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/app/lib/supabase/server";
import type { Experience } from "@/app/lib/types";

export default async function ExperienceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const preview = demoExperiences.find((experience) => experience.id === id);
  let experience: Experience | null = preview ?? null;
  if (!preview && isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase.from("experiences")
        .select("id,name,location,description,price_zmw,price_usd,image_url,category,duration_hours,rating")
        .eq("id", id).eq("status", "approved").single();
      experience = data as Experience | null;
    }
  }
  if (!experience) notFound();
  return (
    <section className="section container">
      <span className="eyebrow">{experience.category} · {experience.location}</span>
      <h1 style={{ font: "500 44px 'Playfair Display',serif", color: "var(--green)" }}>{experience.name}</h1>
      <div className="property-layout">
        <div><div className="property-cover" style={{ backgroundImage: `url("${experience.image_url}")` }} /><h2>About this experience</h2><p>{experience.description}</p><p>{experience.duration_hours} hours · Rated {experience.rating.toFixed(1)} out of 5</p></div>
        <aside className="booking-box">
          <span className="eyebrow">PLAN YOUR EXPERIENCE</span><h2>ZMW {experience.price_zmw.toLocaleString()} <small>/ person</small></h2>
          <p>Approx. ${experience.price_usd} USD per person</p>
          {preview ? <button className="btn btn-primary full" type="button" disabled>Bookings open when experience is live</button> : <BookingForm listingId={experience.id} listingType="experience" />}
          <p className="form-note">Availability and group size are confirmed before checkout.</p>
        </aside>
      </div>
    </section>
  );
}
