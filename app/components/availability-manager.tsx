"use client";

import { useState } from "react";

type Listing = { id: string; name: string; listing_type: "accommodation" | "guide" | "experience" };

export function AvailabilityManager({ listings }: { listings: Listing[] }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/availability", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          listing_id: data.get("listing_id"),
          listing_type: data.get("listing_type"),
          date: data.get("date"),
          is_available: data.get("is_available") === "on",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update availability.");
      setMessage("Availability updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update availability.");
    } finally {
      setBusy(false);
    }
  }
  if (!listings.length) return null;
  return (
    <div className="panel">
      <p>Set a date as open or unavailable. Dates with no calendar entry are open by default.</p>
      <form className="form-grid" onSubmit={submit}>
        <label>Listing<select name="listing_id" required onChange={(event) => {
          const listing = listings.find((item) => item.id === event.target.value);
          const input = event.currentTarget.form?.elements.namedItem("listing_type") as HTMLInputElement | null;
          if (input && listing) input.value = listing.listing_type;
        }}>{listings.map((listing) => <option value={listing.id} key={listing.id}>{listing.name}</option>)}</select></label>
        <input type="hidden" name="listing_type" value={listings[0].listing_type} />
        <label>Date<input type="date" name="date" min={new Date().toISOString().slice(0, 10)} required /></label>
        <label><input type="checkbox" name="is_available" /> Mark available</label>
        <button className="btn btn-outline" type="submit" disabled={busy}>{busy ? "Saving…" : "Update calendar"}</button>
      </form>
      {message && <p className="form-note" role="status">{message}</p>}
    </div>
  );
}
