import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { mockBefore, mockHass, NOW } from "../scripts/screenshots/mock.mjs";
import { load } from "./load.mjs";

const mc = load([
  "esphomeDevices", "deviceInfo", "collectDevices", "goneSince", "presenceOf", "curveOf", "signalBars", "trackJobs", "ensureEntries", "ensureHistory",
  "store", "plural", "STRINGS", "ICONS", "nightColour", "sceneSvg", "sceneStyle", "ASK_ALL", "EsphomeCard", "EsphomeMiniCard", "EsphomeCardEditor", "EsphomeMiniCardEditor", "history",
]);
const MIN = 60000;
const plain = (x) => JSON.parse(JSON.stringify(x));

beforeEach(() => {
  Object.assign(mc.store, { entries: null, entriesAt: 0, entriesPending: false });
  mc.store.history.clear();
  mc.store.jobs.clear();
});
const infoOf = (hass, id, config = {}) => mc.collectDevices(hass, config, NOW).find((i) => i.id === id);
const card = (Cls, config = {}, hass = mockHass()) => {
  const el = new Cls();
  el._now = () => NOW;
  el._config = { type: "custom:x", ...config };
  el._hass = hass;
  el._update = () => {};
  return el;
};
const render = (el) => {
  el._collect();
  return el._render();
};
const text = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ");
const click = (el, dataset, detail = 1) => {
  const node = { dataset };
  el._click({ composedPath: () => [node], detail });
};

test("the devices: those of the integration only, a sub-device under its board, one without entities by its config entry", () => {
  const hass = mockHass();
  assert.equal(mc.esphomeDevices(hass).length, 14);
  hass.devices = { ...hass.devices, sub: { id: "sub", name: "Bed 2", via_device_id: "watering", config_entries: ["entry_watering"] }, bare: { id: "bare", name: "Bare proxy", config_entries: ["entry_bare"] } };
  hass.entities = { ...hass.entities, "switch.bed_2": { entity_id: "switch.bed_2", device_id: "sub", platform: "esphome" } };
  let list = mc.esphomeDevices(hass);
  assert.equal(list.length, 14);
  assert.ok(list.find((d) => d.id === "watering").entities.some((e) => e.entity_id === "switch.bed_2"));
  mc.store.entries = new Set(["entry_bare"]);
  list = mc.esphomeDevices(hass);
  assert.equal(list.length, 15);
  assert.equal(infoOf(hass, "bare").status, "unknown");
  hass.devices = { ...hass.devices, gate: { ...hass.devices.gate, disabled_by: "user" } };
  assert.ok(!mc.esphomeDevices(hass).some((d) => d.id === "gate"));
});

test("a device is offline when all its entities are, whatever its update entity says; a status sensor decides alone", () => {
  const hass = mockHass();
  assert.equal(infoOf(hass, "cellar").status, "offline");
  hass.states["update.cellar_firmware"] = { ...hass.states["update.cellar_firmware"], state: "off" };
  assert.equal(infoOf(hass, "cellar").status, "offline");
  // One entity unavailable is no device offline.
  hass.states["sensor.co2_co2"] = { ...hass.states["sensor.co2_co2"], state: "unavailable" };
  assert.equal(infoOf(hass, "co2").status, "ok");
  const id = "binary_sensor.fan_status";
  hass.states[id] = { entity_id: id, state: "off", attributes: { device_class: "connectivity" }, last_changed: new Date(NOW - 5 * MIN).toISOString() };
  hass.entities = { ...hass.entities, [id]: { entity_id: id, device_id: "fan", platform: "esphome" } };
  assert.equal(infoOf(hass, "fan").status, "offline");
});

