// ---------------------------------------------------------------------------
// What the cards of a page share: the ESPHome config entries, the 24-hour histories and the updates being installed
// ---------------------------------------------------------------------------

export const HOUR = 3600000;
export const DAY = 24 * HOUR;
// A history is asked again after 5 minutes (its end is completed with the current state meanwhile).
export const HISTORY_TTL = 5 * 60000;

export const store = {
  cards: new Set(),
  rev: 0,
  // The ids of the ESPHome config entries (null until Home Assistant answered).
  entries: null,
  entriesPending: false,
  entriesAt: 0,
  // entity id → { at, points: [{ t, s }] | null, pending }
  history: new Map(),
  // device id → "running" | "done": the updates seen running since the last time none was.
  jobs: new Map(),
};

export const storeChanged = () => {
  store.rev++;
  for (const card of store.cards) card._dataChanged();
};

// The config entries tell the ESPHome devices that have no entity at all (a bare Bluetooth proxy). Read again every
// five minutes, for a device added while the page is open.
export const ensureEntries = async (hass, now) => {
  if (store.entriesPending || !hass?.callWS || (store.entriesAt && now - store.entriesAt < HISTORY_TTL)) return;
  store.entriesPending = true;
  store.entriesAt = now;
  try {
    const list = await hass.callWS({ type: "config_entries/get", domain: "esphome" });
    const ids = new Set((list || []).map((e) => e.entry_id));
    const same = store.entries && ids.size === store.entries.size && [...ids].every((id) => store.entries.has(id));
    store.entriesPending = false;
    if (same) return;
    store.entries = ids;
    storeChanged();
  } catch (_e) {
    // Without them, the devices are found by their entities.
    store.entriesPending = false;
  }
};

// The states of the last 24 hours of some entities, in one request for those not known yet.
export const ensureHistory = async (hass, ids, now) => {
  const wanted = [...new Set(ids)].filter((id) => {
    const h = store.history.get(id);
    return !h || (!h.pending && now - h.at >= HISTORY_TTL);
  });
  if (!wanted.length || !hass?.callWS) return;
  for (const id of wanted) store.history.set(id, { at: now, points: store.history.get(id)?.points ?? null, pending: true });
  let answer = null;
  try {
    answer = await hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(now - DAY).toISOString(),
      entity_ids: wanted,
      minimal_response: true,
      no_attributes: true,
      significant_changes_only: false,
    });
  } catch (_e) {
    // No recorder, or an entity left out of it: no curve.
  }
  for (const id of wanted) {
    const points = answer?.[id]?.map((p) => ({ t: (p.lu ?? p.lc) * 1000, s: p.s })) ?? store.history.get(id)?.points ?? null;
    store.history.set(id, { at: now, points, pending: false });
  }
  storeChanged();
};

export const historyOf = (id) => store.history.get(id)?.points || null;

// Follows the updates from one state to the next: `running` holds the ids of the devices updating now, `finished` those
// whose update entity says they are up to date. The list is forgotten once nothing runs any more.
export const trackJobs = (running, finished) => {
  for (const id of running) store.jobs.set(id, "running");
  for (const [id, state] of store.jobs) {
    if (state !== "running" || running.has(id)) continue;
    if (finished.has(id)) store.jobs.set(id, "done");
    else store.jobs.delete(id);
  }
  if (![...store.jobs.values()].includes("running")) store.jobs.clear();
  return store.jobs;
};
