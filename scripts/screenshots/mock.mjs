// Mock ESPHome devices for the screenshots and the tests: fictional devices in a fictional home, on a fixed clock (NOW),
// with their config entries and 24 hours of history.
export const NOW = Date.parse("2026-06-12T08:00:00+02:00");
const MIN = 60000;
const iso = (minAgo) => new Date(NOW - minAgo * MIN).toISOString();
const NEW = "2026.6.0";

const AREAS = { cellar: "Cellar", kitchen: "Kitchen", living: "Living room", office: "Office", hall: "Hallway", bedroom: "Bedroom", attic: "Attic", garden: "Garden", garage: "Garage", street: "Street" };

// [id, name, area, board, signal (dBm), uptime (days), ESPHome version, own entities [domain, suffix, state, class, unit]]
const DEVICES = [
  ["cellar", "Cellar sensor", "cellar", "ESP32", -71, 12, NEW, [["sensor", "temperature", "14.2", "temperature", "°C"], ["sensor", "humidity", "71", "humidity", "%"]]],
  ["meter", "Water meter", "garage", "ESP8266", -79, 9, NEW, [["sensor", "water", "412.6", "water", "m³"]]],
  ["desk", "Desk plug", "office", "ESP8266", -58, 41, "2026.4.0", [["switch", "relay", "on", "outlet"], ["sensor", "power", "46", "power", "W"]]],
  ["gate", "Gate", "garden", "ESP32", -66, 63, "2026.3.2", [["cover", "gate", "closed", "gate"]]],
  ["weather", "Weather station", "garden", "ESP32-C3", -63, 20, "2026.5.1", [["sensor", "wind", "11", "wind_speed", "km/h"], ["sensor", "temperature", "19.8", "temperature", "°C"]]],
  ["strip", "LED strip", "living", "ESP32", -52, 12, NEW, [["light", "strip", "on"]]],
  ["proxy", "Bluetooth proxy", "hall", "ESP32-C3", -55, 12, NEW, []],
  ["co2", "CO₂ sensor", "office", "ESP32-S3", -57, 9, NEW, [["sensor", "co2", "612", "carbon_dioxide", "ppm"]]],
  ["mailbox", "Mailbox", "street", "ESP32-C6", -66, null, NEW, [["binary_sensor", "mailbox_flap", "off", "opening"]]],
  ["blinds", "Roller blind", "bedroom", "ESP32", -64, 30, NEW, [["cover", "blind", "open", "shutter"]]],
  ["fan", "Attic fan", "attic", "ESP32", -65, 44, NEW, [["fan", "attic", "on"]]],
  ["watering", "Watering", "garden", "ESP32", -67, 5, NEW, [["switch", "irrigation_beds", "off", "switch"]]],
  ["garage", "Garage door", "garage", "ESP32", -59, 21, NEW, [["cover", "garage", "closed", "garage"]]],
  ["buttons", "Wall buttons", "kitchen", "ESP32-S3", -54, 12, NEW, [["event", "wall_buttons", "unknown", "button"]]],
];

