import Link from "next/link";
import { ExperienceCard, GuideCard, PropertyCard } from "@/app/components/property-card";
import { MarketplaceSearch } from "@/app/components/marketplace-search";
import { getExperiences, getGuides, getStays } from "@/app/lib/listings";

export default async function HomePage() {
  const [{ items: stays, demo: staysDemo }, { items: guides, demo: guidesDemo }, { items: experiences, demo: experiencesDemo }] =
    await Promise.all([getStays(), getGuides(), getExperiences()]);
  return (
    <>
      <section className="hero">
        <div className="container hero-content">
          <span className="eyebrow light">STAY CLOSER TO THE WILD</span>
          <h1>Find your place<br /><em>in the wild.</em></h1>
          <p>Book welcoming stays, local safari guides and the experiences that bring Zambia to life.</p>
          <Link className="btn btn-gold" href="/stays">Explore Luangwa <span>↗</span></Link>
        </div>
      </section>
      <section className="search-wrap container">
        <MarketplaceSearch action="/stays" submitLabel="Find a stay" dates guests prices />
      </section>
      <section className="section container">
        <div className="section-heading">
          <div><span className="eyebrow">SLEEP WELL, TRAVEL DEEPER</span><h2>Places with a sense of place</h2><p>From river-edge lodges to welcoming family-run guesthouses.</p></div>
          <Link className="text-link" href="/stays">Explore stays ↗</Link>
        </div>
        <div className="cards-grid">{stays.slice(0, 3).map((stay) => <PropertyCard key={stay.id} stay={stay} demo={staysDemo} />)}</div>
      </section>
      <section className="section section-soft">
        <div className="container split">
          <div><span className="eyebrow">LOCAL KNOWLEDGE, BETTER SAFARIS</span><h2>Meet the people who know this place.</h2><p>Find licensed local guides with the experience, language and specialist knowledge that make a safari your own.</p><Link className="btn btn-primary" href="/guides">Meet safari guides</Link></div>
          <div className="feature-photo" role="img" aria-label="Safari landscape in Zambia" />
        </div>
      </section>
      <section className="section container">
        <div className="section-heading"><div><span className="eyebrow">GUIDED BY LOCAL KNOWLEDGE</span><h2>Find the right safari guide</h2><p>Licensed professionals, specialist skills and languages that make every day your own.</p></div><Link className="text-link" href="/guides">Meet all guides ↗</Link></div>
        <div className="cards-grid">{guides.slice(0, 3).map((guide) => <GuideCard key={guide.id} guide={guide} demo={guidesDemo} />)}</div>
      </section>
      <section className="section container">
        <div className="section-heading"><div><span className="eyebrow">BEYOND THE GAME DRIVE</span><h2>Experiences, made local</h2><p>Make room for culture, walking trails and the unexpected.</p></div><Link className="text-link" href="/experiences">See all experiences ↗</Link></div>
        <div className="cards-grid">{experiences.slice(0, 3).map((experience) => <ExperienceCard key={experience.id} experience={experience} demo={experiencesDemo} />)}</div>
      </section>
      <section className="section section-soft">
        <div className="container section-heading">
          <div><span className="eyebrow">YOUR TRIP, YOUR WAY</span><h2>Planning feels easier with a local perspective.</h2><p>Ask our travel assistant for help choosing a stay, finding a guide or shaping a day-by-day itinerary.</p></div>
          <Link className="btn btn-outline" href="/assistant">Plan with the assistant ↗</Link>
        </div>
      </section>
      <section className="section container">
        <div className="section-heading"><div><span className="eyebrow">FOR LOCAL HOSTS & GUIDES</span><h2>Let more travellers find you.</h2><p>Share your place, your expertise or an experience worth travelling for.</p></div><Link className="btn btn-primary" href="/list-your-service">List your service</Link></div>
        {guidesDemo && <p className="form-note">The listings shown in preview are illustrative. Configure Supabase to publish and book live services.</p>}
      </section>
    </>
  );
}
