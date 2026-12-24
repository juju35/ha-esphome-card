// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------
import { pickerDefine } from "./card-picker.js";
import { VERSION } from "./core.js";
import { EsphomeCard } from "./full-card.js";
import { EsphomeMiniCard } from "./mini-card.js";
import { EsphomeCardEditor, EsphomeMiniCardEditor } from "./visual-editors.js";

export const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};
define("esphome-card", EsphomeCard);
define("esphome-mini-card", EsphomeMiniCard);
define("esphome-card-editor", EsphomeCardEditor);
define("esphome-mini-card-editor", EsphomeMiniCardEditor);

window.customCards = window.customCards || [];
for (const card of [
  {
    type: "esphome-card",
    name: "ESPHome Card",
    description: "Your ESPHome devices: the ones offline with their last 24 hours, the weak Wi-Fi signals and the updates to install, under an illustrated workbench.",
  },
  {
    type: "esphome-mini-card",
    name: "ESPHome Mini Card",
    description: "The health of your ESPHome devices at a glance, with a detail button to the full card.",
  },
]) {
  if (!window.customCards.some((c) => c.type === card.type))
    window.customCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-esphome-card" });
}

console.info(
  `%c ESPHOME-CARD %c v${VERSION} `,
  "color: white; background: #14563d; font-weight: 700;",
  "color: #14563d; background: white; font-weight: 700;",
);
