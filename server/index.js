import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { computeRoute, searchNearbyRestaurants, TRAVEL_MODES } from "./google.js";
import { mockRestaurants, mockRoute } from "./mock.js";

const API_KEY = process.env.GOOGLE_MAPS_API_KEY?.trim() || "";
const MOCK = !API_KEY;
const PORT = Number(process.env.PORT) || 8787;

const app = express();
app.use(express.json({ limit: "10kb" }));

// --- Kiểm tra đầu vào ---------------------------------------------------
function toLatLng(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  if (!Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) {
    return null;
  }
  return { lat: la, lng: ln };
}

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

// --- Cache đơn giản để tránh gọi Google lặp lại ----------------------------
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map();

function cached(key, fn) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = fn();
  cache.set(key, { value, expires: Date.now() + CACHE_TTL_MS });
  value.catch(() => cache.delete(key)); // không cache lỗi
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return value;
}

// --- API ------------------------------------------------------------------
app.get("/api/config", (_req, res) => {
  res.json({ mock: MOCK });
});

app.get("/api/places", async (req, res, next) => {
  const center = toLatLng(req.query.lat, req.query.lng);
  if (!center) return badRequest(res, "lat/lng không hợp lệ");
  const radius = Math.min(Math.max(Number(req.query.radius) || 1500, 100), 5000);

  try {
    if (MOCK) return res.json({ places: mockRestaurants({ ...center, radius }), mock: true });
    // Làm tròn tọa độ ~100 m để người dùng đứng gần nhau dùng chung cache.
    const key = `places:${center.lat.toFixed(3)},${center.lng.toFixed(3)},${radius}`;
    const places = await cached(key, () => searchNearbyRestaurants(API_KEY, { ...center, radius }));
    res.json({ places, mock: false });
  } catch (err) {
    next(err);
  }
});

app.post("/api/route", async (req, res, next) => {
  const from = toLatLng(req.body?.from?.lat, req.body?.from?.lng);
  const to = toLatLng(req.body?.to?.lat, req.body?.to?.lng);
  const mode = req.body?.mode || "TWO_WHEELER";
  if (!from || !to) return badRequest(res, "Điểm đi hoặc điểm đến không hợp lệ");
  if (!TRAVEL_MODES.includes(mode)) return badRequest(res, "Phương tiện không hợp lệ");

  try {
    if (MOCK) return res.json({ ...mockRoute({ from, to, mode }), mock: true });
    res.json({ ...(await computeRoute(API_KEY, { from, to, mode })), mock: false });
  } catch (err) {
    next(err);
  }
});

app.use("/api", (_req, res) => res.status(404).json({ error: "Không tìm thấy API" }));

// --- Phục vụ bản build của frontend (npm run build && npm start) ----------
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error("[api]", err.message);
  const status = err.status >= 400 && err.status < 600 ? err.status : 500;
  // Không trả chi tiết lỗi của Google ra ngoài khi là lỗi xác thực key.
  const message = status === 403 || status === 401 ? "API key không hợp lệ hoặc chưa bật API" : err.message;
  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  console.log(`API chạy tại http://localhost:${PORT}`);
  if (MOCK) console.log("Chưa có GOOGLE_MAPS_API_KEY → đang dùng DỮ LIỆU MẪU.");
});
