// ---------------------------------------------------------------------------
// The ESPHome devices: found in the device registry, their state read from their own entities
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { DAY, historyOf, HOUR, store, trackJobs } from "./esphome-store.js";
import { num } from "./helpers.js";

export const WEAK_SIGNAL = -75;
export const SILENT_HOURS = 24;
// Update entity feature bit: an update can be installed from Home Assistant.
export const CAN_INSTALL = 1;
// A device restarting at the end of its update loses its update entity for a moment: still updating for 5 minutes.
export const RESTART_GRACE = 5 * 60000;

export const domainOf = (id) => id.split(".")[0];
export const nameOf = (device) => device.name_by_user || device.name || device.id;
export const areaOf = (hass, device) => hass.areas?.[device.area_id]?.name || "";

let espCache = { devices: null, entities: null, entries: null, list: [] };
// Every ESPHome device with its entities; the entities of a sub-device go to the board it hangs on.
export const esphomeDevices = (hass) => {
  const { devices = {}, entities = {} } = hass;
  if (espCache.devices === devices && espCache.entities === entities && espCache.entries === store.entries) return espCache.list;
  const byDevice = new Map();
  for (const e of Object.values(entities)) {
    if (e.platform !== "esphome" || !e.device_id) continue;
    if (!byDevice.has(e.device_id)) byDevice.set(e.device_id, []);
    byDevice.get(e.device_id).push(e);
  }
  const isEsp = (d) => !!d && !d.disabled_by && (byDevice.has(d.id) || (d.config_entries || []).some((id) => store.entries?.has(id)));
  const boards = new Map();
  for (const d of Object.values(devices)) {
    if (!isEsp(d)) continue;
    const parent = d.via_device_id && devices[d.via_device_id];
    const board = isEsp(parent) ? parent : d;
    if (!boards.has(board.id)) boards.set(board.id, { id: board.id, device: board, entities: [] });
    boards.get(board.id).entities.push(...(byDevice.get(d.id) || []));
  }
  espCache = { devices, entities, entries: store.entries, list: [...boards.values()] };
  return espCache.list;
};

const matches = (list, d) => {
  const names = [d.id, d.device.name_by_user, d.device.name].filter(Boolean).map((x) => String(x).toLowerCase());
  return (Array.isArray(list) ? list : []).some((x) => names.includes(String(x).trim().toLowerCase()));
};

// The device's picture, from what it measures or drives: the first rule that finds an entity wins, its own entities
// before the diagnostic ones. [icon, domain, device classes, words of the entity id].
const PICTURES = [
  ["smoke", "binary_sensor", ["smoke", "carbon_monoxide"]],
  ["microphone", "assist_satellite"],
  ["garage", "cover", ["garage"]],
  ["gate", "cover", ["gate"]],
  ["blinds", "cover"],
  ["lock", "lock"],
  ["thermostat", "climate"],
  ["thermostat", "water_heater"],
  ["fan", "fan"],
  ["camera", "camera"],
  ["speaker", "media_player"],
  ["valve", "valve"],
  ["mailbox", null, null, /mailbox|letterbox|boite_aux_lettres/],
  ["sprout", null, null, /irrigation|sprinkler|arrosage|soil/],
  ["weather", "sensor", ["wind_speed", "precipitation", "precipitation_intensity", "wind_direction"]],
  ["co2", "sensor", ["carbon_dioxide"]],
  ["air", "sensor", ["pm25", "pm10", "pm1", "volatile_organic_compounds", "aqi"]],
  ["water", "sensor", ["water", "volume_flow_rate"]],
  ["gas", "sensor", ["gas"]],
  ["ledstrip", "light", null, /strip|led|ruban/],
  ["light", "light"],
  ["plug", "switch", ["outlet"]],
  ["plug", "switch", null, /plug|socket|outlet|prise/],
  ["motion", "binary_sensor", ["motion", "occupancy", "presence", "moving"]],
  ["door", "binary_sensor", ["door", "garage_door", "opening"]],
  ["window", "binary_sensor", ["window"]],
  ["water", "binary_sensor", ["moisture"]],
  ["sprout", "sensor", ["moisture"]],
  ["power", "sensor", ["power", "energy"]],
  ["thermometer", "sensor", ["temperature", "humidity"]],
  ["remote", "infrared"],
  ["plug", "switch"],
  ["tap", "event"],
  ["tap", "binary_sensor"],
];
export const pictureOf = (hass, d) => {
  const own = d.entities.filter((e) => !e.entity_category && domainOf(e.entity_id) !== "update");
  for (const [icon, domain, classes, words] of PICTURES) {
    const hit = own.some(
      (e) =>
        (!domain || domainOf(e.entity_id) === domain) &&
        (!classes || classes.includes(hass.states[e.entity_id]?.attributes?.device_class)) &&
        (!words || words.test(e.entity_id)),
    );
    if (hit) return ICONS[icon];
  }
  return /bluetooth|proxy|ble\b/i.test(nameOf(d.device)) ? ICONS.bluetooth : ICONS.chip;
};

