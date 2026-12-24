// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

export const COMMON_STYLE = `
  :host([hide-title]) .titles .name, :host([hide-subtitle]) .titles > .stats { display: none; }
  :host { --eh-ok: var(--success-color, #43a047); --eh-warn: var(--warning-color, #ffa600); --eh-alert: var(--error-color, #db4437);
          --eh-info: var(--info-color, #1e88e5); --eh-sleep: #8e44ad; --eh-idle: var(--disabled-color, #9e9e9e);
          --eh-tile: var(--secondary-background-color, #f1f1f1); --eh-line: color-mix(in srgb, var(--divider-color, rgba(127,127,127,.2)) 80%, transparent);
          display: block; min-width: 0; }
  ha-card { overflow: hidden; position: relative; container-type: inline-size; }
  /* A size container has no width of its own content: in a parent sized by its content the card would fall to a
     few pixels. This empty grid gives it a natural width of 400 px without any minimum. */
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, 400px); height: 0; }
  .icon { width: 20px; height: 20px; fill: currentColor; flex: none; display: block; }
  ha-icon { --mdc-icon-size: 20px; flex: none; }
  button { all: unset; box-sizing: border-box; cursor: pointer; }
  button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  /* --c is a state's colour, --ct the same made readable as a text. */
  .s-ok { --c: var(--eh-ok); } .s-warn { --c: var(--eh-warn); } .s-alert { --c: var(--eh-alert); } .s-info { --c: var(--eh-info); }
  .s-sleep { --c: var(--eh-sleep); } .s-na { --c: var(--eh-idle); }
  .s-ok, .s-warn, .s-alert, .s-info, .s-sleep, .s-na { --ct: color-mix(in srgb, var(--c) 55%, var(--primary-text-color, #212121)); }
  .ctx { color: var(--ct); }
  .warning { padding: 16px; --c: var(--eh-warn); color: color-mix(in srgb, var(--c) 40%, var(--primary-text-color, #212121)); }
`;

// The width of an element's whole text in its own font, in fractional pixels (scrollWidth is rounded).
export let textCtx;
export const textWidth = (el) => {
  const cs = getComputedStyle(el);
  textCtx ??= document.createElement("canvas").getContext?.("2d");
  if (!textCtx) return el.scrollWidth;
  textCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
  return Math.max(el.scrollWidth, textCtx.measureText(el.textContent.trim()).width + pad);
};

// The status pill (a dot and its label), beside the title or under the subtitle (see _fitPill).
export const PILL_STYLE = `
  .bst { flex: none; display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500;
         line-height: 16px; white-space: nowrap; box-sizing: border-box; max-width: 100%; overflow: hidden;
         background: color-mix(in srgb, var(--c) 15%, transparent); color: color-mix(in srgb, var(--c) 40%, var(--primary-text-color, #212121)); }
  .banner .bst { background: rgba(255,255,255,.82); color: #10273b; }
  .banner.night .bst { background: rgba(8,18,38,.6); color: #ffffff; }
  .bst .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
  .bst .txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  @container (max-width: 200px) { .bst { padding: 4px; } .bst .txt { display: none; } }
`;

