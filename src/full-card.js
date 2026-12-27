// ---------------------------------------------------------------------------
// The full card
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { collectDevices, curveOf, esphomeDevices, followJobs, presenceOf, signalBars, WEAK_SIGNAL } from "./esphome-devices.js";
import { DAY, ensureEntries, ensureHistory, store } from "./esphome-store.js";
import { esc, fmtLang, navigate, num, plural, svgIcon, t } from "./helpers.js";
import { sceneStyle, sceneSvg } from "./scene.js";
import { inDialog, morph, watchOutside } from "./shadow-dom-patching.js";
import { BANNER_STYLE, COMMON_STYLE, FULL_STYLE, textWidth } from "./styles.js";

// Shown whole, with its last 24 hours: the first devices of each kind; the others are one line each.
export const OFFLINE_WHOLE = 2;
export const WEAK_WHOLE = 3;
// The popup that asks before installing every update.
export const ASK_ALL = "!all";

const LEVEL = { offline: "alert", silent: "alert", weak: "warn", asleep: "sleep", ok: "ok", unknown: "na" };

export class EsphomeCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._html = "";
    // The popup: a device's id, or ASK_ALL. `_ask`: the action the popup asks to confirm.
    this._detail = null;
    this._ask = null;
    this._error = null;
    this._open = null;
    this.shadowRoot.addEventListener("click", (ev) => this._click(ev));
    this._onKey = (ev) => {
      if (this._detail && ev.key === "Escape") {
        ev.stopPropagation();
        this._closeDetail(true);
      }
    };
    // A click elsewhere on the page closes the popup (and only that: a zoomed mini card stays zoomed); without a popup,
    // it folds the devices back.
    this._onOutside = (ev) => {
      if (inDialog(ev)) return;
      if (this._detail) {
        this._detailClosedBy = ev;
        this._closeDetail(false);
      } else if (this._open) {
        this._open = null;
        this._update(this._sig);
      }
    };
  }

  static getConfigElement() {
    return document.createElement("esphome-card-editor");
  }

  static getStubConfig() {
    return {};
  }

  getCardSize() {
    const n = this._groups;
    return n ? 4 + n.offline.length * 2 + n.weak.length + (n.updates.length ? 1 + n.updates.length : 0) : 6;
  }

  // 8 columns: 208 px on a phone.
  getGridOptions() {
    return { columns: 12, min_columns: 8 };
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = { ...config };
    // show_title / show_subtitle: the header's title and its stats line, hidden by the stylesheet (the pill stays).
    this.toggleAttribute?.("hide-title", config.show_title === false);
    this.toggleAttribute?.("hide-subtitle", config.show_subtitle === false);
    this._html = "";
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    const sig = this._signature();
    if (this._sig && sig.length === this._sig.length && sig.every((v, i) => v === this._sig[i])) return;
    this._update(sig);
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    store.cards.add(this);
    (this._outsideWatch ??= watchOutside(this, (ev) => this._onOutside(ev))).on();
    // The durations follow the clock: checked every minute.
    clearInterval(this._timer);
    this._timer = setInterval(() => this._hass && this._config && (this.hass = this._hass), 60000);
    if (!this._fitObserver && typeof ResizeObserver === "function") this._fitObserver = new ResizeObserver(() => this._fitPill());
    this._fitObserver?.observe(this);
    // The histories are asked for once the card is on screen.
    if (!this._seen && typeof IntersectionObserver === "function") {
      this._seenObserver ??= new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        this._seen = true;
        this._seenObserver.disconnect();
        this._loadHistory();
      });
      this._seenObserver.observe(this);
    }
    document.fonts?.ready?.then(() => this._fitPill());
    this._update();
  }

  disconnectedCallback() {
    store.cards.delete(this);
    this._outsideWatch?.off();
    this._fitObserver?.disconnect();
    this._seenObserver?.disconnect();
    clearInterval(this._timer);
    // Left (another view, a conditional card hidden): the popup closes without anything else, the devices fold back.
    this._detail = null;
    this._ask = null;
    this._open = null;
    window.removeEventListener("keydown", this._onKey);
  }

  // A history or the config entries have arrived: drawn again.
  _dataChanged() {
    if (this._hass && this._config) this._update();
  }

  _t(key, vars) {
    return t(this._hass, this._config, key, vars);
  }

  _p(key, n) {
    return plural(this._hass, this._config, key, n, this._num(n));
  }

  _loc() {
    return fmtLang(this._hass, this._config);
  }

  _num(n) {
    try {
      return new Intl.NumberFormat(this._loc()).format(n);
    } catch (_e) {
      return String(n);
    }
  }

  _now() {
    return Date.now();
  }

  // What the render depends on: language, theme, the registries, the states of the ESPHome entities, the minute.
  _signature() {
    const h = this._hass;
    const states = esphomeDevices(h).flatMap((d) => d.entities.map((e) => h.states?.[e.entity_id]));
    return [h.language, h.locale, h.themes?.darkMode, h.devices, h.entities, h.areas, store.rev, Math.floor(this._now() / 60000), ...states];
  }

  _update(sig) {
    if (!this._hass || !this._config) return;
    this._sig = sig ?? this._signature();
    this._collect();
    if (this.isConnected) {
      ensureEntries(this._hass, this._now());
      this._loadHistory();
    }
    const html = this._render();
    if (html !== this._html) {
      this._html = html;
      morph(this.shadowRoot, html);
    }
    this._fitPill();
  }

  // The histories the card draws: the devices offline, the weak signals, and the device of the popup.
  _loadHistory() {
    if (!this._groups || !this._hass || (!this._seen && typeof IntersectionObserver === "function")) return;
    const open = this._infos.find((i) => i.id === this._detail);
    const ids = [
      ...this._groups.offline.map((i) => i.probe),
      ...(this._isFolded() ? [] : this._groups.weak.slice(0, WEAK_WHOLE).map((i) => i.signalId)),
      open?.probe,
      open?.signalId,
    ].filter(Boolean);
    if (ids.length) ensureHistory(this._hass, ids, this._now());
  }

  _isFolded() {
    return false;
  }

  // The devices by what the card says of them: being updated, offline (the latest first), weak, to update, the others.
  _collect() {
    const now = this._now();
    const byName = (a, b) => a.name.localeCompare(b.name, this._loc(), { sensitivity: "base" });
    const infos = collectDevices(this._hass, this._config, now).sort(byName);
    this._infos = infos;
    this._jobs = followJobs(infos, now);
    const jobs = infos.filter((i) => this._jobs.has(i.id));
    const rest = infos.filter((i) => !this._jobs.has(i.id));
    const bad = rest.filter((i) => LEVEL[i.status] === "alert").sort((a, b) => b.since.at - a.since.at || byName(a, b));
    const weak = rest.filter((i) => i.status === "weak").sort((a, b) => a.signal - b.signal);
    const updates = this._config.show_updates === false ? [] : infos.filter((i) => i.updateState === "available" && !this._jobs.has(i.id));
    const listed = new Set([...bad, ...weak, ...updates]);
    const others = rest.filter((i) => !listed.has(i));
    this._groups = {
      jobs,
      running: jobs.filter((i) => this._jobs.get(i.id) === "running"),
      offline: bad,
      weak,
      updates,
      others: [...others.filter((i) => i.status !== "unknown"), ...others.filter((i) => i.status === "unknown")],
    };
  }

  // Night: forced by illustration_theme, else Home Assistant's dark theme alone (a light theme keeps the day banner
  // after sunset).
  _night() {
    const mode = this._config.illustration_theme;
    if (mode === "night") return true;
    if (mode === "day") return false;
    return !!this._hass?.themes?.darkMode;
  }

  // "41 min", "3 h 12 min", "2 d".
  _duration(ms) {
    const m = Math.max(1, Math.round(ms / 60000));
    if (m < 60) return this._t("dur_min", { n: this._num(m) });
    const h = Math.floor(m / 60);
    if (h < 24) return [this._t("dur_h", { n: this._num(h) }), m % 60 ? this._t("dur_min", { n: this._num(m % 60) }) : ""].filter(Boolean).join(" ");
    if (h < 48) return this._t("dur_h", { n: this._num(h) });
    return this._t("dur_d", { n: this._num(Math.floor(h / 24)) });
  }

  _since(i) {
    return `${i.since.atLeast ? "> " : ""}${i.since.atLeast ? this._t("dur_h", { n: this._num(24) }) : this._duration(this._now() - i.since.at)}`;
  }

  _dbm(v) {
    return `${this._num(Math.round(v)).replace(/^-/, "−")} dBm`;
  }

  _icon(icon) {
    return icon.mdi ? `<ha-icon icon="${esc(icon.mdi)}"></ha-icon>` : svgIcon(icon.path);
  }

  _statusText(i) {
    if (i.status === "offline") return this._t("offline_for", { d: this._since(i) });
    if (i.status === "silent") return this._t("silent_for", { d: this._since(i) });
    if (i.status === "weak") return this._t("weak", { dbm: this._dbm(i.signal) });
    if (i.status === "asleep") return this._t("asleep");
    if (i.status === "unknown") return this._t("unknown");
    return this._t("online");
  }

  // The header's status, the colour of its badge: the updates being installed first, then what is wrong.
  _level() {
    const g = this._groups;
    if (!this._infos.length) return "na";
    return g.running.length ? "info" : g.offline.length ? "alert" : g.weak.length ? "warn" : "ok";
  }

  _pillText() {
    const g = this._groups;
    if (!this._infos.length) return this._t("no_devices_short");
    if (g.running.length) return g.jobs.length > 1 ? this._t("updating_n", { n: this._num(Math.min(g.jobs.length, g.jobs.length - g.running.length + 1)), total: this._num(g.jobs.length) }) : this._t("updating");
    const off = g.offline.filter((i) => i.status === "offline").length;
    if (off) return this._p("offline", off);
    if (g.offline.length) return this._p("silent", g.offline.length);
    if (g.weak.length) return this._p("weak_n", g.weak.length);
    return this._t("healthy");
  }

  _pill() {
    const text = this._pillText();
    return `<span class="bst s-${this._level()}" role="img" title="${esc(text)}" aria-label="${esc(text)}"><span class="dot"></span><span class="txt">${esc(text)}</span></span>`;
  }

  _statsText() {
    const g = this._groups;
    const parts = [this._p("devices", this._infos.length)];
    if (g.updates.length) parts.push(this._p("updates", g.updates.length));
    else if (!g.running.length && this._infos.some((i) => i.updateState === "done")) parts.push(this._t("up_to_date"));
    return parts;
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The banner's status pill, measured after each render and on a new width (in every language): it sits on the
  // title's row, right after the title, only when the whole title and the pill's whole label fit there; otherwise it
  // takes a line of its own under the subtitle (.below), the title whole on its row (cut only when it does not fit
  // alone) and the subtitle on one line. When the three lines do not fit in the banner above the ground strip, or
  // the label does not fit its line, the pill shows its dot alone (.dot-only): beside the title when the whole title
  // leaves it room, else under the subtitle.
  _measurePill() {
    for (const t of this.shadowRoot?.querySelectorAll?.(".head .titles, .header .titles, .mhead") || []) {
      const row = t.matches(".mhead") ? t : t.querySelector(".trow");
      const chips = row ? [...row.querySelectorAll(":scope > .bst")] : [];
      if (!chips[0]?.getBoundingClientRect) continue;
      t.classList.remove("below", "dot-only");
      const name = row.querySelector(".name, .title");
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const outer = (c) => c.getBoundingClientRect().width + (parseFloat(getComputedStyle(c).marginLeft) || 0) + (parseFloat(getComputedStyle(c).marginRight) || 0);
      const others = [...row.children].filter((c) => c !== name && !chips.includes(c) && c.getClientRects().length);
      const room = row.getBoundingClientRect().width - others.reduce((w, c) => w + outer(c) + gap, 0);
      const title = name && getComputedStyle(name).display !== "none" ? textWidth(name) + gap : 0;
      const pills = () => chips.reduce((w, c) => w + c.getBoundingClientRect().width, gap * (chips.length - 1));
      if (title + pills() <= room) continue;
      t.classList.add("below");
      const banner = t.closest(".banner") || t;
      const ground = banner.querySelector(".strip");
      const floor = ground ? ground.getBoundingClientRect().top : banner.getBoundingClientRect().bottom;
      const box = t.getBoundingClientRect();
      const whole = chips.every((c) => {
        const tx = c.querySelector(".txt");
        return !tx || tx.scrollWidth <= tx.clientWidth + 0.5;
      });
      if (whole && box.bottom <= floor + 0.5 && box.top >= banner.getBoundingClientRect().top - 0.5) continue;
      t.classList.add("dot-only");
      if (title + pills() <= room) t.classList.remove("below");
    }
  }

  _titleBlock() {
    const stats = this._statsText();
    return `<div class="badge s-${this._level()}">${svgIcon(ICONS.chip)}</div>
      <div class="titles">
        <div class="trow"><div class="name">${esc(this._config.title || "ESPHome")}</div>${this._pill()}</div>
        <div class="stats" title="${esc(stats.join(" · "))}">${stats.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
      </div>`;
  }

  _header() {
    if (this._config.illustration === false) return `<div class="header">${this._titleBlock()}${this._zoomButton("plain")}</div>`;
    const night = this._night();
    return `<div class="banner${night ? " night" : ""}">
      <div class="scene-box"><div class="scene-art"></div>${sceneSvg(this._scene(), night, this._sceneInfo())}</div>
      <div class="strip"></div>
      <div class="head">${this._titleBlock()}</div>${this._zoomButton(night ? "on-night" : "")}
    </div>`;
  }

  _scene() {
    return this._groups.running.length ? "upd" : this._groups.offline.length ? "off" : "ok";
  }

  // What the scene tells: the figure of its little display, and how far the updates are when it is known.
  _sceneInfo() {
    const { jobs, running, offline } = this._groups;
    if (running.length) return { count: `${this._num(jobs.length - running.length)}/${this._num(jobs.length)}`, percent: this._progress().pct ?? null };
    return { count: this._num(offline.length || this._infos.filter((i) => i.status !== "unknown").length) };
  }

  _bannerStyle() {
    return this._config.illustration === false ? BANNER_STYLE : `${BANNER_STYLE}${sceneStyle(this._scene(), this._night())}`;
  }

  _square(i, badge = "") {
    return `<span class="sq">${this._icon(i.icon)}${badge ? `<b>${svgIcon(badge)}</b>` : ""}</span>`;
  }

  // The last 24 hours in 48 half-hours, with the hours under it.
  _presence(i) {
    const slots = i.probe && presenceOf(this._hass, i.probe, i.probeIsStatus, this._now());
    if (!slots) return "";
    const now = this._now();
    const hour = (ms) => {
      try {
        const tz = this._hass.config?.time_zone;
        return new Intl.DateTimeFormat(this._loc(), { hour: "numeric", minute: "2-digit", ...(tz ? { timeZone: tz } : {}), ...this._hour12() }).format(new Date(ms));
      } catch (_e) {
        return "";
      }
    };
    return `<div class="pres" role="img" aria-label="${esc(this._t("last_24h"))}"><div class="slots">${slots.map((s) => `<i class="${s}"></i>`).join("")}</div>
      <div class="axis"><span>${esc(`${this._t("yesterday")} ${hour(now - DAY)}`)}</span><span>${esc(hour(now - DAY / 2))}</span><span>${esc(this._t("now"))}</span></div></div>`;
  }

  _hour12() {
    const f = this._hass.locale?.time_format;
    return f === "12" ? { hour12: true } : f === "24" ? { hourCycle: "h23" } : {};
  }

  // The signal over 24 hours, with the limit under which it is weak.
  _curve(i, w = 152) {
    const points = i.signalId ? curveOf(i.signalId, this._now()) : [];
    if (points.length < 2) return "";
    const limit = num(this._config.weak_signal) ?? WEAK_SIGNAL;
    const values = [...points.map((p) => p.v), limit];
    const max = Math.max(...values) + 2;
    const min = Math.min(...values) - 2;
    const y = (v) => ((max - v) / (max - min)) * 42;
    return `<svg class="curve" viewBox="0 0 ${w} 42" preserveAspectRatio="none" role="img" aria-label="${esc(`${this._t("signal")}, ${this._t("last_24h")}`)}">
      <line class="lim" x1="0" x2="${w}" y1="${y(limit).toFixed(1)}" y2="${y(limit).toFixed(1)}"/><polyline class="ln" points="${points.map((p) => `${(p.x * w).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")}"/></svg>`;
  }

  _where(i) {
    return [i.area, i.model].filter(Boolean).join(" · ");
  }

  _offlineTile(i) {
    const sub = i.status === "silent" ? [i.area, this._t("deep_sleep")] : [i.area, i.model, this._p("frozen", i.entities)];
    return `<button class="tile hot s-alert" data-key="o-${esc(i.id)}" data-node="${esc(i.id)}">
      <span class="top">${this._square(i, i.status === "silent" ? ICONS.sleep : ICONS.wifiOff)}
        <span class="col"><span class="nm">${esc(i.name)}</span><span class="sm">${esc(sub.filter(Boolean).join(" · "))}</span></span>
        <span class="since"><span class="big">${esc(this._since(i))}</span><span class="sm">${esc(this._t(i.status === "silent" ? "silent_state" : "offline_state"))}</span></span></span>
      ${this._presence(i)}
    </button>`;
  }

  _weakTile(i) {
    return `<button class="tile s-warn" data-key="w-${esc(i.id)}" data-node="${esc(i.id)}"><span class="top">${this._square(i)}
      <span class="col"><span class="nm">${esc(i.name)}</span><span class="sm ctx">${esc(this._t("weak", { dbm: this._dbm(i.signal) }))}</span></span>${this._curve(i)}</span></button>`;
  }

  _line(i, level, right) {
    return `<button class="line s-${level}" data-key="l-${esc(i.id)}" data-node="${esc(i.id)}">${this._icon(i.icon)}<span class="nm">${esc(i.name)}</span><span class="sm right">${right}</span></button>`;
  }

  // The devices past the first ones, one line each.
  _more(list, level, key) {
    if (!list.length) return "";
    return `<div class="tile s-${level}" data-key="${key}"><div class="lines">${list
      .map((i) => this._line(i, level, `<span class="ctx">${esc(level === "warn" ? this._dbm(i.signal) : `${this._t(i.status === "silent" ? "silent_state" : "offline_state")} · ${this._since(i)}`)}</span>`))
      .join("")}</div></div>`;
  }

  _versions(i) {
    const a = i.update.attributes || {};
    return [a.installed_version ? esc(a.installed_version) : "", a.latest_version ? `<b>${esc(a.latest_version)}</b>` : ""].filter(Boolean).join(" → ");
  }

  _updatesTile() {
    const list = this._groups.updates;
    if (!list.length) return "";
    const ready = list.filter((i) => i.installable && i.status !== "offline");
    const button = ready.length ? `<button class="btn primary" data-action="ask-all">${esc(this._t(ready.length > 1 ? "install_all" : "install"))}</button>` : "";
    return `<div class="tile s-info" data-key="updates">
      <div class="top"><span class="sq">${svgIcon(ICONS.update)}</span><span class="col"><span class="nm">${esc(this._p("updates", list.length))}</span>${
        ready.length ? `<span class="sm">${esc(this._t("restarts"))}</span>` : ""
      }</span>${button}</div>
      <div class="lines">${list.map((i) => this._line(i, "info", this._versions(i))).join("")}</div>
    </div>`;
  }

  // The bar of the updates being installed: the percentage of the only one that gives it, else the updates done among
  // all, else a bar that only says it is working (Home Assistant has no percentage from the ESPHome dashboard).
  _progress() {
    const { jobs, running } = this._groups;
    const one = jobs.length === 1 ? running[0] : null;
    if (one?.percent !== null && one?.percent !== undefined) return { pct: one.percent, text: this._pct(one.percent) };
    if (!one) {
      const done = jobs.length - running.length;
      const partial = running.reduce((s, i) => s + (i.percent ?? 0), 0) / 100;
      return { pct: ((done + partial) / jobs.length) * 100, text: `${this._num(done)} / ${this._num(jobs.length)}` };
    }
    return { pct: null, text: "" };
  }

  _pct(v) {
    try {
      return new Intl.NumberFormat(this._loc(), { style: "percent", maximumFractionDigits: 0 }).format(v / 100);
    } catch (_e) {
      return `${Math.round(v)}%`;
    }
  }

  _bar(p) {
    return p.pct ? `<span class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p.pct)}"><b style="width:${p.pct.toFixed(1)}%"></b></span>` : '<span class="bar wait" role="progressbar"><b></b></span>';
  }

  _jobsTile() {
    const { jobs, running } = this._groups;
    if (!running.length) return "";
    const p = this._progress();
    const one = jobs.length === 1 ? jobs[0] : null;
    const sub = one ? (one.status === "offline" ? "restarting" : "installing") : "restarts";
    const right = (i) => {
      if (this._jobs.get(i.id) === "done") return `<span class="ctx">${esc(this._t("done"))}</span>`;
      if (i.status === "offline") return esc(this._t("restarting"));
      return esc(i.percent !== null ? this._pct(i.percent) : this._t("in_progress"));
    };
    return `<div class="tile hot s-info" data-key="jobs">
      <div class="top">${one ? this._square(one, ICONS.update) : `<span class="sq">${svgIcon(ICONS.update)}</span>`}
        <span class="col"><span class="nm">${esc(one ? one.name : this._t("updates_running"))}</span><span class="sm">${esc(this._t(sub))}</span></span>
        ${p.text ? `<span class="big">${esc(p.text)}</span>` : ""}</div>
      ${this._bar(p)}
      ${one ? "" : `<div class="lines">${jobs.map((i) => this._line(i, this._jobs.get(i.id) === "done" ? "ok" : "info", right(i))).join("")}</div>`}
    </div>`;
  }

  _bars(i) {
    if (i.signal === null) return "";
    const n = signalBars(i.signal);
    return `<svg class="bars" viewBox="0 0 18 14" role="img" aria-label="${esc(this._dbm(i.signal))}">${[5, 8, 11, 14].map((h, k) => `<rect${k < n ? "" : ' class="no"'} x="${k * 4.8}" y="${14 - h}" width="3.4" height="${h}" rx="1"/>`).join("")}</svg>`;
  }

  // The devices with nothing to say: a row of icons, or their tiles once unfolded.
  _othersTile() {
    const list = this._groups.others;
    if (!list.length || this._config.show_healthy === false) return "";
    const open = this._open ?? this._config.expanded === true;
    const n = list.filter((i) => i.status !== "unknown").length;
    const sub = (i) => [i.area, i.status === "ok" ? (i.uptime !== null ? this._duration(i.uptime) : "") : this._statusText(i)].filter(Boolean).join(" · ");
    const body = open
      ? `<div class="grid">${list
          .map(
            (i) => `<button class="dev s-${LEVEL[i.status]}" data-key="d-${esc(i.id)}" data-node="${esc(i.id)}"><span class="up">${this._icon(i.icon)}${this._bars(i)}</span>
          <span><span class="nm">${esc(i.name)}</span><br><span class="sm">${esc(sub(i))}</span></span></button>`,
          )
          .join("")}</div>`
      : `<div class="dots">${list.map((i) => `<button class="ci s-${LEVEL[i.status]}" data-key="c-${esc(i.id)}" data-node="${esc(i.id)}" title="${esc(i.name)}" aria-label="${esc(`${i.name}, ${this._statusText(i)}`)}">${this._icon(i.icon)}</button>`).join("")}</div>`;
    return `<div class="tile s-ok" data-key="others"><button class="foldhd" data-action="fold" aria-expanded="${open}"><span class="nm">${esc(n ? this._p("quiet", n) : this._p("devices", list.length))}</span>${svgIcon(ICONS.chevron)}</button>${body}</div>`;
  }

  _body() {
    const g = this._groups;
    if (!this._infos.length) return `<div class="content"><span class="sm">${esc(this._t("no_devices_short"))}</span></div>`;
    return `<div class="content">
      ${this._error ? `<div class="note s-alert" role="alert">${esc(this._error)}</div>` : ""}
      ${this._jobsTile()}
      ${g.offline.slice(0, OFFLINE_WHOLE).map((i) => this._offlineTile(i)).join("")}
      ${this._more(g.offline.slice(OFFLINE_WHOLE), "alert", "more-off")}
      ${g.weak.slice(0, WEAK_WHOLE).map((i) => this._weakTile(i)).join("")}
      ${this._more(g.weak.slice(WEAK_WHOLE), "warn", "more-weak")}
      ${this._updatesTile()}
      ${this._othersTile()}
    </div>`;
  }

  _noDevices() {
    return `<style>${COMMON_STYLE}</style><ha-card><div class="warning">${esc(this._t("no_devices"))}</div></ha-card>`;
  }

  // Nothing to show at all: no device, and none left out by the options either.
  _isEmpty() {
    return !this._infos.length && !esphomeDevices(this._hass).length;
  }

  _render() {
    if (this._isEmpty()) return this._noDevices();
    const popup = this._detailHtml();
    return `<style>${COMMON_STYLE}${this._bannerStyle()}${FULL_STYLE}${this._extraStyle()}</style>
      <ha-card${popup ? ' class="pop"' : ""}>
        ${this._header()}
        ${this._body()}
        ${popup}
      </ha-card>`;
  }

  _extraStyle() {
    return "";
  }

  // The full card has no detail button.
  _zoomButton() {
    return "";
  }

  _dialog(level, head, body, actions) {
    const close = esc(this._t("close"));
    return `<div class="backdrop" data-action="backdrop">
      <div class="modal s-${level}" role="dialog" aria-modal="true" aria-labelledby="eh-dlg-title">
        <div class="mhead">${head}<button class="close" data-action="close" title="${close}" aria-label="${close}">${svgIcon(ICONS.close)}</button></div>
        ${body}
        <div class="actions">${actions}</div>
      </div>
    </div>`;
  }

  _button(action, text, { icon = "", primary = false, attr = "" } = {}) {
    return `<button class="btn${primary ? " primary" : ""}" ${attr || `data-action="${action}"`}>${icon ? svgIcon(icon) : ""}<span>${esc(text)}</span></button>`;
  }

  _ready() {
    return this._groups.updates.filter((i) => i.installable && i.status !== "offline");
  }

  _detailHtml() {
    if (!this._detail) return "";
    if (this._detail === ASK_ALL) {
      const list = this._ready();
      if (!list.length) return "";
      return this._dialog(
        "info",
        `<span class="sq">${svgIcon(ICONS.update)}</span><div><h3 id="eh-dlg-title">${esc(this._t("ask_all"))}</h3></div>`,
        `<div class="sm">${esc(this._t("restarts"))}</div><div class="lines">${list.map((i) => `<div class="line s-info">${this._icon(i.icon)}<span class="nm">${esc(i.name)}</span><span class="sm right">${this._versions(i)}</span></div>`).join("")}</div>`,
        this._button("close", this._t("cancel")) + this._button("install-all", this._t("install"), { primary: true }),
      );
    }
    const i = this._infos.find((x) => x.id === this._detail);
    if (!i) return "";
    const level = this._jobs.get(i.id) === "running" ? "info" : LEVEL[i.status];
    const head = `${this._square(i)}<div><h3 id="eh-dlg-title">${esc(i.name)}</h3><div class="sm ctx">${esc(level === "info" ? this._t("updating") : this._statusText(i))}</div></div>`;
    if (this._ask)
      return this._dialog(
        "info",
        head,
        `<div>${esc(this._t(this._ask === "restart" ? "ask_restart" : "ask_update", { name: i.name }))}</div>`,
        this._button("unask", this._t("cancel")) + this._button(this._ask, this._t(this._ask === "restart" ? "restart" : "install"), { primary: true }),
      );
    const visit = /^https?:\/\//.test(i.device.configuration_url || "") ? i.device.configuration_url : null;
    const facts = [
      [this._t("area"), i.area],
      [this._t("board"), i.model],
      ["ESPHome", i.device.sw_version],
      [this._t("signal"), i.signal !== null ? this._dbm(i.signal) : null],
      [this._t("uptime"), i.uptime !== null ? this._duration(i.uptime) : null],
      [this._t("last_news"), i.deepSleep && i.lastNews ? this._duration(this._now() - i.lastNews) : null],
      ["IP", i.ip],
    ].filter(([, v]) => v);
    const canUpdate = i.updateState === "available" && i.installable && i.status !== "offline" && level !== "info";
    return this._dialog(
      level,
      head,
      `${this._error ? `<div class="note s-alert" role="alert">${esc(this._error)}</div>` : ""}${this._presence(i)}${this._curve(i, 380)}
        ${canUpdate ? `<div class="sm">${esc(this._p("updates", 1))} · ${this._versions(i)}</div>` : ""}
        <dl class="facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`,
      [
        i.restart && level !== "info" ? this._button("ask-restart", this._t("restart"), { icon: ICONS.restart }) : "",
        visit && i.status !== "offline" ? this._button("visit", this._t("visit"), { icon: ICONS.web }) : "",
        this._button("nav", this._t("open_device"), { icon: ICONS.open, primary: !canUpdate, attr: `data-nav="/config/devices/device/${esc(i.device.id)}"` }),
        canUpdate ? this._button("ask-install", this._t("install"), { icon: ICONS.update, primary: true }) : "",
      ].join(""),
    );
  }

  // Opens a popup; from the keyboard (no click count), the focus goes to its close button.
  _openDetail(id, keyboard = false) {
    this._detail = id;
    this._ask = null;
    this._error = null;
    window.addEventListener("keydown", this._onKey);
    this._update(this._sig);
    if (keyboard) this.shadowRoot.querySelector?.(".modal .close")?.focus({ preventScroll: true });
  }

  _closeDetail(refocus) {
    if (!this._detail) return;
    const opener = this._opener;
    this._detail = null;
    this._ask = null;
    this._opener = null;
    window.removeEventListener("keydown", this._onKey);
    this._update(this._sig);
    if (refocus && opener?.isConnected) opener.focus?.({ preventScroll: true });
  }

  // Calls an action; what Home Assistant refuses is told in the card. An update answers only once it is installed.
  async _call(domain, service, entity_id) {
    this._error = null;
    try {
      await this._hass.callService(domain, service, { entity_id });
    } catch (err) {
      this._error = this._t("failed", { msg: err?.message || String(err) });
      this._update();
    }
  }

  // One call for every update: Home Assistant and the ESPHome dashboard queue the builds by themselves, and go on when
  // the page is closed.
  _install(list) {
    if (list.length) this._call("update", "install", list.map((i) => i.update.entity_id));
  }

  _action(name, ev) {
    const i = this._infos.find((x) => x.id === this._detail);
    if (name === "fold") {
      this._open = !(this._open ?? this._config.expanded === true);
      this._update(this._sig);
    } else if (name === "ask-all") this._openDetail(ASK_ALL, ev.detail === 0);
    else if (name === "install-all") {
      const list = this._ready();
      this._closeDetail(false);
      this._install(list);
    } else if (name === "ask-restart" || name === "ask-install" || name === "unask") {
      this._ask = name === "unask" ? null : name.slice(4);
      this._update(this._sig);
    } else if (name === "restart" || name === "install") {
      this._closeDetail(false);
      if (name === "install" && i) this._install([i]);
      else if (i?.restart) this._call("button", "press", i.restart);
    } else if (name === "visit" && i) window.open(i.device.configuration_url, "_blank", "noopener");
  }

  _click(ev) {
    const path = ev.composedPath();
    const action = path.find((n) => n.dataset?.action);
    const nav = path.find((n) => n.dataset?.nav);
    if (nav) {
      this._closeDetail(false);
      navigate(nav.dataset.nav);
      return;
    }
    if (this._detail && (action?.dataset.action === "close" || action?.dataset.action === "backdrop")) {
      // While the popup is open, its close buttons and the backdrop close it; a click in it does nothing else.
      if (action.dataset.action === "close" || path[0] === action) this._closeDetail(true);
      return;
    }
    if (action) {
      this._opener = this._detail ? this._opener : action;
      this._action(action.dataset.action, ev);
      return;
    }
    const node = !this._detail && path.find((n) => n.dataset?.node);
    if (node) {
      this._opener = node;
      this._openDetail(node.dataset.node, ev.detail === 0);
    }
  }
}
