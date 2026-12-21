const stationKeys = ["station_name","stationName","station","name","station_code","stationCode","code"];
const arrivalKeys = ["arrival","arrival_time","arrivalTime","scheduled_arrival","sta"];
const departureKeys = ["departure","departure_time","departureTime","scheduled_departure","std"];

function first(obj, keys) {
  for (const key of keys) if (obj?.[key] !== undefined && obj?.[key] !== null && obj[key] !== "") return obj[key];
  return null;
}
export function normalizeStops(data) {
  const candidates = [];
  const seenArrays = new Set();
  const walk = (value, depth = 0) => {
    if (!value || depth > 9) return;
    if (Array.isArray(value)) {
      const valid = value.filter(item => item && typeof item === "object" && first(item, stationKeys));
      if (valid.length > candidates.length) candidates.splice(0, candidates.length, ...valid);
      value.forEach(item => { if (item && typeof item === "object") walk(item, depth + 1); });
    } else if (typeof value === "object") {
      Object.values(value).forEach(v => { if (v && typeof v === "object") walk(v, depth + 1); });
    }
  };
  walk(data);
  return candidates.map((s, i) => ({
    index: i + 1,
    name: String(first(s, stationKeys) ?? "Station"),
    code: s.station_code || s.stationCode || s.code || "",
    arrival: first(s, arrivalKeys) ?? "--",
    departure: first(s, departureKeys) ?? "--",
    halt: s.halt || s.halt_time || s.haltTime || "--",
    day: s.day || s.day_count || s.dayCount || "",
    distance: s.distance || s.distance_km || s.distanceKm || ""
  }));
}
