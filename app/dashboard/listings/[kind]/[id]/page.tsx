import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EditListingForm } from "@/app/components/edit-listing-form";
import { requireUser } from "@/app/lib/auth";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

const tables = {
  accommodation: "properties",
  guide: "guide_profiles",
  experience: "experiences",
} as const;

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind, id } = await params;
  const { profile } = await requireUser();
  if (typeof kind !== "string" || !(kind in tables) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const listingKind = kind as keyof typeof tables;
  const canEdit = listingKind === "accommodation" ? profile.role === "property_owner"
    : listingKind === "guide" ? profile.role === "safari_guide"
      : ["property_owner", "safari_guide"].includes(profile.role);
  if (!canEdit) redirect("/dashboard");
  const supabase = await createSupabaseServerClient();
  if (!supabase) notFound();
  const { data: listing, error } = await supabase.from(tables[listingKind]).select("*").eq("id", id).single();
  if (error || !listing) notFound();
  return (
    <section className="section container narrow">
      <Link className="text-link" href="/dashboard">← Dashboard</Link>
      <span className="eyebrow">EDIT YOUR LISTING</span>
      <h1 style={{ font: "500 40px 'Playfair Display',serif", color: "var(--green)" }}>{listing.name}</h1>
      <EditListingForm kind={listingKind} listing={listing} />
    </section>
  );
}
