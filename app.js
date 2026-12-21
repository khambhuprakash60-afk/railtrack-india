import { api } from "./api.js";
import { normalizeTrains } from "./search.js";
import { normalizeStops } from "./schedule.js";
import { normalizeLive } from "./live-status.js";
import { showRouteMap } from "./map.js";
import { setLanguage } from "./language.js";

const $ = id => document.getElementById(id);
const state = { selectedTrain: null, searchToken: 0, scheduleToken: 0 };
const today = new Date();
const localDate = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
$("year").textContent = today.getFullYear();
$("liveDate").value = localDate;
$("exceptionDate").value = localDate;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function setMessage(id, text, kind = "") {
  const el = $(id); el.textContent = text; el.className = `message ${kind}`;
}
function showOutput(id, html) { $(id).innerHTML = html; }
function busy(button, on, label) {
  button.disabled = on;
  if (on) { button.dataset.original = button.textContent; button.textContent = label || "Loading…"; }
  else if (button.dataset.original) { button.textContent = button.dataset.original; delete button.dataset.original; }
}
function kv(label, value) {
  return `<div class="kv"><small>${escapeHTML(label)}</small><b>${escapeHTML(value)}</b></div>`;
}
function selectTrain(train) {
  state.selectedTrain = train;
  $("selectedTrainTag").textContent = `${train.number}`;
  $("trainDetails").scrollIntoView({ behavior: "smooth", block: "start" });
  loadSchedule(train);
}
async function loadSchedule(train) {
  const token = ++state.scheduleToken;
  showOutput("information", `<p class="muted">Loading schedule for ${escapeHTML(train.name)}…</p>`);
  try {
    const data = await api.schedule(train.number);
    if (token !== state.scheduleToken) return;
    const stops = normalizeStops(data);
    let html = `<div class="info-head"><h3>${escapeHTML(train.name)} (${escapeHTML(train.number)})</h3><span class="status-chip">SCHEDULE RESPONSE RECEIVED</span></div>`;
    if (!stops.length) {
      html += `<p class="muted" style="margin-top:12px">The provider responded, but the station list format was not recognized. Raw response is available in the browser console for diagnostics.</p>`;
      console.info("RailTrack schedule response:", data);
    } else {
      html += `<p class="muted" style="margin-top:8px">${stops.length} route stops identified</p><div class="stop-list">`;
      html += stops.map(s => `<div class="stop"><span class="stop-index">${s.index}</span><div><b>${escapeHTML(s.name)}</b><small>${s.code ? "Code: "+escapeHTML(s.code)+" • " : ""}${s.distance ? "Distance: "+escapeHTML(s.distance)+" km • " : ""}${s.day ? "Day: "+escapeHTML(s.day) : ""}</small></div><div class="stop-time">Arr: ${escapeHTML(s.arrival)}<br>Dep: ${escapeHTML(s.departure)}</div></div>`).join("");
      html += "</div>";
    }
    showOutput("information", html);
  } catch (error) {
    if (token !== state.scheduleToken) return;
    showOutput("information", `<p class="muted">${escapeHTML(error.message)}</p>`);
  }
}