// The entity that says whether the device is there: its status sensor when it has one, else any entity but the updates
// (they stay available, or not, for reasons of their own).
export const isStatus = (hass, id) => domainOf(id) === "binary_sensor" && hass.states[id]?.attributes?.device_class === "connectivity";
export const isGone = (state, status) => state === "unavailable" || (status && state === "off");

const updatesOf = (hass, d) => d.entities.filter((e) => domainOf(e.entity_id) === "update").map((e) => hass.states[e.entity_id]).filter(Boolean);

// The Wi-Fi strength: a sensor in dBm, named after the Wi-Fi first, since a board may also give the strength of the
// Bluetooth devices it hears.
const signalEntity = (hass, d) => {
  const list = d.entities.filter((e) => {
    const a = hass.states[e.entity_id]?.attributes;
    return domainOf(e.entity_id) === "sensor" && a?.device_class === "signal_strength" && a.unit_of_measurement === "dBm";
  });
  return (list.find((e) => /wi_?fi/.test(e.entity_id)) || list.find((e) => e.entity_category === "diagnostic" && !/ble|bluetooth|beacon/.test(e.entity_id)))?.entity_id ?? null;
};

const UNIT_MS = { ms: 1, s: 1000, min: 60000, h: HOUR, d: DAY };
const uptimeOf = (hass, d, now) => {
  const e = d.entities.find((x) => domainOf(x.entity_id) === "sensor" && /uptime|last_boot|boot_time/.test(x.entity_id));
  const st = e && hass.states[e.entity_id];
  if (!st || st.state === "unavailable" || st.state === "unknown") return null;
  if (st.attributes?.device_class === "timestamp") {
    const since = Date.parse(st.state);
    return Number.isFinite(since) ? Math.max(0, now - since) : null;
  }
  const v = num(st.state);
  const unit = UNIT_MS[st.attributes?.unit_of_measurement];
  return v === null || !unit ? null : v * unit;
};

const restartEntity = (hass, d) => {
  const buttons = d.entities.filter((e) => domainOf(e.entity_id) === "button" && hass.states[e.entity_id]);
  const plain = buttons.filter((e) => !/safe_mode|factory/.test(e.entity_id));
  return (plain.find((e) => hass.states[e.entity_id].attributes?.device_class === "restart") || plain.find((e) => /restart|reboot|redemarr/.test(e.entity_id)))?.entity_id ?? null;
};

const ipOf = (hass, d) => {
  const e = d.entities.find((x) => /ip_address|_ip$/.test(x.entity_id));
  const v = e && hass.states[e.entity_id]?.state;
  return v && /^[\d.]+$|:/.test(v) ? v : null;
};

// Since when an entity has been gone: the history knows it across a restart of Home Assistant, which starts the
// state's own clock again. { at, atLeast }: `atLeast` when it was already gone when the history begins.
export const goneSince = (hass, id, status, now) => {
  const own = Date.parse(hass.states[id]?.last_changed) || now;
  const points = historyOf(id);
  if (!points?.length || !isGone(points.at(-1).s, status)) return { at: own, atLeast: false };
  let i = points.length - 1;
  while (i > 0 && isGone(points[i - 1].s, status)) i--;
  if (i === 0) return own <= now - DAY ? { at: own, atLeast: false } : { at: Math.min(own, now - DAY), atLeast: true };
  return { at: Math.min(own, points[i].t), atLeast: false };
};

// The last 24 hours in 48 half-hours: "on", "off" (gone for a minute or more) or "none" (nothing recorded).
export const presenceOf = (hass, id, status, now, slots = 48) => {
  const points = historyOf(id);
  if (!points?.length) return null;
  const size = DAY / slots;
  const start = now - DAY;
  const all = [...points];
  const live = hass.states[id];
  if (live && live.state !== all.at(-1).s) all.push({ t: Math.max(all.at(-1).t, Date.parse(live.last_changed) || now), s: live.state });
  const gone = new Array(slots).fill(0);
  all.forEach((p, i) => {
    if (!isGone(p.s, status)) return;
    const from = Math.max(p.t, start);
    const to = Math.min(all[i + 1]?.t ?? now, now);
    for (let k = Math.max(0, Math.floor((from - start) / size)); k < slots && start + k * size < to; k++)
      gone[k] += Math.min(to, start + (k + 1) * size) - Math.max(from, start + k * size);
  });
  return gone.map((ms, k) => (start + (k + 1) * size <= all[0].t ? "none" : ms >= 60000 ? "off" : "on"));
};

