let mapInstance;
let routeLayer;

function findGeoJSON(value) {
  if (!value || typeof value !== "object") return null;
  if (value.type === "FeatureCollection" || value.type === "Feature") return value;
  if (value.data && typeof value.data === "object") return findGeoJSON(value.data);
  if (value.route && typeof value.route === "object") return findGeoJSON(value.route);
  return null;
}

export function showRouteMap(payload, container) {
  const geo = findGeoJSON(payload);
  if (!geo) throw new Error("The route response did not contain GeoJSON geometry.");
  if (typeof L === "undefined") throw new Error("Map library could not be loaded. Check your internet connection.");

  if (!mapInstance) {
    container.innerHTML = "";
    mapInstance = L.map(container, { scrollWheelZoom: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapInstance);
  }
  if (routeLayer) routeLayer.remove();
  routeLayer = L.geoJSON(geo, {
    style: () => ({ color: "#0b9f78", weight: 5, opacity: .9 }),
    pointToLayer: (feature, latlng) => L.circleMarker(latlng, {
      radius: 5, color: "#071426", weight: 2, fillColor: "#43d9a3", fillOpacity: 1
    }),
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const label = p.station_name || p.name || p.station || p.code;
      if (label) layer.bindPopup(String(label));
    }
  }).addTo(mapInstance);
  const bounds = routeLayer.getBounds();
  if (bounds.isValid()) mapInstance.fitBounds(bounds, { padding: [20, 20] });
  setTimeout(() => mapInstance.invalidateSize(), 100);
}
