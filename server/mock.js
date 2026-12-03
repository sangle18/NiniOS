// Dữ liệu giả khi chưa có GOOGLE_MAPS_API_KEY, để chạy thử giao diện mà không tốn tiền.
import { encodePolyline } from "../src/polyline.js";
import { distanceMeters } from "../src/geo.js";

const DISHES = [
  "Phở Bò Gia Truyền",
  "Cơm Tấm Sườn Bì",
  "Bún Bò Huế O Xuân",
  "Bánh Mì Hòa Mã",
  "Hủ Tiếu Nam Vang",
  "Bún Chả Hà Nội",
  "Lẩu Dê Bảy Toàn",
  "Ốc Đào",
  "Bánh Xèo Miền Tây",
  "Gỏi Cuốn Cô Ba",
];

export function mockRestaurants({ lat, lng, radius }) {
  return DISHES.map((name, i) => {
    const angle = (i / DISHES.length) * 2 * Math.PI;
    const r = (radius * (0.2 + 0.7 * ((i * 37) % 10) / 10)) / 111_320;
    return {
      id: `mock-${i}`,
      name: `${name} (dữ liệu mẫu)`,
      address: `${10 + i * 7} Đường Mẫu, Quận ${1 + (i % 5)}`,
      lat: lat + r * Math.sin(angle),
      lng: lng + (r * Math.cos(angle)) / Math.cos((lat * Math.PI) / 180),
      rating: Math.round((3.8 + ((i * 3) % 12) / 10) * 10) / 10,
      ratingCount: 50 + i * 23,
      openNow: i % 4 !== 3,
    };
  });
}

const SPEED_MPS = { TWO_WHEELER: 6.5, DRIVE: 5.5, WALK: 1.3 };

export function mockRoute({ from, to, mode }) {
  // Đường gấp khúc kiểu ô bàn cờ: đi dọc rồi đi ngang.
  const points = [
    [from.lat, from.lng],
    [to.lat, from.lng],
    [to.lat, to.lng],
  ];
  const meters = Math.round(1.25 * distanceMeters(from, to));
  return {
    distanceMeters: meters,
    durationSeconds: Math.round(meters / SPEED_MPS[mode]),
    polyline: encodePolyline(points),
  };
}
