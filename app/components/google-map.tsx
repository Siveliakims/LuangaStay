export function GoogleMap({
  location,
  latitude,
  longitude,
}: {
  location: string;
  latitude?: number;
  longitude?: number;
}) {
  const query = latitude && longitude ? `${latitude},${longitude}` : location;
  const link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const src = key
    ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(key)}&q=${encodeURIComponent(query)}`
    : null;
  return (
    <div className="map-panel">
      {src && <iframe className="map-embed" src={src} title={`Map of ${location}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />}
      <p>{location}</p><a className="text-link" href={link} target="_blank" rel="noreferrer">Open in Google Maps ↗</a>
    </div>
  );
}
