import { API_BASE, REQUEST_TIMEOUT_MS } from "./config.js";

async function request(path, { method = "GET", params, body, signal } = {}) {
  const url = new URL(API_BASE + path);
  if (params) Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener("abort", abortFromCaller, { once: true });

  try {
    const response = await fetch(url, {
      method,
      headers: { Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal
    });
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : {}; }
    catch { throw new Error("The data provider returned an unreadable response."); }
    if (!response.ok) {
      const detail = data?.error || data?.message || `HTTP ${response.status}`;
      throw new Error(String(detail));
    }
    if (data?.success === false) throw new Error(data.message || data.error || "The provider reported an error.");
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("Request timed out or was cancelled. Please try again.");
    if (error instanceof TypeError) throw new Error("Network error. Check your internet connection or try again later.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  }
}

export const api = {
  health: () => request("/api/health"),
  searchTrains: q => request("/api/v1/search/train", { params: { q } }),
  searchStations: q => request("/api/v1/search/station", { params: { q } }),
  schedule: train => request("/api/v1/train/schedule", { method: "POST", body: { train } }),
  liveStatus: (train_number, date) => request("/api/v1/train/live/status", { method: "POST", body: { train_number, date } }),
  stationLive: (station, hrs = 3) => request("/api/v1/station/live", { method: "POST", body: { station, hrs } }),
  exceptions: (date, type, page = 1) => request("/api/v1/live/exceptions", { params: { date, type, page, limit: 50 } }),
  trainRoute: train => request(`/api/v1/train/${encodeURIComponent(train)}/route`)
};