test("weak signals: the Wi-Fi of the board, not the strength of the Bluetooth devices it hears; the limit is an option", () => {
  const hass = mockHass();
  assert.equal(infoOf(hass, "meter").status, "weak");
  assert.equal(infoOf(hass, "meter", { weak_signal: -85 }).status, "ok");
  assert.equal(infoOf(hass, "desk", { weak_signal: -58 }).status, "weak");
  const ble = "sensor.proxy_ble_beacon";
  hass.states[ble] = { entity_id: ble, state: "-95", attributes: { device_class: "signal_strength", unit_of_measurement: "dBm" } };
  hass.entities = { ...hass.entities, [ble]: { entity_id: ble, device_id: "proxy", platform: "esphome", entity_category: "diagnostic" } };
  assert.equal(infoOf(hass, "proxy").signal, -55);
  delete hass.states["sensor.proxy_wifi_signal"];
  assert.equal(infoOf(hass, "proxy").signal, null);
  assert.deepEqual([-60, -61, -68, -76].map(mc.signalBars), [4, 3, 2, 1]);
});

test("deep sleep: asleep, then silent without news for too long", () => {
  const hass = mockHass();
  const config = { deep_sleep: ["mailbox"] };
  assert.equal(infoOf(hass, "mailbox").status, "ok");
  assert.equal(infoOf(hass, "mailbox", config).status, "asleep");
  for (const s of Object.values(hass.states)) if (s.entity_id.includes(".mailbox")) s.last_updated = new Date(NOW - 30 * 60 * MIN).toISOString();
  assert.equal(infoOf(hass, "mailbox", config).status, "silent");
  assert.equal(infoOf(hass, "mailbox", { ...config, silent_after_hours: 48 }).status, "asleep");
  assert.equal(infoOf(hass, "mailbox", { ...config, silent_after_hours: 0 }).status, "asleep");
});

test("pictures, uptime, restart button and the icons option", () => {
  const hass = mockHass();
  const pic = { cellar: "thermometer", meter: "water", desk: "plug", gate: "gate", weather: "weather", strip: "ledstrip", proxy: "bluetooth", co2: "co2", mailbox: "mailbox", blinds: "blinds", fan: "fan", watering: "sprout", garage: "garage", buttons: "tap" };
  // An offline device keeps its picture: its device classes stay.
  for (const [id, icon] of Object.entries(pic)) assert.equal(infoOf(hass, id).icon.path, mc.ICONS[icon], id);
  assert.equal(infoOf(hass, "fan").uptime, 44 * 86400000);
  hass.states["sensor.fan_uptime"] = { state: new Date(NOW - 2 * 3600000).toISOString(), attributes: { device_class: "timestamp" } };
  assert.equal(infoOf(hass, "fan").uptime, 2 * 3600000);
  assert.equal(infoOf(hass, "fan").restart, "button.fan_restart");
  assert.equal(infoOf(hass, "cellar").restart, null);
  assert.equal(infoOf(hass, "fan", { icons: { "Attic fan": "mdi:hvac" } }).icon.mdi, "mdi:hvac");
  assert.equal(infoOf(hass, "fan", { exclude: ["attic fan"] }), undefined);
});

test("offline since: the history sees through a restart of Home Assistant", async () => {
  const hass = mockHass();
  const id = "sensor.cellar_temperature";
  hass.states[id] = { ...hass.states[id], last_changed: new Date(NOW - 10 * MIN).toISOString() };
  assert.deepEqual(plain(mc.goneSince(hass, id, false, NOW)), { at: NOW - 10 * MIN, atLeast: false });
  await mc.ensureHistory(hass, [id], NOW);
  assert.deepEqual(plain(mc.goneSince(hass, id, false, NOW)), { at: NOW - 192 * MIN, atLeast: false });
  // Gone for the whole history: at least a day.
  mc.store.history.set(id, { at: NOW, points: [{ t: NOW - 1440 * MIN, s: "unavailable" }] });
  assert.equal(mc.goneSince(hass, id, false, NOW).atLeast, true);
});

