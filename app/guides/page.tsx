import type { Metadata } from "next";
import { GuideCard } from "@/app/components/property-card";
import { getGuides } from "@/app/lib/listings";

export const metadata: Metadata = {
  title: "Safari guides",
  description: "Meet experienced local safari guides in South Luangwa and across Zambia.",
};

export default async function GuidesPage() {
  const { items, demo } = await getGuides();
  return (
    <>
      <section className="page-hero"><div className="container"><span className="eyebrow light">LOCAL KNOWLEDGE</span><h1>Safari guides</h1><p>Choose an experienced guide who speaks your language and knows the bush by heart.</p></div></section>
      <section className="section container">
        <div className="section-heading"><div><span className="eyebrow">CERTIFIED & COMMUNITY-ROOTED</span><h2>Find your guide</h2><p>Daily rates, languages and specialist experience at a glance.</p></div></div>
        {demo && <div className="legacy-note">These are preview profiles. Live availability and direct booking require a connected Supabase project.</div>}
        <div className="cards-grid">{items.map((guide) => <GuideCard key={guide.id} guide={guide} demo={demo} />)}</div>
      </section>
    </>
  );
}
