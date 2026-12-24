// ---------------------------------------------------------------------------
// The header's scene: a maker's workbench, an ESP32 board on its stand between a laptop and a small display, under a
// pegboard of tools; the ground is a circuit board
// ---------------------------------------------------------------------------

// Drawn by day in a 520 × 90 box, whose bench starts at x 262 and whose 10 px ground is at its bottom; by night the
// same colours are dimmed, the wall more than the objects in front of it, and the lights stay lit. Every animation lasts
// a divisor of 6 s, so that a 6 s recording loops. No SVG ids: several cards share a page safely.
export const SCENE_W = 520;
export const WALL = "#dfe8ec";

// A colour towards the night: darkened by `f`, then mixed with a deep blue.
export const dimColour = (hex, f, mix) => {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, "$&$&") : hex;
  const to = [14, 22, 44];
  const rgb = [1, 3, 5].map((i, k) => Math.round(Number.parseInt(full.slice(i, i + 2), 16) * f * (1 - mix) + to[k] * mix));
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const dimSvg = (svg, f, mix) => svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => dimColour(hex, f, mix));
export const wallColour = (night) => (night ? dimColour(WALL, 0.26, 0.3) : WALL);

const box = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${rx ? ` rx="${rx}"` : ""}/>`;
const disc = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const ring = (x, y, r, stroke, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}"/>`;
const wire = (d, stroke, w, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const face = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const label = (x, y, size, fill, text, weight = 700) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle">${text}</text>`;
const at = (x, y, body) => `<g transform="translate(${x} ${y})">${body}</g>`;
const shadow = (x, rx) => `<ellipse cx="${x}" cy="80" rx="${rx}" ry="2.2" fill="#000000" opacity=".16"/>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

const wall = () => {
  const holes = times(28, (i) => [5, 14, 23, 32, 40].map((y) => disc(268 + 9 * i, y, 0.9, "#9d8159")).join(""));
  return `${box(262, 0, 258, 45, "#c9b08c")}${box(262, 45, 258, 3, "#a88a62")}${holes}${box(0, 48, 520, 32, "#e9eff2")}${wire("M262 48V0", "#a88a62", 2)}`;
};

const tools = () => {
  const spool = (x, a, b) => at(x, 17, disc(0, 0, 11, "#e8edf0") + ring(0, 0, 9, a, 3) + ring(0, 0, 5.5, b, 2) + disc(0, 0, 3, "#7d8990"));
  const drawers = ["#e4b33f", "#7fc1e3", "#e98b6d", "#9bcf8b", "#d9dee1", "#c7a6e0", "#7fc1e3", "#e4b33f", "#9bcf8b"];
  return `${at(284, 6, wire("M-4 0Q-8 8-3 13L-8 30M4 0Q8 8 3 13L8 30", "#d5402f", 4) + wire("M-4 0Q-1 6-1.5 12M4 0Q1 6 1.5 12", "#7d8990", 3.4) + disc(0, 13, 2.4, "#56626a"))}
    ${at(306, 5, box(-3, 0, 6, 14, "#f0a020", 2.5) + box(-3, 4, 6, 2, "#c47a0c") + box(-1, 14, 2, 17, "#8d99a0") + face("M-1 31H1L0 34Z", "#6c777e"))}
    ${at(322, 5, box(-2.5, 0, 5, 12, "#2f7fc2", 2) + box(-0.9, 12, 1.8, 15, "#8d99a0"))}
    ${spool(346, "#d5402f", "#b83325")}${spool(374, "#2b2f33", "#444a50")}
    ${box(452, 6, 60, 34, "#4d5d68", 2)}${drawers.map((c, k) => box(455 + 19 * (k % 3), 9 + 10 * Math.floor(k / 3), 16, 8, c, 1) + box(460 + 19 * (k % 3), 14 + 10 * Math.floor(k / 3), 6, 1.5, "#33404a")).join("")}`;
};

// The laptop: the device's code, or the update being sent.
const laptop = (state) => {
  const colours = ["#e98b6d", "#7fc1e3", "#9bcf8b", "#d9dee1"];
  const lines = [[9, 14], [12, 8], [7, 18], [14, 6], [6, 12], [10, 15], [8, 9]];
  const screen =
    state === "upd"
      ? `${label(299, 50, 8, "#7fc1e3", "OTA")}${box(282, 56, 34, 5, "#2b3b47", 2.5)}<rect class="ota" x="282" y="56" width="34" height="5" rx="2.5" fill="#3fa9ff"/>`
      : `${lines
          .map(([a, b], i) => box(280 + (i % 3) * 3, 41 + i * 3.7, a, 1.7, colours[i % 4], 0.8) + box(282 + (i % 3) * 3 + a, 41 + i * 3.7, b, 1.7, colours[(i + 2) % 4], 0.8))
          .join("")}<rect class="caret" x="301" y="62.8" width="1.6" height="2.6" fill="#d9dee1"/>`;
  return `${shadow(300, 34)}${box(274, 35, 50, 37, "#39444c", 3)}${box(277, 38, 44, 30, "#101a22", 1)}${screen}
    ${face("M268 80L273 72H325L330 80Z", "#8f9ba3")}${wire("M277 74.5H321M275.5 77H322.5", "#5f6b73", 1.2)}`;
};

const board = () => {
  const pins = (y) => times(12, (i) => box((349 + 5.2 * i).toFixed(1), y, 2.6, 3.6, "#e2b53c", 0.6));
  return `${shadow(386, 46)}${wire("M352 80L357 70M420 80L415 70", "#5f6b73", 3)}
    ${box(342, 33, 88, 41, "#0f3d2c", 3)}${box(342, 33, 88, 1.6, "#1d6b4d", 1)}${pins(34.6)}${pins(68.8)}
    ${wire("M362 44H356V62H364M362 50H358V57M404 64H412V60M404 60H408", "#2f8a63", 1)}
    ${box(338, 46, 13, 15, "#c4cbd0", 2)}${box(338, 49, 8, 9, "#8a959c", 1)}
    ${box(366, 40, 42, 27, "#cfd6da", 1.5)}${box(366, 40, 42, 3, "#eef2f4", 1)}${box(368, 64, 38, 1.5, "#a7b1b7")}
    ${label(387, 53, 9, "#46525a", "ESP32")}${label(387, 60.5, 4.6, "#6c787f", "Wi-Fi · BLE", 500)}
    ${box(410, 41, 15, 25, "#123f30")}${wire("M412 63V44H415V58H418V44H421V58H423.5V44", "#e2b53c", 1.4)}
    ${box(354, 42, 5, 5, "#1b2126", 0.8)}${box(354, 61, 4.5, 4.5, "#d9dee1", 0.8)}${disc(356.2, 63.2, 1.3, "#2b3238")}${box(360, 61, 4.5, 4.5, "#d9dee1", 0.8)}${disc(362.2, 63.2, 1.3, "#2b3238")}`;
};

const display = () => {
  const screws = [[443, 49], [475, 49], [443, 70], [475, 70]].map(([x, y]) => disc(x, y, 1, WALL)).join("");
  return `${wire("M412 72Q418 79 430 76T446 70", "#e0483a", 1.8)}${wire("M407 72Q416 83 432 78.5T450 70", "#2f7fc2", 1.8)}${wire("M402 72Q414 86 436 79.5T454 70", "#f0b429", 1.8)}
    ${shadow(459, 20)}${box(440, 46, 38, 27, "#1d5aa0", 2)}${screws}${box(444, 51, 30, 17, "#0a1016", 1)}${box(447, 73, 3, 7, "#7d8990")}${box(468, 73, 3, 7, "#7d8990")}`;
};

const iron = () =>
  `${shadow(498, 16)}${box(484, 74, 28, 6, "#39444c", 2)}${box(486, 71, 9, 4, "#e8c95a", 1)}${times(4, (i) => wire(`M${(501 - 1.3 * i).toFixed(1)} ${70 - 5 * i}l8 -3`, "#a9b4bb", 1.8))}
    ${wire("M503 72L491 41", "#8d99a0", 2.6)}${wire("M491 42L486 28", "#ef7d22", 6)}${wire("M489.5 38L486.5 30", "#ffa45c", 1.8)}`;

// What the state changes, never dimmed: the board's LED, the Wi-Fi above it and the little display.
const lights = (state, night) => {
  const led = { off: "#ff4b3e", upd: "#3fa9ff", ok: "#4cd964" }[state];
  const wifi = state === "off" ? (night ? "#ff8a80" : "#c0392b") : night ? "#7cc4ff" : "#1e88e5";
  const arcs = [4, 9, 14]
    .map((k, i) => {
      const y = (32 - k * 0.55).toFixed(1);
      return wire(`M${417 - k} ${y}Q417 ${(25 - k * 1.15).toFixed(1)} ${417 + k} ${y}`, wifi, 2.4, state === "off" ? ' opacity=".45"' : ` class="arc a${i}"`);
    })
    .join("");
  const oled = {
    off: wire("M454 54.5L464 64.5M464 54.5L454 64.5", "#ff8a80", 2.4),
    upd: `${wire("M459 53.5V62M455 58.5L459 62.5L463 58.5", "#8fd0ff", 1.8)}${wire("M453 65.5H465", "#8fd0ff", 1.6)}`,
    ok: `${wire("M448 61.5L452 57L456 60L461 54.5L465 58L470 55", "#a8f0b4", 1.6)}${wire("M448 65.3H470", "#4d8a5b", 1)}`,
  }[state];
  return `<g class="led">${disc(362, 51.5, 1.9, led)}<circle class="glow" cx="362" cy="51.5" r="4.5" fill="${led}" opacity=".3"/></g>
    <g class="oled">${oled}</g>${arcs}${state === "off" ? wire("M406 10L429 32", wifi, 2.8) : ""}
    ${night ? '<path d="M277 38H321L336 80H262Z" fill="#6fb6ff" opacity=".07"/>' : ""}`;
};

const scenes = new Map();
// `state`: "off" (a device is offline), "upd" (updates being installed) or "ok".
export const sceneSvg = (state, night) => {
  const key = `${state}${night}`;
  if (!scenes.has(key)) {
    const back = wall();
    const front = `${tools()}${laptop(state)}${board()}${display()}${iron()}`;
    scenes.set(
      key,
      `<svg class="scene" viewBox="0 0 ${SCENE_W} 80" aria-hidden="true" focusable="false">${night ? dimSvg(back, 0.26, 0.3) + dimSvg(front, 0.74, 0.1) : back + front}${lights(state, night)}</svg>`,
    );
  }
  return scenes.get(key);
};

// One 52 px tile of the ground, a printed circuit board: a copper trace between two pads, repeated over the whole width.
export const groundTile = (night) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="52" height="10">${box(0, 0, 52, 10, "#14563d")}${box(0, 0, 52, 1.6, "#2c8a63")}${wire("M6 4H24L28 7.5H46", "#d9ab35", 1.2)}${disc(6, 4, 1.7, "#e8c55a")}${disc(46, 7.5, 1.5, "#e8c55a")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(night ? dimSvg(svg, 0.7, 0.2) : svg)}")`;
};
