import type { Metadata } from "next";
import { ExperienceCard } from "@/app/components/property-card";
import { getExperiences } from "@/app/lib/listings";

export const metadata: Metadata = {
  title: "Local experiences",
  description: "Book cultural walks, wildlife experiences, hiking trips and day tours in Zambia.",
};

export default async function ExperiencesPage() {
  const { items, demo } = await getExperiences();
  return (
    <>
      <section className="page-hero"><div className="container"><span className="eyebrow light">TAKE THE LONG WAY</span><h1>Local experiences</h1><p>Culture, wildlife and wide-open trails, shared by the people who call this place home.</p></div></section>
      <section className="section container">
        <div className="section-heading"><div><span className="eyebrow">MAKE A DAY OF IT</span><h2>Small moments, lasting memories</h2><p>Choose an experience for your trip, or ask the assistant to help create a custom package.</p></div></div>
        {demo && <div className="legacy-note">These experiences are previews only. Live bookings require approved listings and configured payments.</div>}
        <div className="cards-grid">{items.map((experience) => <ExperienceCard key={experience.id} experience={experience} demo={demo} />)}</div>
      </section>
    </>
  );
}
