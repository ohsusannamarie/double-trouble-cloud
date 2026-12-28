# Double Trouble Cloud

**One remote. Multiple speakers.** A small, independent, self-hosted bridge that lets an existing remote-controlled Sonos speaker lead the volume of a second grouped Sonos speaker.

> Early community preview (v0.1.0). The original private prototype successfully mirrored LG TV remote volume changes from a Sonos Beam to a grouped Era 100 using the Sonos Cloud Control API. This generalized public build adds discovery, configurable balance and safety controls. Its unit tests are included, but other installations, mute, daily renewal and recovery behavior need real-world validation.

## The problem

A TV remote normally adjusts the soundbar connected via HDMI ARC/eARC. A second Sonos room grouped for TV playback can keep its own volume. If both are in the same listening area, adjusting them separately is frustrating.

This project listens for source speaker volume events and adjusts the selected target speaker to follow. The speakers stay independently configured in Sonos; no new speaker, home automation hub or always-on local computer is required.

## How it works

```mermaid
flowchart LR
  R[TV remote] --> B[Source Sonos speaker]
  B -->|Volume event| S[Sonos Cloud Control API]
  S -->|Signed HTTPS event| D[Double Trouble Cloud on Vercel]
  D -->|Target volume and mute| S
  S --> E[Grouped target speaker]
  D --> P[(Private encrypted state)]
```

The app never streams or records audio. It uses Sonos cloud events and volume commands only. The owner chooses one source and one target in the same group. Changes originating from the Sonos app or other controllers also affect the source and therefore can trigger the bridge.

## What you need

- Two Sonos products configured as separate rooms, already grouped in the Sonos app.
- A Sonos account that owns the devices, and your own [Sonos developer integration](https://developer.sonos.com/).
- Your own Vercel project and private Blob store. Hobby plan may be sufficient for personal use; check current quotas and terms. Usage and platform pricing can change.
- An internet connection for both speakers and the cloud application.

## Get started

Follow the [step-by-step installation guide](docs/SETUP.md). No command-line experience is required to configure the cloud and speakers once the repository is deployed.

1. Fork this repository or use it as a template.
2. Import your fork into Vercel.
3. Create and connect a private Vercel Blob store.
4. Register your own Sonos Control Integration and exact HTTPS URLs.
5. Configure the Production environment variables; redeploy.
6. Authorize your Sonos account, choose the household and two grouped speakers, then enable sync.
7. Use only the physical remote and verify both numeric volume levels in the dashboard.

## Features

- Automatically discover your Sonos household and speakers.
- Choose a source and a single following speaker.
- Match numeric volume, preserve the current difference, or assign a manual offset.
- Adjustable target volume ceiling (default 50%).
- Mirror mute/unmute separately from numeric volume.
- A password-protected control page with current levels and enable/disable controls.
- Signed event verification, encrypted private state, OAuth token refresh, and scheduled daily subscription renewal.
- Skip actions when the speakers are not grouped, the target volume is fixed, or the request is unrelated to the chosen source.
- No cloud sharing of your own instance or developer keys required.

## Important limitations

- This **does not create a stereo pair** or a surround configuration.
- It **does not eliminate TV audio buffering** or automatically regroup speakers after a TV power cycle. For grouped TV playback, use the lowest suitable Sonos Group Audio Delay setting; delay may remain.
- This is an asynchronous internet bridge, not a hardware remapping of the remote. Fast repeated button presses or temporary outages can produce delayed or missed intermediate changes.
- Volume is one-way. Set the receiver's balance before enabling; group volume changes may be overridden by the configured numeric offset.
- Each instance serves one source/target pair. Do not run competing bridges that affect the same speakers.
- Subscriptions can be lost during a player/network outage. Daily renewal is intended to restore them; disable and enable to resubscribe immediately if needed. Daily renewal and long-term recovery have not yet been field-verified.
- Sonos APIs and Vercel limits may change. Event bursts consume function and storage operations; check your dashboard and quota. Free service is not guaranteed.
- For sensitive hearing or a shared home, choose a conservative ceiling, test at a low volume, and keep the Sonos app available as a manual stop.

## Privacy and security

This project is distributed as source code, not a hosted service. Deploy **your own** instance. Never use another person's Sonos developer credentials, and never publish keys, tokens, access codes, household IDs, or private storage data. Read the [security policy](SECURITY.md) before configuring or reporting an issue.

## Development

Node.js 22+ is required. To run the built-in pure unit tests:

```sh
npm test
```

To install runtime dependencies:

```sh
npm install
```

Unit tests cover volume decisions, mute, caps, grouping, event verification, input and HTML escaping, and origin checks. They do not make actual Sonos or Vercel API calls. See [test checklist](docs/TESTING.md) for physical-device validation and [contributing](CONTRIBUTING.md) for reporting results.

## License and attribution

The original project code is MIT licensed. Sonos APIs, logos, documentation, and other Sonos intellectual property remain subject to their respective licenses and [Sonos Platform Terms of Service](https://docs.sonos.com/docs/terms-of-service). This project does not distribute Sonos API implementation or any proprietary Sonos assets. Each deployment must use its own registered integration credentials. No affiliation, certification, endorsement or warranty from Sonos or Vercel is implied.

Created by **Susanna Conway**, inspired by a real home-theater problem and built with AI collaboration.