// The illustrated header, the same on both cards: 90 px, the title on the wall at its left, the workbench at its right
// down to a 10 px printed circuit board edge to edge. The scene is anchored to the right edge: a narrower card shows
// less of it (the laptop first, then the soldering iron go), and none under 236 px.
export const BANNER_STYLE = `
  .banner { position: relative; height: 90px; overflow: hidden; --strip-h: 10px; --scene-w: 258px; --shift: 0px;
            --sky-text: #10273b; --sky-muted: #33495c; background: var(--wall); }
  .banner.night { --sky-text: #ffffff; --sky-muted: #d5dde6; }
  .banner .scene-box { position: absolute; right: 0; top: 0; height: 80px; width: var(--scene-w); overflow: hidden;
                       -webkit-mask-image: linear-gradient(90deg, transparent, #000 var(--fade, 0px)); mask-image: linear-gradient(90deg, transparent, #000 var(--fade, 0px)); }
  .banner .scene { position: absolute; right: calc(-1 * var(--shift)); top: 0; width: 520px; height: 80px; font-family: Roboto, Arial, sans-serif; }
  .strip { position: absolute; left: 0; right: 0; bottom: 0; height: var(--strip-h); background: var(--ground) right 0 top 0 / 52px 10px repeat-x; }
  /* Data running along the board. */
  .strip::after { content: ""; position: absolute; left: 0; top: 3px; width: 6px; height: 2px; border-radius: 1px; background: #fff3c0; opacity: .85;
                  box-shadow: 104px 0 #fff3c0, 208px 0 #fff3c0, 312px 0 #fff3c0, 416px 0 #fff3c0, 520px 0 #fff3c0, 624px 0 #fff3c0; animation: eh-run 3s linear infinite; }
  .head { position: absolute; z-index: 1; left: 0; top: 0; bottom: var(--strip-h); box-sizing: border-box; right: calc(var(--scene-w) + 2px);
          display: flex; align-items: center; gap: 10px; padding: 6px 0 6px 12px; min-width: 0; color: var(--sky-text); }
  .badge { width: 40px; height: 40px; flex: none; border-radius: 50%; display: grid; place-items: center; color: var(--c); background: rgba(255,255,255,.8); }
  .night .badge { background: rgba(8,18,38,.6); }
  .badge .icon { width: 24px; height: 24px; }
  .titles { flex: 1 1 0; min-width: 0; overflow: hidden; display: flex; flex-direction: column; }
  /* The title row: the name, then the status pill right after it, when the whole name and the pill's whole label
     fit there (measured, see _fitPill); otherwise the pill takes a line of its own under the subtitle, which keeps
     one line, and when that does not fit above the strip (or on the narrowest cards) only its dot stays. */
  .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .trow > .name { flex: 0 1 auto; min-width: 4.5ch; }
${PILL_STYLE}  .titles.below .trow { display: contents; }
  .titles.below .bst { order: 2; align-self: flex-start; margin-top: 2px; }
  .titles.below .stats { order: 1; max-height: 16px; }
  .titles.dot-only .bst { padding: 4px; } .titles.dot-only .bst .txt { display: none; }
  .name { font-size: 16px; font-weight: 500; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* The statistics on two lines at most: a part that does not fit goes to a third line, clipped away; the "·" that
     starts a line sits in the negative margin, clipped too. */
  .stats { display: flex; flex-wrap: wrap; max-height: 32px; overflow: hidden; margin-left: -10px; font-size: 12px; line-height: 16px; color: var(--sky-muted); }
  .stats span { white-space: nowrap; }
  .stats span::before { content: "·"; display: inline-block; width: 10px; text-align: center; }
  @container (max-width: 459px) { .banner { --scene-w: 190px; --fade: 12px; } }
  @container (max-width: 399px) { .banner { --scene-w: 146px; --shift: 38px; } }
  @container (max-width: 319px) { .banner { --scene-w: 96px; --shift: 88px; } }
  @container (max-width: 279px) { .banner .scene-box { display: none; } .banner { --scene-w: 0px; } .banner:has(> .zoom) { --scene-w: 30px; } }

  /* ── Animations (each one a divisor of 6 s) ── */
  .scene .caret { animation: eh-caret 1s steps(1) infinite; }
  .scene .ota { transform-box: fill-box; transform-origin: 0 50%; animation: eh-ota 3s ease-in-out infinite; }
  .scene .glow { animation: eh-glow 1.5s ease-in-out infinite; }
  .scene .oled { animation: eh-oled 3s ease-in-out infinite; }
  .scene .arc { animation: eh-arc 2s ease-in-out infinite; } .scene .a1 { animation-delay: .25s; } .scene .a2 { animation-delay: .5s; }
  @keyframes eh-caret { 50% { opacity: 0; } }
  @keyframes eh-ota { from { transform: scaleX(.05); } 85%, to { transform: scaleX(1); } }
  @keyframes eh-glow { 50% { opacity: .75; } }
  @keyframes eh-oled { 50% { opacity: .6; } }
  @keyframes eh-arc { 0%, 60%, 100% { opacity: 1; } 30% { opacity: .3; } }
  @keyframes eh-run { from { transform: translateX(-104px); } to { transform: none; } }
  @media (prefers-reduced-motion: reduce) {
    .scene *, .strip::after { animation: none !important; }
    .strip::after { display: none; }
  }

  /* ── Classic header (illustration: false) ── */
  .header { display: flex; align-items: center; gap: 10px; padding: 12px 14px 0; }
  .header .badge { background: color-mix(in srgb, var(--c) 16%, transparent); }
  .header .stats { color: var(--secondary-text-color); }
`;

