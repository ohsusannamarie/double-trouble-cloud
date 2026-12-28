# Security and privacy

This is a self-hosted, early-stage personal automation project. Do not expose your private instance as a public service.

## Boundaries

- Each installation uses its owner's Sonos registration and tokens. Never share account credentials or application keys between users.
- Sonos's OAuth playback-control scope is broad. This app uses it only for discovery, volume/mute, and volume-event subscriptions. It does not read music history or audio content.
- Access and refresh tokens and configuration are encrypted with AES-256-GCM before writing to a private Blob store; the encryption key is derived from the Sonos client secret. Keep that secret secure.
- Admin access uses a long random setup code and an expiring signed, secure HttpOnly session cookie. There is no application-level rate limiting; use a cryptographically random code and consider host protection/rate limits that do not block Sonos webhooks.
- The callback verifies the signed Sonos headers, checks the selected household/source, and re-reads current device state instead of trusting webhook volume values. Signatures do not cover the event body. Events are handled asynchronously; simultaneous requests are not globally serialized.
- The cron endpoint requires a separate bearer secret. Never publish it.
- The software sends no telemetry to the maintainer. Your Sonos/Vercel accounts are subject to their own privacy policies and logging/retention settings.

## Stop or revoke

Use Disable sync on the control page. For permanent disconnection, revoke the integration access in your Sonos account, remove the Vercel project or securely remove its state store and secrets. Removing a storage file is irreversible; confirm the correct private store and ensure you no longer need it. If an integration secret is exposed, rotate/revoke it and reauthorize as needed.

## Reporting a security issue

Do not open a public issue with a secret, private identifier, or exploit that would compromise another household. Where available, use GitHub's private vulnerability reporting for this repository; otherwise contact the maintainer privately through their GitHub profile. Include a minimal non-sensitive reproduction. If you suspect a credential has leaked, rotate or revoke it immediately.
