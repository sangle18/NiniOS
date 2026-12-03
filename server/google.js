// Gọi Google Maps Platform (Places API (New) + Routes API).
// Chỉ lấy đúng các trường cần dùng qua X-Goog-FieldMask để giảm chi phí.

const PLACES_URL = "https://places.googleapis.com/v1/places:searchNearby";
const ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";

const PLACE_FIELDS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.currentOpeningHours.openNow",
].join(",");

const ROUTE_FIELDS = [
  "routes.duration",
  "routes.distanceMeters",
  "routes.polyline.encodedPolyline",
].join(",");

export const TRAVEL_MODES = ["TWO_WHEELER", "DRIVE", "WALK"];

async function callGoogle(url, apiKey, fieldMask, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Google API trả về lỗi ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function searchNearbyRestaurants(apiKey, { lat, lng, radius }) {
  const data = await callGoogle(PLACES_URL, apiKey, PLACE_FIELDS, {
    includedTypes: ["restaurant"],
    maxResultCount: 20,
    languageCode: "vi",
    regionCode: "VN",
    locationRestriction: {
      circle: { center: { latitude: lat, longitude: lng }, radius },
    },
  });
  return (data.places || []).map((p) => ({
    id: p.id,
    name: p.displayName?.text || "Không rõ tên",
    address: p.formattedAddress || "",
    lat: p.location?.latitude,
    lng: p.location?.longitude,
    rating: p.rating ?? null,
    ratingCount: p.userRatingCount ?? 0,
    openNow: p.currentOpeningHours?.openNow ?? null,
  }));
}

export async function computeRoute(apiKey, { from, to, mode }) {
  const body = {
    origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
    destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
    travelMode: mode,
    languageCode: "vi",
    regionCode: "VN",
  };
  // Tính theo tình trạng giao thông chỉ áp dụng cho xe máy / ô tô.
  if (mode !== "WALK") body.routingPreference = "TRAFFIC_AWARE";

  const data = await callGoogle(ROUTES_URL, apiKey, ROUTE_FIELDS, body);
  const route = data.routes?.[0];
  if (!route) {
    const err = new Error("Không tìm được đường đi đến quán này");
    err.status = 404;
    throw err;
  }
  return {
    distanceMeters: route.distanceMeters ?? 0,
    durationSeconds: parseInt(route.duration, 10) || 0, // dạng "1234s"
    polyline: route.polyline?.encodedPolyline || "",
  };
}
