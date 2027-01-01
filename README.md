# ha-esphome-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-esphome-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-esphome-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-esphome-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-esphome-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-esphome-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-esphome-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-esphome-card)](https://github.com/juju35/ha-esphome-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-esphome-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/images/icon.svg" alt="ESPHome Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-esphome-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://esphome.io"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/images/esphome-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/images/esphome.png" alt="ESPHome" height="40"></picture></a>
</p>

Your **ESPHome devices** at a glance in Home Assistant: the ones that are **offline** and since when, the ones whose **Wi-Fi gets weak**, the **updates** to install and their progress, under an illustrated workbench. When all is well, the card says so and stays small.

It is built on top of Home Assistant's [ESPHome integration](https://www.home-assistant.io/integrations/esphome/): add the card, and your devices are **found automatically**, whatever their names.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-esphome-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [ESPHome Card](#esphome-card) | `custom:esphome-card` | Every device, what is wrong first. A click opens the detail of a device. |
| [ESPHome Mini Card](#esphome-mini-card) | `custom:esphome-mini-card` | The header and one line when something needs a look, with a zoom to the full card. |

| ESPHome Card | ESPHome Mini Card |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card.png" alt="ESPHome card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card.png" alt="ESPHome mini card" width="380"></picture> |

## Features

- Visual editor for both cards; options left at their default are kept out of the YAML
- Light and dark themes, `prefers-reduced-motion` honoured (everything stays still)
- French, English, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- No external dependency: the header and the icons are drawn in SVG

### ESPHome Card

- **Offline** devices first, outlined in red: how long they have been gone, how many entities are frozen, and their last 24 hours by half-hours, so that a device that drops every night shows it
- **Weak Wi-Fi**: the signal in dBm and its curve over 24 hours, with the limit (`weak_signal`)
- **Updates**: the installed and the new version of each device, and **Install all**, after a confirmation. While they are installed, the queue goes to the top of the card with its progress
- **Devices without a problem**: a row of icons, violet for the devices in deep sleep; the arrow unfolds them with their room, their signal and how long they have been running
- Click a device for its detail, in a popup at the top of the card: its last 24 hours, its signal, board, ESPHome version, uptime and address, with buttons to restart it (after a confirmation), install its update, open its web page or its device page
- Pictures chosen from what each device measures or drives (plug, blind, CO₂ sensor, LED strip…), or yours with `icons`
- The header follows the state: red LED and crossed Wi-Fi when a device is offline, an update sent from the laptop, and on the little display the devices offline, the updates done or the devices online
- `illustration: false` for a classic header with a round icon

### ESPHome Mini Card

- The same header, and a single line under it: the first problem, or the progress of the updates. Nothing under it when all is well
- A detail button that unfolds the full card; a click anywhere outside folds it back

## Supported integrations

| Integration | What the cards show |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/images/icon.svg" alt="" width="16"> [ESPHome](https://www.home-assistant.io/integrations/esphome/) | Every device and sub-device, from the device registry and its own entities |

## Prerequisites

- Home Assistant 2026.11 or later, with the [ESPHome integration](https://www.home-assistant.io/integrations/esphome/) and at least one device
- For the **updates**: the ESPHome app (its dashboard) and the **update** entity of each device, which the integration creates **disabled**: enable it on the device's page
- For the **signal** and the **uptime**, sensors in the device's own configuration:

  ```yaml
  sensor:
    - platform: wifi_signal
      name: Wi-Fi signal
    - platform: uptime
      name: Uptime
  button:
    - platform: restart
      name: Restart
  ```

Whatever is missing is left out of the card.

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-esphome-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-esphome-card` — Category: **Dashboard** (Lovelace)
3. Open **ESPHome Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you (`/local/community/ha-esphome-card/esphome-card.js`); the single file provides both cards.

### Manual

1. Download `esphome-card.js` and the `esphome-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-esphome-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/esphome-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **ESPHome Card** or **ESPHome Mini Card**. The devices are found by themselves. The mini card's editor also has the full card's options, used by its unfolded view. `deep_sleep`, `icons` and `exclude` are set in YAML only.

### Minimal

```yaml
type: custom:esphome-card
```

```yaml
type: custom:esphome-mini-card
```

### Full options

```yaml
type: custom:esphome-card
title: ESPHome
show_title: true
show_subtitle: true
show_updates: true
show_healthy: true
expanded: false
weak_signal: -75
silent_after_hours: 24
deep_sleep:
  - Mailbox
icons:
  Attic fan: mdi:hvac
exclude:
  - Test board
illustration: true
illustration_theme: auto
language: en
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `title` | both | `ESPHome` | Card title |
| `show_title` | both | `true` | Show the title in the header; the status pill stays |
| `show_subtitle` | both | `true` | Show the line under the title (devices, updates) |
| `show_updates` | both | `true` | List the updates to install |
| `show_healthy` | both | `true` | Show the devices without a problem |
| `expanded` | both | `false` | Devices without a problem unfolded at first |
| `weak_signal` | both | `-75` | The Wi-Fi is weak at this strength (dBm) and below |
| `silent_after_hours` | both | `24` | Hours without news after which a device of `deep_sleep` is reported; `0` never |
| `deep_sleep` | both | — | **YAML only.** The devices that sleep between two readings: a list of names or device ids |
| `icons` | both | — | **YAML only.** An icon of your own for a device, by name or device id |
| `exclude` | both | — | **YAML only.** Devices left out: a list of names or device ids |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | Detail button at the top right: unfolds the full card and back (`false` removes it) |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` |

## Screenshots

### Animations

A 6-second loop. With `prefers-reduced-motion`, everything stays still.

Every device online:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/banner.gif" alt="header animation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/banner-dark.gif" alt="header animation, dark theme" width="400"> |

A device offline:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/banner-offline.gif" alt="header animation with a device offline" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/banner-offline-dark.gif" alt="header animation with a device offline, dark theme" width="400"> |

An update being sent:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/banner-updating.gif" alt="header animation during an update" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/banner-updating-dark.gif" alt="header animation during an update, dark theme" width="400"> |

### ESPHome Card

A device offline, a weak signal, three updates:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card.png" alt="ESPHome card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-dark.png" alt="ESPHome card, dark theme" width="400"> |

The updates being installed:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-updating.png" alt="updates being installed" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-updating-dark.png" alt="updates being installed, dark theme" width="400"> |

Nothing to say, the devices unfolded (`expanded: true`):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-healthy.png" alt="every device online" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-healthy-dark.png" alt="every device online, dark theme" width="400"> |

The detail of a device:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-detail.png" alt="device detail" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-detail-dark.png" alt="device detail, dark theme" width="400"> |

Before installing every update:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-install.png" alt="confirmation of the updates" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-install-dark.png" alt="confirmation of the updates, dark theme" width="400"> |

Classic header (`illustration: false`):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-classic.png" alt="classic header" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/card-classic-dark.png" alt="classic header, dark theme" width="400"> |

### ESPHome Mini Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card.png" alt="mini card with a device offline" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-dark.png" alt="mini card with a device offline, dark theme" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-updating.png" alt="mini card during an update" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-updating-dark.png" alt="mini card during an update, dark theme" width="380"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-healthy.png" alt="mini card, every device online" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-healthy-dark.png" alt="mini card, every device online, dark theme" width="380"> |

Unfolded with its detail button (top right; click it again or anywhere outside the card to go back):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-zoom.png" alt="mini card unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-esphome-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card unfolded, dark theme" width="400"> |

## How it works

### Offline devices

A device is offline when all its entities are unavailable, or when its status sensor (`platform: status`) says so. The time comes from Home Assistant's history over the last 24 hours, which sees through a restart of Home Assistant; past that, the card shows « > 24 h ». Two devices are shown whole, the next ones on one line each. A device that restarts at the end of its update is not reported.

### Deep sleep

Home Assistant keeps the last values of a device in deep sleep and does not say that it sleeps: a dead battery looks like a long nap. List these devices in `deep_sleep`: they are shown asleep, and reported in red after `silent_after_hours` without any new value.

### Updates

**Install all** makes a single call with every device: Home Assistant and the ESPHome dashboard queue the builds, and go on when the page is closed. The dashboard gives **no percentage**, so the card counts the updates done; a device that updates by itself (`platform: http_request`) gives its own percentage. An update that fails goes back to the list. The updates already done are known only to a page that was open meanwhile.

### Narrow cards

The full card fits down to 8 columns of a sections view (about 208 px on a phone), the mini card down to 6 columns (about 156 px). The scene loses its laptop, then its tools, and leaves the header to the texts under 280 px.

### Trademarks

ESPHome is a project of the Open Home Foundation; this project is not affiliated with it. The devices of the screenshots are fictional.

## Development

```bash
npm install
npm run build        # bundles src/ into dist/esphome-card.js and stamps the version of package.json
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests, and the browser layout tests (Chromium through Playwright)
npm run screenshots  # renders the cards with mock data (scripts/screenshots/mock.mjs) into screenshots/, and the animation GIFs (needs ffmpeg)
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built file to the release, which is where the Marketplace installs it from. The **Screenshots** workflow renders the captures again on every pull request that changes the sources and commits them to its branch.

### Releasing

1. Bump `version` in `package.json` (and `package-lock.json`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-esphome-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `esphome-card.js` and its translation files

## Translations

The cards follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-esphome-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
