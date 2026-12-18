export function MarketplaceSearch({
  action,
  submitLabel = "Search",
  location = "",
  dates = false,
  guests = false,
  prices = false,
  checkin = "",
  checkout = "",
  maxPrice = "",
  guestCount = "2",
}: {
  action: string;
  submitLabel?: string;
  location?: string;
  dates?: boolean;
  guests?: boolean;
  prices?: boolean;
  checkin?: string;
  checkout?: string;
  maxPrice?: string;
  guestCount?: string;
}) {
  return (
    <form className={`search-panel ${prices ? "search-panel-prices" : ""}`} action={action} method="get">
      <label>Destination<input name="location" placeholder="Where would you like to go?" defaultValue={location} /></label>
      {dates && <label>Check-in<input name="checkin" type="date" min={new Date().toISOString().slice(0, 10)} defaultValue={checkin} /></label>}
      {dates && <label>Check-out<input name="checkout" type="date" min={checkin || new Date().toISOString().slice(0, 10)} defaultValue={checkout} /></label>}
      {guests && <label>Guests<select name="guests" defaultValue={guestCount}><option value="1">1 guest</option><option value="2">2 guests</option><option value="3">3 guests</option><option value="4">4 guests</option><option value="5">5+ guests</option></select></label>}
      {prices && <label>Max price / night<input className="search-price" name="max_price" type="number" min="0" step="100" placeholder="Any price" defaultValue={maxPrice} /></label>}
      <button className="btn btn-primary" type="submit">{submitLabel}</button>
    </form>
  );
}