// A line of the mini card or of a tile: the device's icon, its name, what is said of it.
export const ROW_STYLE = `
  .row { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .row > .icon, .row > ha-icon { color: var(--ct); }
  .nm { flex: 1 1 auto; min-width: 0; font-size: 14px; font-weight: 500; line-height: 18px; color: var(--primary-text-color); overflow: hidden; text-overflow: ellipsis; }
  .sm { font-size: 12px; line-height: 16px; color: var(--secondary-text-color); }
  .sm.ctx { color: var(--ct); }
  .right { flex: 0 1 auto; min-width: 0; text-align: right; font-variant-numeric: tabular-nums; }
  .bar { height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--primary-text-color, #212121) 16%, transparent); overflow: hidden; }
  .bar > b { display: block; height: 100%; border-radius: 3px; background: var(--c); transition: width .4s; }
  .bar.wait > b { width: 34%; animation: eh-wait 2s ease-in-out infinite alternate; }
  @keyframes eh-wait { to { transform: translateX(194%); } }
  @media (prefers-reduced-motion: reduce) { .bar.wait > b { width: 100%; opacity: .5; animation: none; } }
`;

export const FULL_STYLE = `
${ROW_STYLE}  .content { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .tile { display: flex; flex-direction: column; min-width: 0; width: 100%; box-sizing: border-box; padding: 12px; border-radius: 10px; background: var(--eh-tile); }
  button.tile:hover, .line:hover, .dev:hover { background: color-mix(in srgb, var(--c) 10%, var(--eh-tile)); }
  /* What cannot wait is outlined: a device offline, the updates being installed. */
  .tile.hot { box-shadow: inset 0 0 0 1.5px var(--c); background: color-mix(in srgb, var(--c) 9%, var(--eh-tile)); gap: 12px; }
  .top { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .sq { position: relative; flex: none; width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; color: var(--ct);
        background: color-mix(in srgb, var(--c) 17%, transparent); }
  .sq .icon { width: 24px; height: 24px; } .sq ha-icon { --mdc-icon-size: 24px; }
  .sq > b { position: absolute; right: -5px; bottom: -5px; width: 18px; height: 18px; border-radius: 50%; display: grid; place-items: center; color: #fff;
            background: var(--c); box-shadow: 0 0 0 2px var(--eh-tile); }
  .sq > b .icon { width: 12px; height: 12px; }
  .col { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; }
  .col .nm { overflow-wrap: break-word; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
  .hot .col .nm { font-size: 16px; line-height: 20px; }
  .since { flex: none; max-width: 45%; text-align: right; display: flex; flex-direction: column; }
  .big { font-size: 18px; font-weight: 700; line-height: 22px; color: var(--ct); font-variant-numeric: tabular-nums; }
  /* The last 24 hours, by half-hours. */
  .pres { display: flex; flex-direction: column; gap: 4px; }
  .slots { display: flex; gap: 2px; height: 16px; }
  .slots i { flex: 1 1 0; min-width: 0; border-radius: 2px; background: var(--eh-ok); opacity: .55; }
  .slots i.off { background: var(--eh-alert); opacity: 1; } .slots i.none { background: var(--eh-idle); opacity: .25; }
  .axis { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; line-height: 14px; color: var(--secondary-text-color); }
  .axis span { white-space: nowrap; }
  .curve { flex: 0 1 152px; min-width: 60px; height: 42px; overflow: visible; }
  .curve .lim { stroke: var(--secondary-text-color); stroke-dasharray: 3 4; opacity: .6; vector-effect: non-scaling-stroke; }
  .curve .ln { fill: none; stroke: var(--c); stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .lines { display: flex; flex-direction: column; margin: 10px 0 -8px; }
  .hot > .lines { margin-top: -4px; }
  .lines:first-child { margin-top: -8px; }
  .line { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 2px; border-top: 1px solid var(--eh-line); }
  .lines:first-child > .line:first-child { border-top: 0; }
  .line > .icon, .line > ha-icon { color: var(--ct); }
  @container (max-width: 340px) { .line { flex-wrap: wrap; row-gap: 0; } .line .nm { flex-basis: 96px; min-width: 96px; } .line .right { margin-left: auto; } }
  .line b { font-weight: 700; color: var(--ct); }
  .foldhd { display: flex; align-items: center; gap: 8px; width: 100%; }
  .foldhd .icon { color: var(--secondary-text-color); transition: transform .2s ease; }
  .foldhd[aria-expanded="false"] .icon { transform: rotate(-90deg); }
  .dots { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .ci { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: var(--ct); background: color-mix(in srgb, var(--c) 17%, transparent); }
  .ci:hover { background: color-mix(in srgb, var(--c) 28%, transparent); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); gap: 8px; margin-top: 10px; }
  .dev { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 10px; border-radius: 10px;
         box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-text-color, #212121) 12%, transparent); }
  .dev .up { display: flex; justify-content: space-between; align-items: center; color: var(--ct); }
  .dev .nm { flex: none; font-size: 13px; line-height: 17px; overflow-wrap: break-word; }
  .bars { width: 18px; height: 14px; fill: var(--c); } .bars .no { fill: var(--primary-text-color); opacity: .2; }
  .note { font-size: 12px; line-height: 1.35; color: var(--ct); overflow-wrap: anywhere; }

  /* ── Buttons: no filled button (ha-* charter) ── */
  .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  .btn { flex: none; display: inline-flex; align-items: center; gap: 6px; border-radius: 18px; padding: 7px 13px; font-size: 13px; font-weight: 500; line-height: 16px;
         max-width: 100%; background: transparent; border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); color: var(--primary-text-color); }
  .btn:hover { background: color-mix(in srgb, var(--c, var(--eh-info)) 8%, transparent); }
  .btn.primary { border-color: color-mix(in srgb, var(--c) 60%, transparent); color: var(--ct); }
  .btn .icon { width: 16px; height: 16px; }
  @container (max-width: 340px) { .top { flex-wrap: wrap; } .top > .btn { margin-left: auto; } .top > .col { min-width: 100px; } .top > .curve { flex: 1 1 100%; } .top > .since { flex: 1 1 100%; max-width: none; flex-direction: row; align-items: baseline; justify-content: space-between; } }

  /* ── Popup, at the top of the card ── */
  .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.4); display: flex; align-items: flex-start; justify-content: center;
              padding-top: 10px; box-sizing: border-box; z-index: 9; border-radius: inherit; }
  .modal { background: var(--card-background-color, #fff); color: var(--primary-text-color); width: min(94%, 400px); max-height: calc(100% - 20px);
           overflow: auto; box-sizing: border-box; border-radius: 14px; padding: 14px; box-shadow: 0 8px 30px rgba(0,0,0,.35);
           display: flex; flex-direction: column; gap: 12px; }
  /* A folded mini card or a card with little to show would cut the popup: it grows while the popup is open. */
  ha-card.pop { min-height: 440px; }
  .mhead { display: flex; align-items: center; gap: 12px; }
  .mhead > div { flex: 1 1 auto; min-width: 0; }
  .mhead h3 { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.3; overflow-wrap: anywhere; }
  .close { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; align-self: flex-start;
           color: var(--secondary-text-color); box-shadow: inset 0 0 0 1px var(--divider-color, rgba(127,127,127,.3)); }
  .close:hover { color: var(--primary-text-color); background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent); }
  .close .icon { width: 16px; height: 16px; }
  .facts { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 5px 12px; margin: 0; font-size: 13px; }
  .facts dt { color: var(--secondary-text-color); }
  .facts dd { margin: 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
  .modal .curve { flex: none; width: 100%; }
`;

