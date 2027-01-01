# Changelog

## 1.2.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.1.1 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.1.0 - 2026-12-24

### Features

- The header is drawn anew: a pegboard with its tools, reels and drawers of parts, a detailed ESP32 board, a laptop with code on its screen, by day and by night
- The little display of the header gives the figures: devices online, devices offline or updates done; the laptop shows how far the updates are

### Fixes

- On narrow cards, the board stays whole beside the title

## 1.0.0 - 2026-12-24

### Features

- First version: `custom:esphome-card` and `custom:esphome-mini-card`, for the devices of Home Assistant's ESPHome integration, found by themselves
- Devices offline first, with how long they have been gone and their last 24 hours
- Weak Wi-Fi signals with their 24-hour curve, and a limit you choose
- Updates listed with both versions, installed one by one or all at once after a confirmation, their progress followed on the card
- Devices without a problem folded in a row of icons, each opening its detail: signal, uptime, version, restart, web page
- Deep-sleep devices (`deep_sleep`): shown asleep, and reported when they give no news for too long
- Illustrated workbench header that follows the state, by day and by night
- 22 languages
