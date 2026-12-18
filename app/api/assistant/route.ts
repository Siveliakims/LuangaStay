import OpenAI from "openai";
import { NextResponse } from "next/server";
import { getExperiences, getGuides, getStays } from "@/app/lib/listings";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "The travel assistant is not configured yet." }, { status: 503 });
  }
  let messages: ChatMessage[];
  try {
    const body = await request.json() as { messages?: unknown };
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 10) {
      return NextResponse.json({ error: "Send between 1 and 10 recent messages." }, { status: 400 });
    }
    if (!body.messages.every((message): message is ChatMessage =>
      Boolean(message) && typeof message === "object" &&
      ((message as ChatMessage).role === "user" || (message as ChatMessage).role === "assistant") &&
      typeof (message as ChatMessage).content === "string" &&
      (message as ChatMessage).content.trim().length > 0 &&
      (message as ChatMessage).content.length <= 1500,
    )) {
      return NextResponse.json({ error: "Each message must be plain text of 1,500 characters or less." }, { status: 400 });
    }
    messages = body.messages;
    if (messages.at(-1)?.role !== "user") {
      return NextResponse.json({ error: "The latest message must be from you." }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const [{ items: stays, demo: staysDemo }, { items: guides, demo: guidesDemo }, { items: experiences, demo: experiencesDemo }] =
      await Promise.all([getStays(), getGuides(), getExperiences()]);
    const hasPreviewListings = staysDemo || guidesDemo || experiencesDemo;
    const inventory = [
      ...stays.map((stay) => `Stay: ${stay.name}; ${stay.location}; ZMW ${stay.price_zmw} / USD ${stay.price_usd} per night.`),
      ...guides.map((guide) => `Guide: ${guide.name}; ${guide.location}; languages ${guide.languages.join(", ")}; ZMW ${guide.price_zmw} / USD ${guide.price_usd} per day.`),
      ...experiences.map((experience) => `Experience: ${experience.name}; ${experience.location}; ${experience.category}; ZMW ${experience.price_zmw} / USD ${experience.price_usd} per person.`),
    ].slice(0, 24).join("\n");
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.6,
      max_tokens: 700,
      messages: [
        {
          role: "system",
          content: `You are LuangwaStay's warm, practical travel assistant. Help with accommodations, safari guides, local experiences, trip questions and personalized itineraries. Respond in the language the user writes in when possible. Use ZMW and USD when discussing prices. Never claim a preview listing is bookable or invent live availability, reviews, credentials, safety advice, visa rules or park regulations. Encourage verification with a host or official source for current details. ${hasPreviewListings ? "The listing context contains illustrative previews, not live inventory; clearly say they are examples and cannot be booked." : "Use the following approved listings as discovery suggestions, but do not claim current availability."} Available listing context:\n${inventory}`,
        },
        ...messages,
      ],
    });
    const message = response.choices[0]?.message.content?.trim();
    if (!message) throw new Error("The assistant returned an empty response.");
    return NextResponse.json({ message });
  } catch (error) {
    console.error("Travel assistant request failed", error);
    return NextResponse.json({ error: "The travel assistant couldn't respond just now. Please try again." }, { status: 502 });
  }
}
