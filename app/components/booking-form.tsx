"use client";

import { useState } from "react";
import type { ListingKind } from "@/app/lib/types";

export function BookingForm({
  listingId,
  listingType,
  packageDays,
  packagePriceZmw,
  packagePriceUsd,
}: {
  listingId: string;
  listingType: ListingKind;
  packageDays?: number;
  packagePriceZmw?: number;
  packagePriceUsd?: number;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          listing_id: listingId,
          listing_type: listingType,
          starts_on: formData.get("starts_on"),
          ends_on: formData.get("ends_on"),
          guest_count: Number(formData.get("guest_count") ?? 1),
          pricing_option: formData.get("pricing_option") || "standard",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn't create this booking.");
      window.location.assign(result.checkout_url);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't create this booking.");
      setBusy(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  return (
    <form className="form-card" onSubmit={submit}>
      <label>Check-in / start date<input required name="starts_on" type="date" min={today} /></label>
      <label>Check-out / end date<input required name="ends_on" type="date" min={today} /></label>
      <label>Guests<select name="guest_count" defaultValue="2"><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option><option value="5">5 guests</option></select></label>
      {listingType === "guide" && <label>Rate<select name="pricing_option" defaultValue="daily"><option value="daily">Daily · ZMW per day</option>{packageDays && packagePriceZmw && packagePriceUsd && <option value="package">{packageDays}-day package · ZMW {packagePriceZmw.toLocaleString()} / USD {packagePriceUsd}</option>}</select></label>}
      <button className="btn btn-primary full" type="submit" disabled={busy}>{busy ? "Checking availability…" : "Book now"}</button>
      {message && <p className="form-error" role="alert">{message}</p>}
    </form>
  );
}