// `state`: "issues" (a device offline, a weak signal, three updates), "updating" (the same, two updates running and one
// done), "healthy" (nothing to say). `progress`: one device alone updating, with its percentage.
export const mockHass = ({ dark = false, state = "issues", progress = null, calls = [] } = {}) => {
  const states = {};
  const entities = {};
  const devices = {};
  const healthy = state === "healthy";
  const offlineFor = 192;
  for (const [id, name, area, model, dbm, days, version, own] of DEVICES) {
    const off = id === "cellar" && !healthy;
    const signal = healthy && id === "meter" ? -68 : dbm;
    const outdated = version !== NEW && !healthy;
    devices[id] = {
      id, name, name_by_user: null, area_id: area, model, manufacturer: "espressif", sw_version: outdated ? version : NEW, identifiers: [], connections: [["mac", `02:00:00:00:00:${id.length}`]],
      config_entries: [`entry_${id}`], via_device_id: null, disabled_by: null, configuration_url: id === "strip" ? "http://192.0.2.31:80" : null,
    };
    const add = (domain, suffix, value, device_class, unit, extra = {}) => {
      const entity_id = `${domain}.${id}_${suffix}`;
      const attributes = { friendly_name: `${name} ${suffix}`, ...(device_class ? { device_class } : {}), ...(unit ? { unit_of_measurement: unit } : {}), ...(extra.attributes || {}) };
      const ago = off ? offlineFor : 4;
      states[entity_id] = { entity_id, state: off ? "unavailable" : value, attributes, last_changed: iso(ago), last_updated: iso(ago) };
      entities[entity_id] = { entity_id, device_id: id, platform: "esphome", labels: [], ...(extra.category ? { entity_category: extra.category } : {}) };
    };
    for (const e of own) add(...e);
    add("sensor", "wifi_signal", String(signal), "signal_strength", "dBm", { category: "diagnostic" });
    if (days !== null) add("sensor", "uptime", String(days * 86400), "duration", "s", { category: "diagnostic" });
    if (id !== "mailbox") add("button", "restart", "unknown", "restart", null, { category: "config" });
    const running = (state === "updating" && (id === "gate" || id === "weather")) || (progress !== null && id === "gate");
    const done = !outdated || (state === "updating" && id === "desk") || (progress !== null && id !== "gate");
    add("update", "firmware", done ? "off" : "on", "firmware", null, {
      category: "config",
      attributes: {
        title: "ESPHome", installed_version: done ? NEW : version, latest_version: NEW, supported_features: 1,
        in_progress: running, update_percentage: progress !== null && running ? progress : null,
      },
    });
  }
  // A device of another integration, left out of the cards.
  devices.router = { id: "router", name: "Router", config_entries: ["other"], via_device_id: null };
  entities["sensor.router_signal"] = { entity_id: "sensor.router_signal", device_id: "router", platform: "other" };

  const point = (minAgo, s) => ({ s, lu: (NOW - minAgo * MIN) / 1000 });
  const history = (entity_id) => {
    if (entity_id.includes("wifi_signal")) {
      const last = Number(states[entity_id].state);
      const base = Number.isFinite(last) ? last : -70;
      const drift = entity_id.includes("meter") && !healthy ? 13 : 1.5;
      return Array.from({ length: 49 }, (_, i) => point((48 - i) * 30, String(Math.round(base + (drift * (48 - i)) / 48 + (i === 48 ? 0 : 1.6 * Math.sin(i * 1.7))))));
    }
    if (entity_id.startsWith("sensor.cellar")) return [point(24 * 60, "14.4"), point(930, "unavailable"), point(880, "14.3"), point(offlineFor, "unavailable")];
    return [point(24 * 60, states[entity_id]?.state ?? "on")];
  };
  return {
    language: "en",
    locale: { language: "en", number_format: "language", time_format: "24" },
    themes: { darkMode: dark },
    user: { is_admin: true, name: "Admin" },
    config: { components: ["esphome"], time_zone: "Europe/Paris" },
    states,
    entities,
    devices,
    areas: Object.fromEntries(Object.entries(AREAS).map(([area_id, name]) => [area_id, { area_id, name }])),
    calls,
    callService: async (...args) => {
      calls.push(args);
    },
    callWS: async (msg) => {
      if (msg.type === "config_entries/get") return DEVICES.map(([id]) => ({ entry_id: `entry_${id}`, domain: "esphome", state: "loaded" }));
      if (msg.type === "history/history_during_period") return Object.fromEntries(msg.entity_ids.map((id) => [id, history(id)]));
      throw { code: "unknown_command", message: `${msg.type} unknown` };
    },
  };
};

// The card's hass a moment before `updating`: the desk plug still updating, so that the card has seen it finish.
export const mockBefore = (opts) => {
  const hass = mockHass(opts);
  if (opts?.state === "updating") {
    const u = hass.states["update.desk_firmware"];
    hass.states["update.desk_firmware"] = { ...u, state: "on", attributes: { ...u.attributes, in_progress: true } };
  }
  return hass;
};
