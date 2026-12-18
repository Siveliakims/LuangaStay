"use client";

import { useState } from "react";

export function MessageHostForm({ listingId, listingType }: { listingId: string; listingType: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          listing_id: listingId,
          listing_type: listingType,
          subject: data.get("subject"),
          body: data.get("body"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send message.");
      form.reset();
      setMessage("Message sent to the host.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send message.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-card" onSubmit={submit}>
      <label>Subject<input name="subject" maxLength={120} required /></label>
      <label>Message<textarea name="body" minLength={10} maxLength={2000} rows={4} required /></label>
      <button className="btn btn-outline" type="submit" disabled={busy}>{busy ? "Sending…" : "Message host"}</button>
      {message && <p className="form-note" role="status">{message}</p>}
    </form>
  );
}
