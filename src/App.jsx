import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPlaces, fetchRoute } from "./api.js";
import { distanceMeters, formatDistance, formatDuration, googleMapsDirectionsUrl } from "./geo.js";
import { decodePolyline } from "./polyline.js";
import MapView from "./MapView.jsx";

// Chợ Bến Thành — dùng khi người dùng không cho phép lấy vị trí.
const DEFAULT_POSITION = { lat: 10.7725, lng: 106.698 };

const MODES = [
  { id: "TWO_WHEELER", label: "Xe máy" },
  { id: "DRIVE", label: "Ô tô" },
  { id: "WALK", label: "Đi bộ" },
];

export default function App() {
  const [position, setPosition] = useState(null);
  const [locNote, setLocNote] = useState("Đang lấy vị trí của bạn…");
  const [places, setPlaces] = useState([]);
  const [mock, setMock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState("TWO_WHEELER");
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState("");

  // 1. Lấy vị trí hiện tại
  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setLocNote("Trình duyệt không hỗ trợ định vị. Bấm lên bản đồ để chọn vị trí.");
      setPosition(DEFAULT_POSITION);
      return;
    }
    setLocNote("Đang lấy vị trí của bạn…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocNote("");
      },
      () => {
        setPosition((p) => p || DEFAULT_POSITION);
        setLocNote("Không lấy được vị trí. Bấm lên bản đồ để chọn vị trí của bạn.");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  useEffect(locate, [locate]);

  // 2. Tìm quán ăn quanh vị trí
  useEffect(() => {
    if (!position) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    setSelectedId(null);
    fetchPlaces(position)
      .then((data) => {
        if (cancelled) return;
        setPlaces(data.places);
        setMock(Boolean(data.mock));
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [position]);

  const sortedPlaces = useMemo(() => {
    if (!position) return [];
    return places
      .map((p) => ({ ...p, distance: distanceMeters(position, p) }))
      .sort((a, b) => a.distance - b.distance);
  }, [places, position]);

  const selected = sortedPlaces.find((p) => p.id === selectedId) || null;

  // 3. Tính đường khi chọn quán hoặc đổi phương tiện
  useEffect(() => {
    setRoute(null);
    setRouteError("");
    if (!selected || !position) return;
    let cancelled = false;
    setRouteLoading(true);
    fetchRoute(position, { lat: selected.lat, lng: selected.lng }, mode)
      .then((r) => !cancelled && setRoute({ ...r, points: decodePolyline(r.polyline) }))
      .catch((err) => !cancelled && setRouteError(err.message))
      .finally(() => !cancelled && setRouteLoading(false));
    return () => {
      cancelled = true;
    };
    // Chỉ tính lại khi đổi quán, đổi phương tiện hoặc đổi vị trí.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, mode, position]);

  return (
    <div className="app">
      <header className="topbar">
        <h1>Quán Gần Đây</h1>
        <button className="ghost" onClick={locate} title="Lấy lại vị trí hiện tại">
          Vị trí của tôi
        </button>
      </header>

      {mock && (
        <div className="banner">
          Đang dùng <b>dữ liệu mẫu</b> vì server chưa có <code>GOOGLE_MAPS_API_KEY</code>.
        </div>
      )}

      <main className="layout">
        <section className="map-wrap">
          {position && (
            <MapView
              position={position}
              places={sortedPlaces}
              selectedId={selectedId}
              routePoints={route?.points}
              onSelect={setSelectedId}
              onPickPosition={(p) => {
                setPosition(p);
                setLocNote("");
              }}
            />
          )}
        </section>

        <aside className="panel">
          {locNote && <p className="note">{locNote}</p>}

          {selected ? (
            <div className="detail">
              <button className="link" onClick={() => setSelectedId(null)}>
                ← Danh sách quán
              </button>
              <h2>{selected.name}</h2>
              <p className="muted">{selected.address}</p>
              <PlaceMeta place={selected} />

              <div className="modes" role="radiogroup" aria-label="Phương tiện">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    role="radio"
                    aria-checked={mode === m.id}
                    className={mode === m.id ? "chip active" : "chip"}
                    onClick={() => setMode(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="route">
                {routeLoading && <p className="muted">Đang tính đường đi…</p>}
                {routeError && <p className="error">{routeError}</p>}
                {route && (
                  <p className="route-summary">
                    <b>{formatDuration(route.durationSeconds)}</b>
                    <span> · {formatDistance(route.distanceMeters)}</span>
                  </p>
                )}
              </div>

              <a
                className="primary"
                href={googleMapsDirectionsUrl(selected, mode)}
                target="_blank"
                rel="noreferrer"
              >
                Dẫn đường bằng Google Maps
              </a>
            </div>
          ) : (
            <>
              <h2 className="list-title">
                {loading ? "Đang tìm quán…" : `${sortedPlaces.length} quán trong bán kính 1,5 km`}
              </h2>
              {error && <p className="error">{error}</p>}
              <ul className="list">
                {sortedPlaces.map((p) => (
                  <li key={p.id}>
                    <button className="item" onClick={() => setSelectedId(p.id)}>
                      <span className="item-name">{p.name}</span>
                      <span className="item-dist">{formatDistance(p.distance)}</span>
                      <PlaceMeta place={p} />
                    </button>
                  </li>
                ))}
              </ul>
              {!loading && !error && sortedPlaces.length === 0 && position && (
                <p className="muted">Không có quán nào gần đây. Thử chọn vị trí khác trên bản đồ.</p>
              )}
            </>
          )}
        </aside>
      </main>
    </div>
  );
}

function PlaceMeta({ place }) {
  return (
    <span className="meta">
      {place.rating != null && (
        <span>
          ★ {place.rating.toFixed(1).replace(".", ",")}{" "}
          <span className="muted">({place.ratingCount})</span>
        </span>
      )}
      {place.openNow === true && <span className="open">Đang mở cửa</span>}
      {place.openNow === false && <span className="closed">Đã đóng cửa</span>}
    </span>
  );
}
