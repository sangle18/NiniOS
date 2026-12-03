// Khoảng cách đường chim bay (công thức haversine), đơn vị mét.
export function distanceMeters(a, b) {
  const R = 6_371_000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export function formatDuration(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} giờ ${m} phút` : `${h} giờ`;
}

// Link mở app Google Maps để dẫn đường — miễn phí, không cần API key.
const URL_MODES = { TWO_WHEELER: "two-wheeler", DRIVE: "driving", WALK: "walking" };

export function googleMapsDirectionsUrl(place, mode) {
  const params = new URLSearchParams({
    api: "1",
    destination: `${place.lat},${place.lng}`,
    travelmode: URL_MODES[mode] || "driving",
  });
  if (place.id && !place.id.startsWith("mock-")) params.set("destination_place_id", place.id);
  return `https://www.google.com/maps/dir/?${params}`;
}
