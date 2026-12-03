# NiniOS — Quán Gần Đây

App web tìm quán ăn quanh vị trí của bạn và chỉ đường đến quán (xe máy, ô tô, đi bộ), dùng Google Maps Platform.

- **Places API (New)**: tìm quán ăn trong bán kính 1,5 km.
- **Routes API**: tính quãng đường, thời gian và vẽ đường đi.
- **Dẫn đường**: mở app Google Maps qua link, miễn phí.
- **Bản đồ nền**: OpenStreetMap (Leaflet), nên API key không bao giờ lộ ra trình duyệt.

## Chạy thử

Cần Node.js 22.9 trở lên.

```bash
npm install
cp .env.example .env      # rồi điền GOOGLE_MAPS_API_KEY
npm run dev               # web: http://localhost:5173  (API: 8787)
```

Chưa có key thì cứ để trống `GOOGLE_MAPS_API_KEY`: app chạy bằng **dữ liệu mẫu** để thử giao diện, không tốn tiền.

Chạy bản production (một server phục vụ cả web và API):

```bash
npm run build
npm start                 # http://localhost:8787
```

Định vị trên điện thoại chỉ hoạt động qua HTTPS (hoặc `localhost`).

## Lấy API key

1. Vào [Google Cloud Console](https://console.cloud.google.com), tạo project, bật **Billing**.
2. Bật **Places API (New)** và **Routes API**.
3. **Credentials → Create credentials → API key**.
4. Giới hạn key: **API restrictions** chỉ chọn 2 API trên. Key nằm ở server nên không cần giới hạn theo referrer, có thể giới hạn theo IP của server.
5. Đặt **Budgets & alerts** để không bị bất ngờ về chi phí.

**Không commit file `.env`** (đã có trong `.gitignore`).

## Cấu trúc

| Đường dẫn | Nội dung |
| --- | --- |
| `server/index.js` | Server Express: `/api/places`, `/api/route`, cache 5 phút, phục vụ `dist/` |
| `server/google.js` | Gọi Places API (New) và Routes API với field mask tối thiểu |
| `server/mock.js` | Dữ liệu mẫu khi chưa có key |
| `src/App.jsx` | Giao diện: vị trí, danh sách quán, chi tiết và chỉ đường |
| `src/MapView.jsx` | Bản đồ Leaflet, marker, đường đi |
| `src/polyline.js`, `src/geo.js` | Giải mã polyline, tính khoảng cách, định dạng, link Google Maps |
| `test/` | Test (`npm test`) |

## API nội bộ

- `GET /api/places?lat=10.77&lng=106.70&radius=1500` trả về `{ places: [{ id, name, address, lat, lng, rating, ratingCount, openNow }] }`
- `POST /api/route` với body `{ from: {lat,lng}, to: {lat,lng}, mode: "TWO_WHEELER" | "DRIVE" | "WALK" }` trả về `{ distanceMeters, durationSeconds, polyline }`

## Lưu ý

- Ảnh bản đồ của OpenStreetMap chỉ hợp cho thử nghiệm. Khi có nhiều người dùng, hãy chuyển sang nhà cung cấp bản đồ trả phí (Google Maps JavaScript API, Goong, Vietmap, MapTiler...).
- Trường `rating` và `openNow` thuộc nhóm giá cao hơn của Places API. Bỏ chúng khỏi `PLACE_FIELDS` trong `server/google.js` nếu muốn tiết kiệm.
