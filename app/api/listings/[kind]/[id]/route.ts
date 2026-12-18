import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

const listingConfig = {
  accommodation: { table: "properties", role: "property_owner" },
  guide: { table: "guide_profiles", role: "safari_guide" },
  experience: { table: "experiences", role: "partner" },
} as const;

function boundedText(value: unknown, min: number, max: number) {
  return typeof value === "string" && value.trim().length >= min && value.trim().length <= max ? value.trim() : null;
}

function positivePrice(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 && number <= 1_000_000 ? number : null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ kind: string; id: string }> },
) {
  const { kind, id } = await params;
  if (typeof kind !== "string" || !(kind in listingConfig) || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid listing reference." }, { status: 400 });
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Listing services are not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to edit your listing." }, { status: 401 });
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const config = listingConfig[kind as keyof typeof listingConfig];
  if (profileError || !profile || (config.role === "partner" ? !["property_owner", "safari_guide"].includes(profile.role) : profile.role !== config.role)) {
    return NextResponse.json({ error: "Your account cannot edit this listing type." }, { status: 403 });
  }
  let input: Record<string, unknown>;
  try { input = await request.json() as Record<string, unknown>; } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const name = boundedText(input.name, 2, 120);
  const location = boundedText(input.location, 2, 160);
  const description = boundedText(input.description, 30, 4000);
  const priceZmw = positivePrice(input.price_zmw);
  const priceUsd = positivePrice(input.price_usd);
  let image: URL | null = null;
  try { image = new URL(String(input.image_url ?? "")); } catch { /* Validation response below. */ }
  if (!name || !location || !description || !priceZmw || !priceUsd || !image || image.protocol !== "https:") {
    return NextResponse.json({ error: "Add a valid name, location, description, HTTPS photo URL and positive prices." }, { status: 400 });
  }

  let payload: Record<string, unknown> = { name, location, description, price_zmw: priceZmw, price_usd: priceUsd };
  if (kind === "accommodation") {
    const maxGuests = Number(input.max_guests);
    const gallery = typeof input.gallery_image_urls === "string" ? input.gallery_image_urls.split(",").map((url) => url.trim()).filter(Boolean).slice(0, 8) : [];
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 20 ||
        gallery.some((url) => { try { return new URL(url).protocol !== "https:"; } catch { return true; } })) {
      return NextResponse.json({ error: "Check maximum guests and HTTPS gallery URLs." }, { status: 400 });
    }
    payload = {
      ...payload, cover_image_url: image.toString(), property_type: boundedText(input.property_type, 2, 60),
      max_guests: maxGuests, amenities: typeof input.amenities === "string" ? input.amenities.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 20) : [],
      gallery_image_urls: gallery,
    };
  } else if (kind === "guide") {
    const packageDays = input.package_days === "" || input.package_days == null ? null : Number(input.package_days);
    const packageZmw = input.package_price_zmw === "" || input.package_price_zmw == null ? null : positivePrice(input.package_price_zmw);
    const packageUsd = input.package_price_usd === "" || input.package_price_usd == null ? null : positivePrice(input.package_price_usd);
    const hasPackage = packageDays !== null || packageZmw !== null || packageUsd !== null;
    if (hasPackage && (!Number.isInteger(packageDays) || (packageDays ?? 0) < 2 || (packageDays ?? 0) > 30 || !packageZmw || !packageUsd)) {
      return NextResponse.json({ error: "A package needs 2–30 days and both ZMW and USD prices." }, { status: 400 });
    }
    const languages = typeof input.languages === "string" ? input.languages.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 10) : [];
    const certifications = typeof input.certifications === "string" ? input.certifications.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 15) : [];
    if (!languages.length || !certifications.length) return NextResponse.json({ error: "Add at least one language and certification." }, { status: 400 });
    payload = { ...payload, image_url: image.toString(), languages, certifications, package_days: packageDays, package_price_zmw: packageZmw, package_price_usd: packageUsd };
  } else {
    const duration = Number(input.duration_hours);
    const category = boundedText(input.category, 2, 60);
    if (!Number.isInteger(duration) || duration < 1 || duration > 72 || !category) {
      return NextResponse.json({ error: "Check the category and duration between 1 and 72 hours." }, { status: 400 });
    }
    payload = { ...payload, image_url: image.toString(), category, duration_hours: duration };
  }
  const { error } = await supabase.from(config.table).update(payload).eq("id", id);
  if (error) {
    console.error("Could not update listing", error);
    return NextResponse.json({ error: "Could not save your listing changes." }, { status: 403 });
  }
  return NextResponse.json({ updated: true });
}
