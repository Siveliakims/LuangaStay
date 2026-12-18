"use client";

import { useState } from "react";

type Kind = "accommodation" | "guide" | "experience";
type Listing = Record<string, string | number | string[] | null | undefined>;

export function EditListingForm({ kind, listing }: { kind: Kind; listing: Listing }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const response = await fetch(`/api/listings/${kind}/${String(listing.id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update listing.");
      setMessage("Listing updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update listing.");
    } finally {
      setBusy(false);
    }
  }

  const photo = kind === "accommodation" ? listing.cover_image_url : listing.image_url;
  return (
    <form className="form-card" onSubmit={submit}>
      <div className="form-grid">
        <label>Name<input name="name" defaultValue={String(listing.name ?? "")} maxLength={120} required /></label>
        <label>Location<input name="location" defaultValue={String(listing.location ?? "")} maxLength={160} required /></label>
        <label>Price (ZMW)<input name="price_zmw" type="number" defaultValue={String(listing.price_zmw ?? "")} min="1" step="1" required /></label>
        <label>Price (USD)<input name="price_usd" type="number" defaultValue={String(listing.price_usd ?? "")} min="1" step="1" required /></label>
        <label>Photo URL<input name="image_url" type="url" defaultValue={String(photo ?? "")} required /></label>
        {kind === "accommodation" && <label>Accommodation type<input name="property_type" defaultValue={String(listing.property_type ?? "")} required /></label>}
        {kind === "accommodation" && <label>Maximum guests<input name="max_guests" type="number" min="1" max="20" defaultValue={String(listing.max_guests ?? 4)} required /></label>}
        {kind === "accommodation" && <label>Amenities<input name="amenities" defaultValue={Array.isArray(listing.amenities) ? listing.amenities.join(", ") : ""} /></label>}
        {kind === "accommodation" && <label className="wide">Additional photo URLs<textarea name="gallery_image_urls" defaultValue={Array.isArray(listing.gallery_image_urls) ? listing.gallery_image_urls.join(", ") : ""} rows={2} /></label>}
        {kind === "guide" && <label>Languages<input name="languages" defaultValue={Array.isArray(listing.languages) ? listing.languages.join(", ") : ""} required /></label>}
        {kind === "guide" && <label>Certifications<input name="certifications" defaultValue={Array.isArray(listing.certifications) ? listing.certifications.join(", ") : ""} required /></label>}
        {kind === "guide" && <label>Package duration<input name="package_days" type="number" min="2" max="30" defaultValue={String(listing.package_days ?? "")} /></label>}
        {kind === "guide" && <label>Package price (ZMW)<input name="package_price_zmw" type="number" min="1" defaultValue={String(listing.package_price_zmw ?? "")} /></label>}
        {kind === "guide" && <label>Package price (USD)<input name="package_price_usd" type="number" min="1" defaultValue={String(listing.package_price_usd ?? "")} /></label>}
        {kind === "experience" && <label>Category<input name="category" defaultValue={String(listing.category ?? "")} required /></label>}
        {kind === "experience" && <label>Duration (hours)<input name="duration_hours" type="number" min="1" max="72" defaultValue={String(listing.duration_hours ?? 1)} required /></label>}
        <label className="wide">Description<textarea name="description" rows={5} minLength={30} maxLength={4000} defaultValue={String(listing.description ?? "")} required /></label>
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
      {message && <p className="form-note" role="status">{message}</p>}
      <p className="form-note">Changes to an approved listing are saved immediately. Listing approval status can only be changed by an administrator.</p>
    </form>
  );
}
