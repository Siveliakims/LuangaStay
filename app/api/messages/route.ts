import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

const listingTables = {
  accommodation: { table: "properties", owner: "owner_user_id" },
  guide: { table: "guide_profiles", owner: "user_id" },
  experience: { table: "experiences", owner: "owner_user_id" },
} as const;

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Messaging is not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to message a host." }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const kind = body.listing_type;
  const id = typeof body.listing_id === "string" ? body.listing_id : "";
  const subject = typeof body.subject === "string" ? body.subject.trim().slice(0, 120) : "";
  const message = typeof body.body === "string" ? body.body.trim().slice(0, 2000) : "";
  const requestedRecipient = typeof body.recipient_id === "string" ? body.recipient_id : "";
  if (requestedRecipient && /^[0-9a-f-]{36}$/i.test(requestedRecipient)) {
    if (requestedRecipient === user.id || subject.length < 2 || message.length < 10) {
      return NextResponse.json({ error: "Add a subject and a message of at least 10 characters." }, { status: 400 });
    }
    const { data: previousMessages, error: previousError } = await supabase.from("messages").select("id")
      .or(`and(sender_id.eq.${user.id},recipient_id.eq.${requestedRecipient}),and(sender_id.eq.${requestedRecipient},recipient_id.eq.${user.id})`)
      .limit(1);
    if (previousError || !previousMessages?.length) return NextResponse.json({ error: "You can only reply to an existing conversation." }, { status: 403 });
    const { error } = await supabase.from("messages").insert({
      sender_id: user.id, recipient_id: requestedRecipient, subject, body: message,
    });
    if (error) {
      console.error("Could not send message reply", error);
      return NextResponse.json({ error: "Could not send your reply." }, { status: 400 });
    }
    return NextResponse.json({ sent: true }, { status: 201 });
  }
  if (typeof kind !== "string" || !(kind in listingTables) || !/^[0-9a-f-]{36}$/i.test(id) || subject.length < 2 || message.length < 10) {
    return NextResponse.json({ error: "Add a subject and a message of at least 10 characters." }, { status: 400 });
  }
  const config = listingTables[kind as keyof typeof listingTables];
  const { data: listing, error: listingError } = await supabase.from(config.table)
    .select(`${config.owner},status`).eq("id", id).eq("status", "approved").single();
  if (listingError || !listing) return NextResponse.json({ error: "This listing is not available." }, { status: 404 });
  const recipient = (listing as Record<string, unknown>)[config.owner];
  if (typeof recipient !== "string" || recipient === user.id) return NextResponse.json({ error: "You cannot message your own listing." }, { status: 400 });
  const { error } = await supabase.from("messages").insert({
    sender_id: user.id,
    recipient_id: recipient,
    subject,
    body: message,
  });
  if (error) {
    console.error("Could not send host message", error);
    return NextResponse.json({ error: "Could not send your message." }, { status: 400 });
  }
  return NextResponse.json({ sent: true }, { status: 201 });
}
