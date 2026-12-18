"use client";

import { useState } from "react";

export function MessageReplyForm({ recipientId }: { recipientId: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    const data = new FormData(form);
    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ recipient_id: recipientId, subject: data.get("subject"), body: data.get("body") }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send reply.");
      form.reset();
      setMessage("Reply sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send reply.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form-card" onSubmit={submit}>
      <label>Reply<textarea name="body" minLength={10} maxLength={2000} rows={2} required /></label>
      <input type="hidden" name="subject" value="Re: your LuangwaStay message" />
      <button className="btn btn-outline" type="submit" disabled={busy}>{busy ? "Sending…" : "Reply"}</button>
      {message && <p className="form-note" role="status">{message}</p>}
    </form>
  );
}
