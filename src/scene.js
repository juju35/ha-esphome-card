// ---------------------------------------------------------------------------
// The header's scene: a maker's bench, an ESP32 board wired to a small display beside a laptop, under a pegboard of
// tools and drawers of parts; the ground is a circuit board
// ---------------------------------------------------------------------------
import { BACKDROP, GRADIENTS, GROUND_TILE, OBJECTS, WALL_TILE } from "./scene-art.js";

// Drawn by day in a 520 × 90 box, whose right half holds the scene and whose 10 px ground is at its bottom. What never
// moves (scene-art.js) ships as images set in the style sheet: the wall and the ground repeat over any width, the
// objects are anchored to the right edge. What moves or tells the state is drawn over them in a light inline SVG, without
// ids: several cards share a page safely. Every animation lasts a divisor of 6 s, so that a 6 s recording loops.
export const SCENE_W = 520;

// A colour by night: the wall (`back`) and the skies go deep blue, the objects are only dimmed, their whites a bit more.
export const nightColour = (hex, back) => {
  const rgb = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const light = (rgb[0] + rgb[1] + rgb[2]) / 3;
  const sky = rgb[2] - rgb[0] > 22 && light > 172;
  const [keep, to, mix] = back || sky ? [0.3, [22, 36, 70], 0.42] : [light > 205 ? 0.62 : 0.7, [26, 36, 62], 0.13];
  return `#${rgb.map((v, i) => Math.round(v * keep * (1 - mix) + to[i] * mix).toString(16).padStart(2, "0")).join("")}`;
};
const tone = (svg, night, back = false) => (night ? svg.replace(/#[0-9a-f]{6}\b/gi, (hex) => nightColour(hex, back)) : svg);

// The text and line settings every drawing shares.
const PEN = 'stroke-linecap="round" stroke-linejoin="round" font-family="Roboto,Arial,sans-serif" font-weight="700" text-anchor="middle"';
const image = (width, height, body) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g ${PEN}>${body}</g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/[%#<>]/g, encodeURIComponent)}")`;
};
const tile = ({ width, back, front }, height, night) => `${image(width, height, tone(back, night, true) + tone(front, night))} right 0 top 0 / ${width}px ${height}px repeat-x`;

const sheets = new Map();
// The style rules of the images, set apart from the header: they are long and change only with the state and the night.
export const sceneStyle = (state, night) => {
  const key = `${state} ${night}`;
  if (!sheets.has(key)) {
    const objects = `<defs>${GRADIENTS}</defs>${OBJECTS.join("")}`;
    sheets.set(
      key,
      `  .banner { background: ${tile(WALL_TILE, 80, night)}; }
  .scene-art { background: ${image(SCENE_W, 80, tone(BACKDROP, night, true) + tone(objects, night))} 0 0 / ${SCENE_W}px 80px no-repeat; }
  .strip { background: ${tile(GROUND_TILE, 10, night)}; }`,
    );
  }
  return sheets.get(key);
};

const line = (d, stroke, w, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}"${extra}/>`;
const label = (x, y, size, fill, text) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${text}</text>`;
const bar = (x, y, w, h, fill, rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${rx ? ` rx="${rx}"` : ""}/>`;

// The laptop: the code of a device, or the update being sent, with its percentage when it is known.
const CODE = [
  [0, [8, "#7cc4ff"]],
  [3, [6, "#8fd6a0"], [12, "#f0b26a"]],
  [3, [9, "#8fd6a0"], [7, "#dfe6ec"]],
  [0, [9, "#7cc4ff"]],
  [3, [7, "#8fd6a0"], [10, "#f0b26a"]],
  [6, [5, "#c9a6f0"], [12, "#dfe6ec"]],
  [6, [8, "#c9a6f0"], [6, "#f0b26a"]],
];
const screen = (state, percent) => {
  if (state === "upd") {
    const known = percent !== null;
    return `${bar(271, 33, 50, 28, "#101c2b", 1)}${label(296, known ? 41.5 : 44, 6.4, "#7cc4ff", "OTA")}${bar(276, known ? 45 : 49, 40, 4.4, "#24384c", 2.2)}${
      known
        ? `${bar(276, 45, Math.max(4.4, 0.4 * percent).toFixed(1), 4.4, "#3fa9ff", 2.2)}${label(296, 57, 5.6, "#dfeefb", `${Math.round(percent)} %`)}`
        : `<rect class="ota" x="276" y="49" width="40" height="4.4" rx="2.2" fill="#3fa9ff"/>`
    }`;
  }
  const lines = CODE.map(([indent, ...words], i) => {
    let x = 282 + indent;
    return words.map(([w, fill]) => bar((x += w + 2) - w - 2, 39 + 3 * i, w, 1.4, fill, 0.6)).join("");
  }).join("");
  const dots = ["#ff5f57", "#febc2e", "#28c840"].map((k, i) => `<circle cx="${(273.4 + 2.4 * i).toFixed(1)}" cy="34.7" r=".8" fill="${k}"/>`).join("");
  return `${bar(271, 33, 50, 3.4, "#25303b", 1)}${dots}${bar(271, 36.4, 9, 24.6, "#1a232c")}${lines}<rect class="caret" x="305" y="56.6" width="1.6" height="2.6" fill="#dfe6ec"/>`;
};

// `state`: "off" (a device is offline), "upd" (updates being installed) or "ok"; `count`: what the display says, the
// devices offline, the updates done or the devices online; `percent`: how far the updates are, or null.
export const sceneSvg = (state, night, { count = "", percent = null } = {}) => {
  const led = { off: "#ff4b3e", upd: "#3fa9ff", ok: "#4cd964" }[state];
  const ink = { off: "#ff8a80", upd: "#8ed0ff", ok: "#9df0b0" }[state];
  const wifi = state === "off" ? (night ? "#ff8a80" : "#c0392b") : night ? "#8accff" : "#1e88e5";
  const arcs = [6, 12, 18]
    .map((k, i) => {
      const y = (21 - k * 0.35).toFixed(1);
      return line(`M${413 - k} ${y}Q413 ${(21 - k * 1.25).toFixed(1)} ${413 + k} ${y}`, wifi, 2.8, state === "off" ? ' opacity=".5"' : ` class="arc a${i}"`);
    })
    .join("");
  const sign = { off: "M471 44.5l6.5 6.5M477.5 44.5l-6.5 6.5", upd: "M474.5 43v8.5M470.8 48l3.7 3.7 3.7-3.7", ok: "M470 48.2l3.2 3.3 6-7" }[state];
  const size = Math.min(12, 40 / Math.max(1, count.length));
  const strike = "M400 3L427 25";
  const body = `${screen(state, percent)}<circle cx="369" cy="51.5" r="1.7" fill="${led}"/><circle class="glow" cx="369" cy="51.5" r="4" fill="${led}" opacity=".3"/>
    <g class="oled">${line(sign, ink, 2)}${label(494, (47.8 + size * 0.36).toFixed(1), size.toFixed(1), ink, count)}</g>${arcs}<circle cx="413" cy="23.5" r="2.4" fill="${wifi}"/>${
      state === "off" ? line(strike, night ? "#2a3344" : "#ffffff", 5) + line(strike, wifi, 2.8) : ""
    }`;
  return `<svg class="scene" viewBox="0 0 ${SCENE_W} 80" aria-hidden="true" focusable="false"><g ${PEN}>${body}</g></svg>`;
};
