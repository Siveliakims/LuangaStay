import { demoExperiences, demoGuides, demoStays } from "@/app/lib/demo-data";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/app/lib/supabase/server";
import type { Experience, Guide, Stay } from "@/app/lib/types";

export async function getStays(): Promise<{ items: Stay[]; demo: boolean }> {
  if (!isSupabaseConfigured()) return { items: demoStays, demo: true };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { items: demoStays, demo: true };
  const { data, error } = await supabase
    .from("properties")
    .select("id,name,location,description,price_zmw,price_usd,cover_image_url,gallery_image_urls,property_type,rating,review_count,amenities,host_name,owner_user_id,max_guests,latitude,longitude")
    .eq("status", "approved")
    .order("featured", { ascending: false })
    .limit(60);
  if (error) throw new Error(`Could not load stays: ${error.message}`);
  return { items: (data ?? []) as Stay[], demo: false };
}

export async function getGuides(): Promise<{ items: Guide[]; demo: boolean }> {
  if (!isSupabaseConfigured()) return { items: demoGuides, demo: true };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { items: demoGuides, demo: true };
  const { data, error } = await supabase
    .from("guide_profiles")
    .select("id,name,location,description,price_zmw,price_usd,package_price_zmw,package_price_usd,package_days,image_url,languages,certifications,rating,review_count")
    .eq("status", "approved")
    .order("rating", { ascending: false })
    .limit(60);
  if (error) throw new Error(`Could not load guides: ${error.message}`);
  return { items: (data ?? []) as Guide[], demo: false };
}

export async function getExperiences(): Promise<{ items: Experience[]; demo: boolean }> {
  if (!isSupabaseConfigured()) return { items: demoExperiences, demo: true };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { items: demoExperiences, demo: true };
  const { data, error } = await supabase
    .from("experiences")
    .select("id,name,location,description,price_zmw,price_usd,image_url,category,duration_hours,rating")
    .eq("status", "approved")
    .order("rating", { ascending: false })
    .limit(60);
  if (error) throw new Error(`Could not load experiences: ${error.message}`);
  return { items: (data ?? []) as Experience[], demo: false };
}

export async function getAvailableStayIds(checkin: string, checkout: string): Promise<string[] | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const [unavailable, booked] = await Promise.all([
    supabase.from("listing_availability").select("listing_id")
      .eq("listing_type", "accommodation").eq("is_available", false)
      .gte("available_on", checkin).lt("available_on", checkout),
    supabase.from("bookings").select("listing_id")
      .eq("listing_type", "accommodation")
      .lt("starts_on", checkout).gt("ends_on", checkin)
      .or(`status.eq.confirmed,and(status.eq.pending,pending_expires_at.gt.${new Date().toISOString()})`),
  ]);
  if (unavailable.error) throw new Error(`Could not check the availability calendar: ${unavailable.error.message}`);
  if (booked.error) throw new Error(`Could not check existing bookings: ${booked.error.message}`);
  return [...new Set([...(unavailable.data ?? []), ...(booked.data ?? [])].map((row) => row.listing_id))];
}
