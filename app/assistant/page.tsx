import type { Metadata } from "next";
import { TravelChat } from "@/app/components/travel-chat";

export const metadata: Metadata = {
  title: "Travel assistant",
  description: "Get help choosing stays, safari guides and local experiences in Zambia.",
};

export default function AssistantPage() {
  return (
    <section className="section container">
      <div className="narrow" style={{ margin: "auto", textAlign: "center" }}>
        <span className="eyebrow">A THOUGHTFUL TRAVEL COMPANION</span>
        <h1 style={{ font: "500 44px 'Playfair Display',serif", color: "var(--green)" }}>Plan a trip that feels like yours.</h1>
        <p className="muted">Ask about places to stay, local guides, wildlife, culture or an itinerary that fits your time and interests.</p>
      </div>
      <TravelChat />
      <p className="form-note" style={{ textAlign: "center" }}>The assistant supports the language you write in. For current safety, visas and park rules, check official sources.</p>
    </section>
  );
}
