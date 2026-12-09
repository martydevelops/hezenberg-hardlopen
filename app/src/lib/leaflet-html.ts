// Builds the HTML page loaded into a WebView to render a Leaflet map.
// Offline-first: Leaflet's JS and CSS are bundled verbatim at build time
// (see leaflet-source.ts) and inlined directly into this page, so the map
// *library* needs zero network to load — no CDN dependency, works in
// airplane mode or a dead signal. The one thing that still needs the
// network is the raster TILE IMAGES from OpenStreetMap's tile servers (same
// as any map app — react-native-maps would fetch Google/Apple tiles
// instead); Leaflet degrades gracefully when those can't load (grey squares
// where a tile would be), so the route/circle itself still renders fully
// offline, just without a basemap underneath. No route or session data is
// ever sent anywhere — the only outbound requests are plain
// /{z}/{x}/{y}.png tile fetches with no session content in them.
import { LEAFLET_JS, LEAFLET_CSS } from "./leaflet-source";
export interface LeafletPoint {
  lat: number;
  lng: number;
}

export interface LeafletCircle {
  center: LeafletPoint;
  radiusM: number;
  label?: string;
}

export function buildLeafletHtml(opts: {
  points: LeafletPoint[];
  circle?: LeafletCircle;
  center?: LeafletPoint;
  zoom?: number;
}): string {
  const pointsJson = JSON.stringify(opts.points);
  const circleJson = JSON.stringify(opts.circle ?? null);
  const centerJson = JSON.stringify(
    opts.center ?? opts.points[0] ?? { lat: 52.33, lng: 5.96 } // Hattem, NL — sane default only
  );
  const zoom = opts.zoom ?? 15;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <style>${LEAFLET_CSS}</style>
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; background: #eff6f5; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>${LEAFLET_JS}</script>
  <script>
    var points = ${pointsJson};
    var circle = ${circleJson};
    var center = ${centerJson};

    var map = L.map('map', { zoomControl: false, attributionControl: true }).setView([center.lat, center.lng], ${zoom});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap-bijdragers',
      maxZoom: 19
    }).addTo(map);

    if (points.length > 1) {
      var latlngs = points.map(function (p) { return [p.lat, p.lng]; });
      var line = L.polyline(latlngs, { color: '#3e8c7e', weight: 4 }).addTo(map);
      L.circleMarker(latlngs[0], { radius: 6, color: '#00873a', fillColor: '#00873a', fillOpacity: 1 }).addTo(map);
      L.circleMarker(latlngs[latlngs.length - 1], { radius: 6, color: '#7a8a1a', fillColor: '#7a8a1a', fillOpacity: 1 }).addTo(map);
      map.fitBounds(line.getBounds(), { padding: [24, 24] });
    } else if (points.length === 1) {
      L.circleMarker([points[0].lat, points[0].lng], { radius: 6, color: '#00873a', fillColor: '#00873a', fillOpacity: 1 }).addTo(map);
    }

    if (circle) {
      L.circle([circle.center.lat, circle.center.lng], {
        radius: circle.radiusM,
        color: '#00873a',
        fillColor: '#00873a',
        fillOpacity: 0.12,
        weight: 2
      }).addTo(map);
      L.circleMarker([circle.center.lat, circle.center.lng], { radius: 6, color: '#00873a', fillColor: '#00873a', fillOpacity: 1 }).addTo(map);
      if (points.length === 0) {
        map.setView([circle.center.lat, circle.center.lng], ${zoom});
      }
    }
  </script>
</body>
</html>`;
}
