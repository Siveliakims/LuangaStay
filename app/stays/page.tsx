import type { Metadata } from "next";
import { PropertyCard } from "@/app/components/property-card";
import { MarketplaceSearch } from "@/app/components/marketplace-search";
import { GoogleMap } from "@/app/components/google-map";
import { getAvailableStayIds, getStays } from "@/app/lib/listings";

export const metadata: Metadata = {
  title: "Stays in Zambia",
  description: "Search safari lodges, guesthouses and unique stays around South Luangwa and Zambia.",
};

export default async function StaysPage({
  searchParams,
}: {
  searchParams: Promise<{ location?: string; guests?: string; checkin?: string; checkout?: string; max_price?: string }>;
}) {
  const params = await searchParams;
  const { items, demo } = await getStays();
  const location = params.location?.trim().toLowerCase() ?? "";
  const maxPrice = Number(params.max_price);
  const maxGuests = Number(params.guests);
  const isCalendarDate = (value: string) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  const validDates = Boolean(params.checkin && params.checkout &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.checkin) &&
    /^\d{4}-\d{2}-\d{2}$/.test(params.checkout) &&
    isCalendarDate(params.checkin) && isCalendarDate(params.checkout) &&
    params.checkin >= new Date().toISOString().slice(0, 10) &&
    params.checkout > params.checkin);
  const hasDateFilter = Boolean(params.checkin || params.checkout);
  const unavailableIds = validDates && !demo
    ? await getAvailableStayIds(params.checkin!, params.checkout!)
    : null;
  const stays = items.filter((stay) =>
    (!location || `${stay.location} ${stay.name}`.toLowerCase().includes(location)) &&
    (!Number.isFinite(maxPrice) || maxPrice <= 0 || stay.price_zmw <= maxPrice) &&
    (!Number.isFinite(maxGuests) || maxGuests < 1 || !stay.max_guests || stay.max_guests >= maxGuests) &&
    (!unavailableIds || !unavailableIds.includes(stay.id)),
  );
  return (
    <>
      <section className="page-hero"><div className="container"><span className="eyebrow light">FIND YOUR PLACE</span><h1>Places to stay</h1><p>Stay with local hosts and find your perfect base for exploring the Luangwa Valley.</p></div></section>
      <section className="section container">
        <MarketplaceSearch action="/stays" submitLabel="Search stays" location={params.location} dates guests prices checkin={params.checkin} checkout={params.checkout} maxPrice={params.max_price} guestCount={params.guests} />
        {hasDateFilter && !validDates && <p className="form-error" role="status">Choose valid future check-in and check-out dates to check availability.</p>}
        <GoogleMap location={params.location || "South Luangwa, Zambia"} />
        <div className="results-top"><span>{stays.length} {demo ? "preview " : ""}{stays.length === 1 ? "stay" : "stays"}{location ? ` for “${params.location}”` : ""}</span><span>Prices shown in ZMW and USD</span></div>
        {demo && <div className="legacy-note">Preview listings help you explore the design. Connect Supabase and publish approved stays to accept real bookings.</div>}
        <div className="cards-grid">{stays.map((stay) => <PropertyCard key={stay.id} stay={stay} demo={demo} />)}</div>
        {stays.length === 0 && <div className="empty-state">No stays match this search. Try another location.</div>}
      </section>
    </>
  );
}
