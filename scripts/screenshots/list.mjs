// Every capture of screenshots/: the stills (stills.mjs) and the GIFs (animations.mjs), each with its dark twin. The
// screenshots test reads it to flag a file of screenshots/ that no script produces any more.
// A light shot and its dark twin, both in English.
const pair = (file, extra = {}) => [
  { file, theme: "light", ...extra },
  { file: `${file}-dark`, theme: "dark", ...extra },
];

export const FULL = 480;
export const MINI = 400;
const SLEEP = { deep_sleep: ["Mailbox"] };
export const SHOTS = [
  // The full card: a device offline, a weak signal, three updates, the other devices folded.
  ...pair("card", { tag: "esphome-card", config: SLEEP }),
  // The updates being installed: one done, two running.
  ...pair("card-updating", { tag: "esphome-card", config: SLEEP, hass: { state: "updating" } }),
  // Nothing to say, the devices unfolded.
  ...pair("card-healthy", { tag: "esphome-card", config: { ...SLEEP, expanded: true }, hass: { state: "healthy" } }),
  // The popups, at the top of the card: a device, and the question before every update.
  ...pair("card-detail", { tag: "esphome-card", config: SLEEP, clicks: ['[data-node="meter"]'] }),
  ...pair("card-install", { tag: "esphome-card", config: SLEEP, clicks: ['[data-action="ask-all"]'] }),
  // Without the illustration.
  ...pair("card-classic", { tag: "esphome-card", config: { ...SLEEP, illustration: false } }),
  // The mini card: a device offline, a device updating, nothing to say, and unfolded by its detail button.
  ...pair("mini-card", { tag: "esphome-mini-card", config: SLEEP, width: MINI }),
  ...pair("mini-card-updating", { tag: "esphome-mini-card", config: SLEEP, hass: { state: "healthy", progress: 56 }, width: MINI }),
  ...pair("mini-card-healthy", { tag: "esphome-mini-card", config: SLEEP, hass: { state: "healthy" }, width: MINI }),
  ...pair("mini-card-zoom", { tag: "esphome-mini-card", config: SLEEP, clicks: [".zoom"] }),
];

export const GIFS = [
  // Every device online: the Wi-Fi pulses, the code is being written.
  { name: "banner", tag: "esphome-card", width: 480, banner: true, config: {}, hass: { state: "healthy" } },
  // A device offline: red LED, crossed Wi-Fi.
  { name: "banner-offline", tag: "esphome-card", width: 480, banner: true, config: {} },
  // An update being sent.
  { name: "banner-updating", tag: "esphome-card", width: 480, banner: true, config: {}, hass: { state: "updating" } },
];
