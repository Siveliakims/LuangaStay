"use client";

import { useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

export function TravelChat() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Hello! I can help you find a stay, choose a local guide or plan a Luangwa trip. What are you hoping to experience?" },
  ]);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem("message") as HTMLInputElement;
    const prompt = input.value.trim();
    if (!prompt || busy) return;
    const next = [...messages, { role: "user" as const, content: prompt }];
    setMessages(next);
    input.value = "";
    setBusy(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The travel assistant is unavailable.");
      setMessages((current) => [...current, { role: "assistant", content: result.message }]);
    } catch (error) {
      setMessages((current) => [...current, {
        role: "assistant",
        content: error instanceof Error ? error.message : "The travel assistant is unavailable.",
      }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat-panel">
      <div className="chat-messages" aria-live="polite">
        {messages.map((message, index) => <div className={`chat-bubble ${message.role}`} key={`${message.role}-${index}`}>{message.content}</div>)}
        {busy && <div className="form-note">Thinking through your trip…</div>}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <input aria-label="Ask the travel assistant" name="message" maxLength={1500} placeholder="Ask about stays, guides or experiences…" required />
        <button className="btn btn-primary" type="submit" disabled={busy}>Send</button>
      </form>
      <p className="form-note" style={{ padding: "0 16px 14px" }}>AI suggestions are a starting point. Confirm availability, travel conditions and prices with your host.</p>
    </div>
  );
}
