"use client";

import { useState } from "react";

export function ReviewForm({ bookingId }: { bookingId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    const data = new FormData(form);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ booking_id: bookingId, rating: Number(data.get("rating")), body: data.get("body") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit review.");
      setMessage("Thank you — your review has been published.");
      form.reset();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit review.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-card" onSubmit={submit}>
      <label>Your rating<select name="rating" defaultValue="5"><option value="5">★★★★★ — Excellent</option><option value="4">★★★★ — Very good</option><option value="3">★★★ — Good</option><option value="2">★★ — Fair</option><option value="1">★ — Poor</option></select></label>
      <label>Your review<textarea name="body" minLength={10} maxLength={2000} rows={3} required /></label>
      <button className="btn btn-outline" type="submit" disabled={busy}>{busy ? "Submitting…" : "Leave a review"}</button>
      {message && <p className="form-note" role="status">{message}</p>}
    </form>
  );
}
