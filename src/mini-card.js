// ---------------------------------------------------------------------------
// The mini card: the banner and one line when something needs a look; its detail button unfolds the full card
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { esc, svgIcon } from "./helpers.js";
import { inDialog, watchOutside } from "./shadow-dom-patching.js";
import { COMMON_STYLE, MINI_STYLE, ZOOM_STYLE } from "./styles.js";
import { EsphomeCard } from "./full-card.js";

export class EsphomeMiniCard extends EsphomeCard {
  constructor() {
    super();
    this._zoomed = false;
    this._onFold = (ev) => {
      // The click that closed the device popup only closes the popup.
      if (this._detailClosedBy === ev) return;
      if (this._zoomed && !inDialog(ev)) this._setZoom(false);
    };
  }

  static getConfigElement() {
    return document.createElement("esphome-mini-card-editor");
  }

  connectedCallback() {
    super.connectedCallback();
    (this._foldWatch ??= watchOutside(this, (ev) => this._onFold(ev))).on();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._foldWatch?.off();
    this._zoomed = false;
  }

  getCardSize() {
    return this._zoomed ? super.getCardSize() : 2;
  }

  getGridOptions() {
    return this._zoomed ? super.getGridOptions() : { columns: 6, min_columns: 6 };
  }

  _setZoom(zoomed) {
    this._zoomed = zoomed;
    if (!zoomed) {
      this._detail = null;
      this._ask = null;
      this._open = null;
      window.removeEventListener("keydown", this._onKey);
    }
    this._update(this._sig);
  }

  _click(ev) {
    if (!this._detail && ev.composedPath().some((n) => n.classList?.contains("zoom"))) {
      ev.stopPropagation();
      this._setZoom(!this._zoomed);
      if (ev.detail === 0) this.shadowRoot.querySelector(".zoom")?.focus({ preventScroll: true });
      return;
    }
    super._click(ev);
  }

  _isFolded() {
    return !this._zoomed;
  }

  _extraStyle() {
    return this._zoomed ? ZOOM_STYLE : "";
  }

  _zoomButton(cls = "") {
    if (this._config.zoom === false) return "";
    const z = this._zoomed;
    const label = esc(this._t(z ? "zoom_out" : "zoom_in"));
    return `<button class="zoom ${cls}" title="${label}" aria-label="${label}" aria-expanded="${z}">${svgIcon(z ? ICONS.collapse : ICONS.expand)}</button>`;
  }

  // The one line under the banner: the updates being installed, else the first problem; nothing when all is well.
  _oneLine() {
    const { jobs, running, offline, weak } = this._groups;
    if (running.length) {
      const p = this._progress();
      const name = jobs.length === 1 ? running[0].name : this._t("updates_running");
      return `<div class="row one upd s-info">${jobs.length === 1 ? this._icon(running[0].icon) : svgIcon(ICONS.update)}<span class="nm" title="${esc(name)}">${esc(name)}</span>${this._bar(p)}${p.text ? `<span class="sm ctx">${esc(p.text)}</span>` : ""}</div>`;
    }
    const i = offline[0] || weak[0];
    if (!i) return "";
    return `<div class="row one s-${offline.length ? "alert" : "warn"}">${this._icon(i.icon)}<span class="nm" title="${esc(i.name)}">${esc(i.name)}</span><span class="sm ctx right"><span class="long">${esc(this._statusText(i))}</span><span class="short">${esc(i.status === "weak" ? this._dbm(i.signal) : this._since(i))}</span></span></div>`;
  }

  _render() {
    if (this._zoomed) return super._render();
    if (this._isEmpty()) return this._noDevices();
    const classic = this._config.illustration === false;
    const line = this._oneLine();
    return `<style>${COMMON_STYLE}${this._bannerStyle()}${MINI_STYLE}${ZOOM_STYLE}</style>
      <ha-card>${this._header()}${line || (classic ? '<div class="one"></div>' : "")}</ha-card>`;
  }
}
