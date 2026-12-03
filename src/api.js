async function request(url, options) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Lỗi máy chủ (${res.status})`);
  return data;
}

export function fetchPlaces({ lat, lng }, radius = 1500) {
  const q = new URLSearchParams({ lat, lng, radius });
  return request(`/api/places?${q}`);
}

export function fetchRoute(from, to, mode) {
  return request("/api/route", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, mode }),
  });
}
