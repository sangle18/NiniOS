import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";

// Bản đồ nền OpenStreetMap: miễn phí, không lộ API key ra trình duyệt.
// Có thể đổi sang Maps JavaScript API của Google nếu muốn giao diện Google.
export default function MapView({ position, places, selectedId, routePoints, onSelect, onPickPosition }) {
  return (
    <MapContainer center={[position.lat, position.lng]} zoom={15} className="map" zoomControl={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {routePoints?.length > 1 && (
        <Polyline positions={routePoints} pathOptions={{ color: "#1c7ed6", weight: 6, opacity: 0.85 }} />
      )}

      {places.map((p) => {
        const active = p.id === selectedId;
        return (
          <CircleMarker
            key={p.id}
            center={[p.lat, p.lng]}
            radius={active ? 11 : 8}
            bubblingMouseEvents={false}
            pathOptions={{
              color: "#fff",
              weight: 2,
              fillColor: active ? "#c92a2a" : "#e8590c",
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onSelect(p.id) }}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              {p.name}
            </Tooltip>
          </CircleMarker>
        );
      })}

      <CircleMarker
        center={[position.lat, position.lng]}
        radius={9}
        bubblingMouseEvents={false}
        pathOptions={{ color: "#fff", weight: 3, fillColor: "#1c7ed6", fillOpacity: 1 }}
      >
        <Tooltip direction="top" offset={[0, -8]}>
          Bạn đang ở đây
        </Tooltip>
      </CircleMarker>

      <FitView position={position} routePoints={routePoints} />
      <PickPosition onPick={onPickPosition} />
    </MapContainer>
  );
}

function FitView({ position, routePoints }) {
  const map = useMap();
  useEffect(() => {
    if (routePoints?.length > 1) {
      map.fitBounds(routePoints, { padding: [40, 40] });
    } else {
      map.setView([position.lat, position.lng], map.getZoom());
    }
  }, [map, position, routePoints]);
  return null;
}

function PickPosition({ onPick }) {
  useMapEvents({
    click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
}