$("trainSearchForm").addEventListener("submit", async event => {
  event.preventDefault();
  const query = $("trainInput").value.trim();
  if (!query) return;
  const token = ++state.searchToken;
  const btn = $("searchButton");
  busy(btn, true, "Searching…");
  setMessage("searchMessage", "Searching train database…");
  showOutput("results", "");
  try {
    const data = await api.searchTrains(query);
    if (token !== state.searchToken) return;
    let trains = normalizeTrains(data);
    const q = query.toLowerCase();
    trains = trains.filter(t => /^\d+$/.test(query) ? t.number === query : t.name.toLowerCase().includes(q) || t.number.includes(q));
    if (!trains.length) {
      showOutput("results", `<div class="empty-state"><span>🔎</span><p>No matching trains found. Check the spelling or try a train number.</p></div>`);
      setMessage("searchMessage", "No matching trains found.");
      return;
    }
    showOutput("results", trains.slice(0, 40).map(t =>
      `<button class="result-item" type="button" data-number="${escapeHTML(t.number)}" data-name="${escapeHTML(t.name)}"><span><b>${escapeHTML(t.name)}</b><small>Train number: ${escapeHTML(t.number)}</small></span><span class="result-arrow">›</span></button>`
    ).join(""));
    setMessage("searchMessage", `${trains.length} train(s) found. Select one to load its schedule.`, "success");
    $("results").querySelectorAll(".result-item").forEach(button => button.addEventListener("click", () =>
      selectTrain({ number: button.dataset.number, name: button.dataset.name })));
  } catch (error) {
    if (token === state.searchToken) {
      showOutput("results", `<div class="empty-state"><span>⚠️</span><p>${escapeHTML(error.message)}</p></div>`);
      setMessage("searchMessage", error.message, "error");
    }
  } finally { if (token === state.searchToken) busy(btn, false); }
});

$("clearButton").addEventListener("click", () => {
  state.searchToken++; state.scheduleToken++; state.selectedTrain = null;
  $("trainInput").value = ""; $("selectedTrainTag").textContent = "NO TRAIN SELECTED";
  showOutput("results", `<div class="empty-state"><span>🚉</span><p>Enter a train number or name to get started.</p></div>`);
  showOutput("information", `<div class="empty-state"><span>🛤️</span><p>Select a train from search results to view its information.</p></div>`);
  setMessage("searchMessage", "");
});

$("liveButton").addEventListener("click", async () => {
  const train = state.selectedTrain;
  if (!train) { showOutput("liveResult", `<p class="muted">Search for and select a train first.</p>`); return; }
  const btn = $("liveButton"); busy(btn, true, "Checking…");
  showOutput("liveResult", `<p class="muted">Requesting live running information…</p>`);
  try {
    const data = await api.liveStatus(train.number, $("liveDate").value || localDate);
    const live = normalizeLive(data);
    const coords = Number.isFinite(live.latitude) && Number.isFinite(live.longitude) ? `${live.latitude}, ${live.longitude}` : "Not supplied";
    showOutput("liveResult", `<h3 class="output-title">${escapeHTML(train.name)} (${escapeHTML(train.number)})</h3><div class="kv-list">
      ${kv("Running status", live.state)}${kv("Current station", live.current)}${kv("Next station", live.next)}
      ${kv("Delay", live.delay)}${kv("Expected arrival", live.expected)}${kv("Coordinates", coords)}
      </div><p class="muted" style="margin-top:10px">Live data can be delayed or unavailable. Check the journey date carefully.</p>`);
    console.info("RailTrack live response:", data);
  } catch (error) { showOutput("liveResult", `<p class="muted">${escapeHTML(error.message)}</p>`); }
  finally { busy(btn, false); }
});

$("stationButton").addEventListener("click", async () => {
  const station = $("stationInput").value.trim();
  if (!station) { showOutput("stationResult", `<p class="muted">Enter a station code or name.</p>`); return; }
  const btn = $("stationButton"); busy(btn, true, "Loading…");
  showOutput("stationResult", `<p class="muted">Loading station movements…</p>`);
  try {
    const data = await api.stationLive(station, Number($("stationHours").value));
    const root = data?.data || data?.result || data;
    const rows = Array.isArray(root) ? root : Object.values(root || {}).find(Array.isArray) || [];
    if (!rows.length) {
      showOutput("stationResult", `<p class="muted">The provider responded, but no station movement list was identified. See console for the response format.</p>`);
      console.info("RailTrack station response:", data);
    } else {
      showOutput("stationResult", `<h3 class="output-title">Station movements: ${rows.length}</h3>` + rows.slice(0,60).map((r,i) => {
        const name = r.train_name || r.trainName || r.name || "Train";
        const number = r.train_number || r.trainNo || r.number || "—";
        const time = r.expected_arrival || r.arrival || r.eta || r.departure || "—";
        const platform = r.platform || r.platform_number || "—";
        return `<div class="data-row"><b>${i+1}. ${escapeHTML(name)} (${escapeHTML(number)})</b><br>Expected: ${escapeHTML(time)} • Platform: ${escapeHTML(platform)}</div>`;
      }).join(""));
    }
  } catch (error) { showOutput("stationResult", `<p class="muted">${escapeHTML(error.message)}</p>`); }
  finally { busy(btn, false); }
});

