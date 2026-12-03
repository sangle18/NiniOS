import { test } from "node:test";
import assert from "node:assert/strict";
import { decodePolyline, encodePolyline } from "../src/polyline.js";
import { distanceMeters, formatDistance, formatDuration, googleMapsDirectionsUrl } from "../src/geo.js";

test("giải mã ví dụ chuẩn của Google", () => {
  assert.deepEqual(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@"), [
    [38.5, -120.2],
    [40.7, -120.95],
    [43.252, -126.453],
  ]);
});

test("mã hóa rồi giải mã giữ nguyên tọa độ", () => {
  const pts = [[10.7725, 106.698], [10.7801, 106.6992], [10.7612, 106.6801]];
  assert.deepEqual(decodePolyline(encodePolyline(pts)), pts);
});

test("khoảng cách và định dạng", () => {
  const d = distanceMeters({ lat: 10.7725, lng: 106.698 }, { lat: 10.7825, lng: 106.698 });
  assert.ok(Math.abs(d - 1112) < 5, `d=${d}`);
  assert.equal(formatDistance(450), "450 m");
  assert.equal(formatDistance(1530), "1,5 km");
  assert.equal(formatDuration(30), "1 phút");
  assert.equal(formatDuration(3900), "1 giờ 5 phút");
});

test("link Google Maps dùng travelmode đúng", () => {
  const url = googleMapsDirectionsUrl({ id: "abc", lat: 10.1, lng: 106.2 }, "TWO_WHEELER");
  assert.match(url, /travelmode=two-wheeler/);
  assert.match(url, /destination_place_id=abc/);
});