test("the last 24 hours: gone, there, and not recorded", async () => {
  const hass = mockHass();
  const id = "sensor.cellar_temperature";
  assert.equal(mc.presenceOf(hass, id, false, NOW), null);
  await mc.ensureHistory(hass, [id], NOW);
  const slots = mc.presenceOf(hass, id, false, NOW);
  assert.equal(slots.length, 48);
  // 930 → 880 min ago over two half-hours, then the last 192 minutes over seven.
  assert.deepEqual(plain(slots.flatMap((s, i) => (s === "off" ? [i] : []))), [17, 18, 41, 42, 43, 44, 45, 46, 47]);
  mc.store.history.set(id, { at: NOW, points: [{ t: NOW - 60 * MIN, s: "20" }, { t: NOW - 45 * MIN, s: "unavailable" }, { t: NOW - 45 * MIN + 20000, s: "20" }] });
  hass.states[id] = { ...hass.states[id], state: "20" };
  const short = mc.presenceOf(hass, id, false, NOW);
  // Twenty seconds away are not shown.
  assert.deepEqual([short[45], short[46], short[47]], ["none", "on", "on"]);
});

test("histories are asked once for several cards, then again after five minutes; no recorder is no error", async () => {
  const hass = mockHass();
  const asked = [];
  const { callWS } = hass;
  hass.callWS = (m) => {
    asked.push(m);
    return callWS(m);
  };
  await Promise.all([mc.ensureHistory(hass, ["sensor.meter_wifi_signal"], NOW), mc.ensureHistory(hass, ["sensor.meter_wifi_signal"], NOW)]);
  await mc.ensureHistory(hass, ["sensor.meter_wifi_signal"], NOW + 4 * MIN);
  assert.equal(asked.length, 1);
  await mc.ensureHistory(hass, ["sensor.meter_wifi_signal"], NOW + 5 * MIN);
  assert.equal(asked.length, 2);
  assert.equal(mc.curveOf("sensor.meter_wifi_signal", NOW).length, 48);
  hass.callWS = () => Promise.reject(new Error("unknown_command"));
  await mc.ensureHistory(hass, ["sensor.desk_wifi_signal"], NOW);
  assert.equal(mc.curveOf("sensor.desk_wifi_signal", NOW).length, 0);
  await mc.ensureEntries(hass, NOW);
  assert.equal(mc.store.entries, null);
});

test("the updates are followed: running, done, forgotten once nothing runs", () => {
  const jobs = (running, done = []) => plain([...mc.trackJobs(new Set(running), new Set(done))]);
  assert.deepEqual(jobs([], ["a"]), []);
  assert.deepEqual(jobs(["a", "b"]), [["a", "running"], ["b", "running"]]);
  assert.deepEqual(jobs(["b"], ["a"]), [["a", "done"], ["b", "running"]]);
  // Neither running nor up to date: it failed, and goes back to the updates.
  assert.deepEqual(jobs(["c"], ["a"]), [["a", "done"], ["c", "running"]]);
  assert.deepEqual(jobs([], ["a", "c"]), []);
});

test("a device restarting on its new firmware is not offline", () => {
  const el = card(mc.EsphomeCard, {}, mockHass({ progress: 90 }));
  render(el);
  const hass = mockHass({ progress: 90 });
  const gone = (ago) => {
    for (const s of Object.values(hass.states)) if (s.entity_id.includes(".gate_")) Object.assign(s, { state: "unavailable", last_changed: new Date(NOW - ago).toISOString(), attributes: { ...s.attributes, in_progress: false } });
  };
  gone(MIN);
  el._hass = hass;
  assert.match(text(render(el)), /Gate Restarting/);
  assert.equal(el._groups.offline.some((i) => i.id === "gate"), false);
  gone(6 * MIN);
  render(el);
  assert.equal(el._groups.offline.some((i) => i.id === "gate"), true);
});

