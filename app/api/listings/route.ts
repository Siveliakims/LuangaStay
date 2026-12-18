import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

type ListingInput = Record<string, unknown> & { kind?: unknown };

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function price(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 1_000_000 ? parsed : null;
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Listing services are not configured." }, { status: 503 });
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to submit a listing." }, { status: 401 });
  let input: ListingInput;
  try {
    input = await request.json() as ListingInput;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role,full_name").eq("id", user.id).single();
  if (profileError || !profile) return NextResponse.json({ error: "Your account profile could not be verified." }, { status: 403 });

  const kind = input.kind;
  const allowed = kind === "accommodation" ? profile.role === "property_owner"
    : kind === "guide" ? profile.role === "safari_guide"
      : kind === "experience" ? ["property_owner", "safari_guide"].includes(profile.role)
        : false;
  if (!allowed) return NextResponse.json({ error: "Your account type cannot submit this listing." }, { status: 403 });

  const name = text(input.name, 120);
  const location = text(input.location, 160);
  const description = text(input.description, 4000);
  const image = text(input.image_url, 1000);
  const priceZmw = price(input.price_zmw);
  const priceUsd = price(input.price_usd);
  let imageUrl: URL | null = null;
  try { imageUrl = new URL(image); } catch { /* Validation response below. */ }
  if (name.length < 2 || location.length < 2 || description.length < 30 ||
      !imageUrl || imageUrl.protocol !== "https:" || !priceZmw || !priceUsd) {
    return NextResponse.json({ error: "Enter a valid name, location, 30-character description, HTTPS photo URL and positive prices." }, { status: 400 });
  }

  let table: string;
  let payload: Record<string, unknown>;
  if (kind === "accommodation") {
    const maxGuests = Number(input.max_guests);
    if (!Number.isInteger(maxGuests) || maxGuests < 1 || maxGuests > 20) return NextResponse.json({ error: "Maximum guests must be between 1 and 20." }, { status: 400 });
    const galleryUrls = text(input.gallery_image_urls, 4000).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 8);
    if (galleryUrls.some((value) => {
      try { return new URL(value).protocol !== "https:"; } catch { return true; }
    })) return NextResponse.json({ error: "Additional photo URLs must use HTTPS." }, { status: 400 });
    table = "properties";
    payload = {
      owner_user_id: user.id, name, location, description, cover_image_url: imageUrl.toString(),
      gallery_image_urls: galleryUrls,
      price_zmw: priceZmw, price_usd: priceUsd, property_type: text(input.property_type, 60),
      max_guests: maxGuests, amenities: text(input.amenities, 500).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 20),
      host_name: profile.full_name, status: "pending",
    };
  } else if (kind === "guide") {
    const languages = text(input.languages, 250).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 10);
    const certifications = text(input.certifications, 500).split(",").map((item) => item.trim()).filter(Boolean).slice(0, 15);
    if (!languages.length || !certifications.length) return NextResponse.json({ error: "Add at least one language and certification." }, { status: 400 });
    const packageDays = input.package_days === "" || input.package_days == null ? null : Number(input.package_days);
    const packageZmw = input.package_price_zmw === "" || input.package_price_zmw == null ? null : price(input.package_price_zmw);
    const packageUsd = input.package_price_usd === "" || input.package_price_usd == null ? null : price(input.package_price_usd);
    const hasPackage = packageDays !== null || packageZmw !== null || packageUsd !== null;
    if (hasPackage && (!Number.isInteger(packageDays) || (packageDays ?? 0) < 2 || (packageDays ?? 0) > 30 || !packageZmw || !packageUsd)) {
      return NextResponse.json({ error: "A package needs a 2–30 day duration and both ZMW and USD prices." }, { status: 400 });
    }
    table = "guide_profiles";
    payload = {
      user_id: user.id, name, location, description, image_url: imageUrl.toString(),
      price_zmw: priceZmw, price_usd: priceUsd, languages, certifications, status: "pending",
      package_days: packageDays, package_price_zmw: packageZmw, package_price_usd: packageUsd,
    };
  } else {
    const duration = Number(input.duration_hours);
    const category = text(input.category, 60);
    if (!Number.isInteger(duration) || duration < 1 || duration > 72 || !category) {
      return NextResponse.json({ error: "Enter a valid experience category and duration between 1 and 72 hours." }, { status: 400 });
    }
    table = "experiences";
    payload = {
      owner_user_id: user.id, name, location, description, image_url: imageUrl.toString(),
      price_zmw: priceZmw, price_usd: priceUsd, category, duration_hours: duration, status: "pending",
    };
  }
  const { error } = await supabase.from(table).insert(payload);
  if (error) {
    console.error("Could not save listing", error);
    return NextResponse.json({ error: "We couldn't save the listing. Check the form and try again." }, { status: 400 });
  }
  return NextResponse.json({ status: "pending" }, { status: 201 });
}