// The curve of a signal over 24 hours: its mean over each half-hour that has a value.
export const curveOf = (id, now, slots = 48) => {
  const points = (historyOf(id) || []).map((p) => ({ t: p.t, v: num(p.s) })).filter((p) => p.v !== null);
  const buckets = new Map();
  for (const p of points) {
    const k = Math.min(slots - 1, Math.max(0, Math.floor((p.t - (now - DAY)) / (DAY / slots))));
    const b = buckets.get(k) || { sum: 0, n: 0 };
    buckets.set(k, { sum: b.sum + p.v, n: b.n + 1 });
  }
  return [...buckets].sort((a, b) => a[0] - b[0]).map(([k, b]) => ({ x: (k + 0.5) / slots, v: b.sum / b.n }));
};

export const signalBars = (dbm) => (dbm >= -60 ? 4 : dbm >= -67 ? 3 : dbm >= -75 ? 2 : 1);

// Everything the card says of a device. `status`: "offline", "silent" (a deep-sleep device without news for too long),
// "weak", "asleep", "ok", or "unknown" for a device without any entity to tell.
export const deviceInfo = (hass, d, config, now) => {
  const ids = d.entities.map((e) => e.entity_id).filter((id) => domainOf(id) !== "update" && hass.states[id]);
  const status = ids.find((id) => isStatus(hass, id));
  const probe = status || ids[0] || null;
  const gone = probe ? (status ? isGone(hass.states[status].state, true) : ids.every((id) => hass.states[id].state === "unavailable")) : false;
  const signalId = signalEntity(hass, d);
  const signal = signalId ? num(hass.states[signalId].state) : null;
  const weakAt = num(config.weak_signal) ?? WEAK_SIGNAL;
  const deepSleep = matches(config.deep_sleep, d);
  const lastNews = Math.max(0, ...ids.map((id) => Date.parse(hass.states[id].last_updated || hass.states[id].last_changed) || 0));
  const silentHours = num(config.silent_after_hours) ?? SILENT_HOURS;
  const updates = updatesOf(hass, d);
  const running = updates.find((u) => u.attributes?.in_progress);
  const available = updates.find((u) => u.state === "on");
  const install = available && ((num(available.attributes?.supported_features) ?? 0) & CAN_INSTALL) === CAN_INSTALL;

  let state = "ok";
  if (!probe) state = "unknown";
  else if (gone) state = "offline";
  else if (deepSleep && silentHours > 0 && lastNews && now - lastNews >= silentHours * HOUR) state = "silent";
  else if (signal !== null && signal <= weakAt) state = "weak";
  else if (deepSleep) state = "asleep";

  const custom = config.icons && Object.entries(config.icons).find(([k]) => matches([k], d))?.[1];
  return {
    id: d.id,
    device: d.device,
    name: nameOf(d.device),
    area: areaOf(hass, d.device),
    model: d.device.model || "",
    icon: custom ? { mdi: custom } : { path: pictureOf(hass, d) },
    entities: ids.length,
    probe,
    probeIsStatus: !!status,
    status: state,
    deepSleep,
    lastNews: lastNews || null,
    since: state === "offline" ? goneSince(hass, probe, !!status, now) : state === "silent" ? { at: lastNews, atLeast: false } : null,
    signal: gone ? null : signal,
    signalId,
    uptime: gone ? null : uptimeOf(hass, d, now),
    restart: gone ? null : restartEntity(hass, d),
    ip: ipOf(hass, d),
    updateState: running ? "running" : available ? "available" : updates.some((u) => u.state === "off") ? "done" : null,
    update: running || available || null,
    installable: !!install,
    percent: running ? num(running.attributes?.update_percentage) : null,
  };
};

// The devices of a card, the options applied, with the updates followed from one state to the next.
export const collectDevices = (hass, config, now) => {
  const infos = esphomeDevices(hass)
    .filter((d) => !matches(config.exclude, d))
    .map((d) => deviceInfo(hass, d, config, now));
  return infos;
};

export const followJobs = (infos, now) => {
  const running = new Set(infos.filter((i) => i.updateState === "running").map((i) => i.id));
  // Restarting on its new firmware: gone for a moment, neither offline nor finished.
  for (const i of infos) if (store.jobs.get(i.id) === "running" && i.status === "offline" && now - i.since.at < RESTART_GRACE) running.add(i.id);
  return trackJobs(running, new Set(infos.filter((i) => i.updateState === "done").map((i) => i.id)));
};
