"use client";

import { useState } from "react";

export function AdminReviewButton({ kind, id }: { kind: "accommodation" | "guide" | "experience"; id: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function review(status: "approved" | "rejected") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/listings/${kind}/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update listing status.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update listing status.");
      setBusy(false);
    }
  }

  return <div><button className="btn btn-primary" type="button" disabled={busy} onClick={() => review("approved")}>Approve</button>{" "}<button className="btn btn-outline" type="button" disabled={busy} onClick={() => review("rejected")}>Reject</button>{message && <p className="form-error">{message}</p>}</div>;
}
