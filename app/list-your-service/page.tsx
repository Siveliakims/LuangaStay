import type { Metadata } from "next";
import Link from "next/link";
import { ListingForm } from "@/app/components/listing-form";
import { getCurrentProfile } from "@/app/lib/auth";

export const metadata: Metadata = { title: "List your service" };

export default async function ListYourServicePage() {
  const current = await getCurrentProfile();
  const allowedKinds = current?.profile.role === "property_owner"
    ? ["accommodation", "experience"] as const
    : current?.profile.role === "safari_guide"
      ? ["guide", "experience"] as const
      : [];
  return (
    <section className="section container narrow">
      <span className="eyebrow">FOR LOCAL HOSTS & GUIDES</span>
      <h1 style={{ font: "500 44px 'Playfair Display',serif", color: "var(--green)" }}>Share what makes your place special.</h1>
      <p className="muted">Create a listing for guests to discover. New listings stay private until an administrator has reviewed them.</p>
      {!current ? <div className="form-card"><p>Create a host or guide account to start a listing.</p><Link className="btn btn-primary" href="/register">Create account</Link></div>
        : allowedKinds.length === 0 ? <div className="form-card"><p>Your account is set up as a tourist. Register a separate property-owner or safari-guide account to publish services.</p></div>
          : <ListingForm allowedKinds={[...allowedKinds]} />}
    </section>
  );
}
