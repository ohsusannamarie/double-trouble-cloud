# Contributing

Feedback, reproducible bugs, and carefully scoped pull requests are welcome. Please read the README and security policy before testing.

- Use original code and your own test installation; never reproduce private source or keys.
- Test at low volume, avoid competing integrations, and do not change another household without consent.
- Run `npm test` and include new tests when changing the volume logic.
- Keep support within the documented Sonos Cloud Control API and applicable terms. Do not add undocumented local interfaces or proprietary assets.
- Provide device-model compatibility results, not device/household IDs.
- Label hardware and overnight tests honestly; do not claim an untested configuration works.

Known areas for improvement: real-world multi-model validation, outage recovery, coalescing rapid events and race handling, platform quota measurement, accessible setup UX, and optional grouping automation (with explicit user controls).
