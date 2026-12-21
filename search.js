export function normalizeTrains(data) {
  const rows = [];
  const seen = new Set();
  const add = (number, name) => {
    const n = String(number ?? "").trim();
    const nm = String(name ?? "").trim();
    if (/^\d{5}$/.test(n) && nm && !seen.has(n)) {
      seen.add(n); rows.push({ number: n, name: nm });
    }
  };
  const walk = (value, depth = 0) => {
    if (depth > 7 || value == null) return;
    if (Array.isArray(value)) {
      value.forEach(item => {
        if (item && typeof item === "object") {
          add(item.number || item.train_number || item.trainNo, item.name || item.train_name || item.trainName);
          walk(item, depth + 1);
        }
      });
      return;
    }
    if (typeof value === "object") {
      Object.entries(value).forEach(([key, child]) => {
        if (/^\d{5}$/.test(key) && typeof child === "string") add(key, child);
        else if (child && typeof child === "object") walk(child, depth + 1);
      });
    }
  };
  walk(data);
  return rows;
}