test("the full card: offline first, then the weak signal, the updates and the others", () => {
  const out = text(render(card(mc.EsphomeCard)));
  assert.match(out, /1 offline.*14 devices.*3 updates.*Cellar sensor.*5 frozen entities.*3 h 12 min.*Water meter.*Weak Wi-Fi, −79 dBm.*Install all.*Desk plug.*2026\.4\.0 → 2026\.6\.0.*9 devices without a problem/);
  const healthy = text(render(card(mc.EsphomeCard, { expanded: true }, mockHass({ state: "healthy" }))));
  assert.match(healthy, /Healthy.*up to date.*14 devices without a problem.*Attic fan Attic · 44 d/);
  const bare = text(render(card(mc.EsphomeCard, { show_updates: false, show_healthy: false })));
  assert.doesNotMatch(bare, /Install|without a problem|3 updates/);
});

test("updates being installed: the count, or the percentage of the only one", () => {
  const el = card(mc.EsphomeCard, {}, mockBefore({ state: "updating" }));
  render(el);
  el._hass = mockHass({ state: "updating" });
  assert.match(text(render(el)), /Updating 2 \/ 3.*Updates in progress.*1 \/ 3.*Desk plug Up to date.*Gate In progress/);
  mc.store.jobs.clear();
  const one = render(card(mc.EsphomeMiniCard, {}, mockHass({ state: "healthy", progress: 56 })));
  assert.match(text(one), /Updating .*Gate 56%/);
  // The ESPHome dashboard gives no percentage: a bar without a figure.
  mc.store.jobs.clear();
  const hass = mockHass({ state: "healthy", progress: 56 });
  hass.states["update.gate_firmware"].attributes.update_percentage = null;
  const wait = render(card(mc.EsphomeMiniCard, {}, hass));
  assert.match(wait, /bar wait/);
  assert.doesNotMatch(text(wait), /%/);
});

test("installing asks first, then makes one call with every update that can be installed", () => {
  const calls = [];
  const hass = mockHass({ calls });
  hass.states["update.gate_firmware"].attributes.supported_features = 0;
  const el = card(mc.EsphomeCard, {}, hass);
  render(el);
  click(el, { action: "ask-all" });
  assert.equal(el._detail, mc.ASK_ALL);
  assert.match(text(render(el)), /Install every update\?/);
  assert.equal(calls.length, 0);
  click(el, { action: "install-all" });
  assert.deepEqual(plain(calls), [["update", "install", { entity_id: ["update.desk_firmware", "update.weather_firmware"] }]]);
  assert.equal(el._detail, null);
});

test("restarting asks first; a refusal is told", async () => {
  const calls = [];
  const el = card(mc.EsphomeCard, {}, mockHass({ calls }));
  render(el);
  click(el, { node: "meter" });
  assert.match(text(render(el)), /Water meter.*Garage.*ESP8266.*Restart/);
  click(el, { action: "ask-restart" });
  assert.match(text(render(el)), /Restart Water meter\?/);
  assert.equal(calls.length, 0);
  click(el, { action: "restart" });
  assert.deepEqual(plain(calls), [["button", "press", { entity_id: "button.meter_restart" }]]);
  el._hass.callService = async () => {
    throw new Error("Unauthorized");
  };
  await el._call("button", "press", "button.meter_restart");
  assert.match(text(render(el)), /Home Assistant refused: Unauthorized/);
});

