"use client";

import { useState } from "react";

type ListingKind = "accommodation" | "guide" | "experience";

export function ListingForm({ allowedKinds }: { allowedKinds: ListingKind[] }) {
  const [kind, setKind] = useState<ListingKind>(allowedKinds[0] ?? "accommodation");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());
    body.kind = kind;
    try {
      const response = await fetch("/api/listings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit listing.");
      setMessage("Submitted for review. Your listing will be published after administrator approval.");
      form.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit listing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <label>What would you like to list?
        <select value={kind} onChange={(event) => setKind(event.target.value as ListingKind)}>
          {allowedKinds.map((value) => <option key={value} value={value}>{value === "accommodation" ? "Accommodation" : value === "guide" ? "Safari guide" : "Local experience"}</option>)}
        </select>
      </label>
      <div className="form-grid">
        <label>Listing name<input name="name" minLength={2} maxLength={120} required /></label>
        <label>Location<input name="location" maxLength={160} required /></label>
        <label>Price per night / day / person (ZMW)<input name="price_zmw" type="number" min="1" step="1" required /></label>
        <label>Approximate price (USD)<input name="price_usd" type="number" min="1" step="1" required /></label>
        <label>Cover photo URL<input name="image_url" type="url" placeholder="https://" required /></label>
        {kind === "accommodation" && <label className="wide">Additional photo URLs (comma separated)<textarea name="gallery_image_urls" rows={2} placeholder="https://photo-2.jpg, https://photo-3.jpg" /></label>}
        {kind === "accommodation" && <label>Accommodation type<input name="property_type" placeholder="Lodge, guesthouse…" required /></label>}
        {kind === "guide" && <label>Languages spoken<input name="languages" placeholder="English, Nyanja" required /></label>}
        {kind === "guide" && <label>Certifications<input name="certifications" placeholder="Safari guide, first aid" required /></label>}
        {kind === "guide" && <label>Package duration (days)<input name="package_days" type="number" min="2" max="30" /></label>}
        {kind === "guide" && <label>Package price (ZMW)<input name="package_price_zmw" type="number" min="1" step="1" /></label>}
        {kind === "guide" && <label>Package price (USD)<input name="package_price_usd" type="number" min="1" step="1" /></label>}
        {kind === "experience" && <label>Category<input name="category" placeholder="Cultural tour, hiking…" required /></label>}
        {kind === "experience" && <label>Duration (hours)<input name="duration_hours" type="number" min="1" max="72" required /></label>}
        {kind === "accommodation" && <label>Maximum guests<input name="max_guests" type="number" min="1" max="20" defaultValue="4" required /></label>}
        {kind === "accommodation" && <label>Amenities<input name="amenities" placeholder="Wi-Fi, breakfast, airport pickup" /></label>}
        <label className="wide">Description<textarea name="description" rows={5} minLength={30} maxLength={4000} required /></label>
      </div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit for review"}</button>
      {message && <p className="form-success" role="status">{message}</p>}
    </form>
  );
}