// The folded mini card: the banner, then one line when something needs a look.
export const MINI_STYLE = `
${ROW_STYLE}  .one { box-sizing: border-box; padding: 10px 12px; }
  .one .nm { white-space: nowrap; }
  .one .short { display: none; }
  @container (max-width: 319px) { .one .long { display: none; } .one .short { display: inline; } }
  .one .right { flex: none; }
  .one.upd .nm { flex: 0 1 auto; } .one.upd .bar { flex: 1 1 40%; }
`;

// The detail button of the mini card, frosted over the scene.
export const ZOOM_STYLE = `
  .zoom { all: unset; position: absolute; z-index: 2; top: 6px; right: 6px; cursor: pointer; width: 24px; height: 24px; border-radius: 50%;
          display: grid; place-items: center; color: #33506b; background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7);
          backdrop-filter: blur(4px); }
  .zoom:hover { background: rgba(255,255,255,.75); }
  .zoom.on-night { color: #ffffff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .zoom.on-night:hover { background: rgba(255,255,255,.22); }
  .zoom.plain { color: var(--secondary-text-color); background: none; box-shadow: inset 0 0 0 1px var(--divider-color, rgba(127,127,127,.3)); top: 18px; right: 12px; }
  .zoom .icon { width: 16px; height: 16px; }
  .zoom:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  .header { position: relative; padding-right: 48px; }
`;