test("many devices offline: two whole, the others one line each", () => {
  const hass = mockHass({ state: "healthy" });
  for (const s of Object.values(hass.states)) s.state = "unavailable";
  const out = render(card(mc.EsphomeCard, {}, hass));
  assert.equal(out.match(/data-key="o-/g).length, 2);
  assert.equal(out.match(/data-key="l-/g).length, 12);
});

test("the mini card: a line for the first problem, nothing when all is well", () => {
  assert.match(text(render(card(mc.EsphomeMiniCard))), /1 offline.*Cellar sensor.*Offline for 3 h 12 min/);
  assert.doesNotMatch(render(card(mc.EsphomeMiniCard, {}, mockHass({ state: "healthy" }))), /class="row one/);
});

test("names and states are escaped", () => {
  const hass = mockHass();
  hass.devices.cellar.name = '<img src=x onerror="1">';
  hass.devices.strip.configuration_url = "javascript:alert(1)";
  const el = card(mc.EsphomeCard, { title: "<b>x</b>", icons: { gate: '"><script>' } }, hass);
  el._detail = "strip";
  const out = render(el);
  assert.doesNotMatch(out, /<img|<b>x|<script>|data-action="visit"/);
});

test("no device at all", () => {
  const hass = { ...mockHass(), devices: {}, entities: {} };
  assert.match(text(render(card(mc.EsphomeCard, {}, hass))), /No ESPHome device found/);
});

test("the scene: three states by day and by night, no id, no text to translate", () => {
  const all = ["off", "upd", "ok"].flatMap((s) => [mc.sceneSvg(s, false, { count: "14" }), mc.sceneSvg(s, true, { count: "14", percent: 40 })]);
  assert.equal(new Set(all).size, 6);
  for (const s of all) {
    assert.doesNotMatch(s, / id="|NaN|undefined/);
    assert.deepEqual([...s.matchAll(/<text[^>]*>([^<]+)/g)].map((m) => m[1]).filter((x) => !["OTA", "14", "40 %"].includes(x)), []);
  }
});

test("the images of the scene: well-formed, darker by night, with the gradients they use", () => {
  for (const s of ["off", "upd", "ok"])
    for (const night of [false, true]) {
      const images = [...mc.sceneStyle(s, night).matchAll(/url\("data:image\/svg\+xml,([^"]+)"\)/g)].map((m) => decodeURIComponent(m[1]));
      assert.equal(images.length, 3);
      for (const svg of images) {
        assert.doesNotMatch(svg, /undefined|NaN|\[object/);
        const ids = new Set([...svg.matchAll(/ id='(\w+)'/g)].map((m) => m[1]));
        for (const [, id] of svg.matchAll(/url\(#(\w+)\)/g)) assert.ok(ids.has(id), id);
        assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length);
      }
    }
  assert.notEqual(mc.sceneStyle("off", false), mc.sceneStyle("off", true));
  assert.equal(mc.nightColour("#ffffff", true), "#363b4a");
});

test("every language has every text, with the same placeholders", () => {
  const en = mc.STRINGS.en;
  const base = (k) => k.replace(/_(zero|one|two|few|many|other)$/, "");
  const vars = (s) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join();
  assert.equal(Object.keys(mc.STRINGS).length, 22);
  for (const [l, table] of Object.entries(mc.STRINGS)) {
    for (const k of Object.keys(en)) assert.ok(k in table, `${l}.${k}`);
    for (const [k, v] of Object.entries(table)) {
      const ref = en[k] ?? en[`${base(k)}_other`];
      assert.ok(ref !== undefined, `${l}.${k}`);
      assert.equal(vars(v), vars(ref), `${l}.${k}`);
    }
  }
});

test("the editor writes a minimal YAML and keeps the YAML-only options", () => {
  const ed = new mc.EsphomeMiniCardEditor();
  ed.appendChild = () => {};
  ed._hass = mockHass();
  ed._config = { type: "custom:esphome-mini-card", deep_sleep: ["Mailbox"] };
  ed._form = null;
  ed._render();
  assert.ok(ed._form.schema.at(-2).schema.some((s) => s.name === "zoom"));
  assert.equal(ed._form.computeLabel({ name: "weak_signal" }), mc.STRINGS.en.weak_signal);
  for (const s of ed._form.schema.flatMap((x) => x.schema ?? [x])) assert.ok(s.name === "title" || s.name in mc.STRINGS.en, s.name);
});

test("no filled button (charter), and every colour of a button comes from an outline", () => {
  const css = render(card(mc.EsphomeCard)).match(/<style>([\s\S]*?)<\/style>/)[1];
  const btn = css.match(/\.btn \{[^}]*\}/)[0];
  assert.match(btn, /background: transparent/);
  assert.doesNotMatch(css.match(/\.btn\.primary \{[^}]*\}/)[0], /background/);
});
