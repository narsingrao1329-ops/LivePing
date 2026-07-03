# LivePing

A lightweight, open-source Chromium extension that displays live network latency directly in the browser toolbar.

LivePing is designed to provide instant network visibility without unnecessary UI, telemetry, or background clutter.

---

## Features

- Live latency displayed directly in the toolbar
- Color-coded latency indicator
- Lightweight settings popup
- Configurable endpoint
  - Google
  - Cloudflare
  - GitHub
- Configurable refresh interval (500ms – 10s)
- Automatic light and dark mode support
- No telemetry
- No advertisements
- Lightweight and open source

---

## Preview

*A preview GIF demonstrating LivePing in action will be added here.*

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