$("exceptionsButton").addEventListener("click", async () => {
  const btn = $("exceptionsButton"); busy(btn, true, "Loading…");
  showOutput("exceptionsResult", `<p class="muted">Loading service updates…</p>`);
  try {
    const data = await api.exceptions($("exceptionDate").value || localDate, $("exceptionType").value);
    const root = data?.data || data?.result || data;
    const trains = root?.trains || root?.items || (Array.isArray(root) ? root : []);
    const summary = root?.summary || {};
    let html = `<h3 class="output-title">Service updates: ${trains.length}</h3>`;
    if (Object.keys(summary).length) html += `<div class="kv-list">${Object.entries(summary).slice(0,6).map(([k,v]) => kv(k.replace(/([A-Z])/g," $1"),v)).join("")}</div>`;
    html += trains.length ? trains.slice(0,50).map((t,i) => `<div class="data-row"><b>${i+1}. ${escapeHTML(t.train_name || t.name || "Train")} (${escapeHTML(t.train_number || t.train_no || t.number || "—")})</b><br>${escapeHTML(t.type || t.status || t.exception_type || "Service update")} ${t.reason ? "• "+escapeHTML(t.reason) : ""}</div>`).join("") : `<p class="muted">No matching updates were returned for this filter, or the response format was not recognized.</p>`;
    showOutput("exceptionsResult", html);
    console.info("RailTrack exceptions response:", data);
  } catch (error) { showOutput("exceptionsResult", `<p class="muted">${escapeHTML(error.message)}</p>`); }
  finally { busy(btn, false); }
});

$("mapPanel").addEventListener("mouseenter", () => {});
document.querySelectorAll(".tool-card").forEach(card => card.addEventListener("click", () => {
  const target = ({ live:"livePanel", map:"mapPanel", station:"stationPanel", exceptions:"exceptionsPanel" })[card.dataset.action];
  $(target).scrollIntoView({ behavior: "smooth", block: "start" });
}));
$("mapPanel").querySelector(".section-heading").insertAdjacentHTML("beforeend", `<button class="btn btn-primary" id="loadMapButton" type="button">Load Route</button>`);
$("loadMapButton").addEventListener("click", async () => {
  const train = state.selectedTrain;
  if (!train) { setMessage("mapMessage", "Search for and select a train first.", "error"); return; }
  const btn = $("loadMapButton"); busy(btn, true, "Loading…");
  setMessage("mapMessage", "Loading route geometry…");
  try {
    const data = await api.trainRoute(train.number);
    showRouteMap(data, $("routeMap"));
    setMessage("mapMessage", "Route map loaded. Map tiles require an internet connection.", "success");
  } catch (error) { setMessage("mapMessage", error.message, "error"); }
  finally { busy(btn, false); }
});

$("languageSelect").addEventListener("change", e => setLanguage(e.target.value));
const savedLanguage = localStorage.getItem("railtrack-language") || "en";
$("languageSelect").value = savedLanguage;
setLanguage(savedLanguage);

// Health check is deliberately a single startup request; no background polling.
api.health().then(() => setMessage("searchMessage", "Data service is reachable.", "success"))
  .catch(() => setMessage("searchMessage", "Data service health check unavailable. You can still try a search.", "error"));
