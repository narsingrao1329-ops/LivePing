# LivePing

A lightweight, open-source Chromium extension that displays live network latency directly in the browser toolbar.

LivePing is designed to provide instant network visibility without unnecessary UI, telemetry, or background clutter.

---

## Features

- 🌐 Current Website mode
- Live latency displayed directly in the toolbar
- Preset endpoint mode
  - Google
  - Cloudflare
  - GitHub
- Configurable refresh interval (500ms–10s)
- Color-coded latency indicator
- Lightweight popup
- Automatic light/dark mode support
- No telemetry
- Open source

## New in 0.3.0

- Added Current Website mode
- Automatically tracks the active browser tab
- Automatic target switching
- Improved asynchronous ping loop
- Better handling of unsupported pages

---

## Preview

![LivePing Demo](Assets/Animation.gif)

---

## Settings

The popup provides a minimal configuration interface for:

- Endpoint selection
- Refresh interval
- Color coding

---

## Technical Overview

LivePing measures HTTP round-trip latency using lightweight endpoints and renders the current latency directly into the extension icon using `OffscreenCanvas`.

The extension dynamically redraws the toolbar icon in real time, providing a compact live latency indicator while maintaining a minimal resource footprint.

---

## Author

Saketh Rayudu .A

----

## License

This project is licensed under the Apache License, Version 2.0.
See the `LICENSE` file for the full license text.

---

Copyright © 2026 Saketh Rayudu .A

Licensed under the Apache License, Version 2.0.