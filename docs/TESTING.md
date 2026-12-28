# Testing checklist

## Evidence so far

- Original private deployment: physical LG remote → Sonos Beam volume event → cloud webhook → Era 100 volume command; cloud logs confirmed successful mirroring and both devices reported equal volume.
- This public edition generalizes that implementation. Run its unit tests locally or use the included GitHub workflow. The generalized build has not yet been tested with live Sonos credentials or deployed into the original working household.
- No claims are made about universal Sonos model compatibility, zero-latency audio, physical mute, overnight persistence, or restoring subscriptions after all network failures.

## Test on a separate personal instance

Start with low, comfortable playback levels. Never test the upper ceiling with loud audio. Observe the admin dashboard and Sonos app after each action.

| Test | Expected result |
| --- | --- |
| Configuration health | `configured: true` |
| Authorization | Account connected, households discovered |
| Configure two distinct grouped players | Selection saved; disabled |
| Enable | Status Enabled |
| One volume-up step on physical remote | Target follows within a few seconds, up to cap |
| One volume-down step | Target follows |
| Remote mute/unmute | Target mute state follows; numeric volume remains separate |
| Source at zero | Target volume becomes zero |
| Equal / offset balance | New volume reflects the configured relationship |
| Cap (test with deliberately low cap) | Target never commanded above cap |
| Ungroup target first, then change source | Target not adjusted |
| Regroup | Subsequent source change follows if subscription still active |
| Disable sync, then change source | Target not adjusted |
| Rapid remote presses | Observe final level; note lag or missed intermediate changes |
| Power cycle TV only | Note group persistence; bridge does not forcibly regroup |
| Disconnect/reconnect normal network | Check if manual resubscribe is needed |
| Verify next scheduled daily renewal | Cron runs successfully without local computer |
| Invalid unsigned POST to callback | 401 or 405; no speaker changes |
| Sign out | Control page inaccessible without login |

If any test fails, disable sync, avoid repeated disruptive tests, and report the result using the issue template without private information.

## Test report

Share the speaker models, HDMI connection type, firmware/app versions if known, whether the speakers were grouped, rough latency, and pass/fail results. Remove account details, room names, household or player identifiers, private domains if desired, credentials, access codes, tokens, authorization URLs and raw logs.
