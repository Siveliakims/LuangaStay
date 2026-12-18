import Link from "next/link";
import type { Experience, Guide, Stay } from "@/app/lib/types";

export function PropertyCard({ stay, demo = false }: { stay: Stay; demo?: boolean }) {
  return (
    <article className="stay-card">
      <Link href={`/stays/${stay.id}`} aria-label={`View ${stay.name}`}>
        <div className="stay-image" style={{ backgroundImage: `url("${stay.cover_image_url}")` }}>
          <span className="stay-tag">{stay.property_type}</span>
        </div>
      </Link>
      <div className="stay-body">
        <span className="stay-location">{stay.location}</span>
        <h3><Link href={`/stays/${stay.id}`}>{stay.name}</Link></h3>
        <p>{stay.description}</p>
        <div className="stay-bottom">
          <span className="listing-price">ZMW {stay.price_zmw.toLocaleString()} <small>/ night · ${stay.price_usd} USD</small></span>
          <span aria-label={`${stay.rating} out of 5 stars`}>★ {stay.rating.toFixed(1)} ({stay.review_count})</span>
        </div>
        {demo && <p className="form-note">Preview listing — live booking is not enabled.</p>}
      </div>
    </article>
  );
}

export function GuideCard({ guide, demo = false }: { guide: Guide; demo?: boolean }) {
  return (
    <article className="stay-card">
      <div className="stay-image" style={{ backgroundImage: `url("${guide.image_url}")` }} />
      <div className="stay-body">
        <span className="stay-location">{guide.location} · Safari guide</span>
        <h3>{guide.name}</h3>
        <p>{guide.description}</p>
        <div className="pill-list">{guide.languages.map((language) => <span className="pill" key={language}>{language}</span>)}</div>
        <p className="form-note">{guide.certifications.join(" · ")}</p>
        <div className="stay-bottom">
          <span className="listing-price">ZMW {guide.price_zmw.toLocaleString()} <small>/ day · ${guide.price_usd} USD</small></span>
          <span>★ {guide.rating.toFixed(1)} ({guide.review_count})</span>
        </div>
        {guide.package_days && guide.package_price_zmw && <p className="form-note">{guide.package_days}-day package from ZMW {guide.package_price_zmw.toLocaleString()} / USD {guide.package_price_usd}</p>}
        {demo ? <span className="form-note">Preview profile — live booking is not enabled.</span> : <Link className="text-link" href={`/guides/${guide.id}`}>View profile ↗</Link>}
      </div>
    </article>
  );
}

export function ExperienceCard({ experience, demo = false }: { experience: Experience; demo?: boolean }) {
  return (
    <article className="stay-card">
      <div className="stay-image" style={{ backgroundImage: `url("${experience.image_url}")` }}>
        <span className="stay-tag">{experience.category}</span>
      </div>
      <div className="stay-body">
        <span className="stay-location">{experience.location} · {experience.duration_hours} hours</span>
        <h3><Link href={`/experiences/${experience.id}`}>{experience.name}</Link></h3>
        <p>{experience.description}</p>
        <div className="stay-bottom">
          <span className="listing-price">ZMW {experience.price_zmw.toLocaleString()} <small>/ person · ${experience.price_usd} USD</small></span>
          <span>★ {experience.rating.toFixed(1)}</span>
        </div>
        {demo && <p className="form-note">Preview experience — live booking is not enabled.</p>}
      </div>
    </article>
  );
}
