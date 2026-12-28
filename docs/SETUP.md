# Setup guide

This guide is for a private, personal deployment. The original prototype verified a Beam and Era 100 connected to an LG TV. Other setups are experimental.

## 1. Prepare the speakers

In the Sonos mobile app, set up the source soundbar using HDMI ARC/eARC and the target as a separate room. Do not try to create a stereo pair between incompatible models. Use the group chooser to select both speakers. Play TV audio and check both produce sound. Start at low, comfortable levels; adjust the target separately to your desired balance.

For TV playback, keep TV Autoplay on and Ungroup on Autoplay off if those options fit your setup. In the Sonos home theater settings, try the lowest suitable Group Audio Delay setting; a delay can remain. See [Sonos guidance](https://support.sonos.com/en-us/article/tv-audio-stops-or-skips-when-non-home-theater-products-are-grouped-with-a-home-theater-product).

## 2. Create your own Vercel project

1. Fork the repository in GitHub. Do not edit the original community repo or use someone else's live project.
2. In [Vercel](https://vercel.com/new), import your fork. Select the Other framework preset if prompted; leave the build and output settings at default. Choose Node.js 24 or 22.
3. Deploy. The initial site is just a private setup form and will report incomplete configuration until the next deployment.
4. Note the stable production URL shown on the project Overview page, for example `https://your-project.vercel.app`. Use your actual production domain, not a preview URL. You will need it in the next steps.

Do not upgrade to a paid plan or add payment information unless you intend to. Vercel Hobby allows daily cron jobs at the time of this writing; check [current cron limits](https://vercel.com/docs/schedules/cron-jobs) and [Blob pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing).

## 3. Connect a private Blob store

In your Vercel project, open Storage, choose Blob, create a **Private** store, and connect it to your project for Production. A new integration should add `BLOB_STORE_ID` and Vercel-managed OIDC access automatically. If using an older connected store, see [Vercel Blob authentication](https://vercel.com/docs/vercel-blob/using-blob-sdk#authentication). Never use a public store for private state.

## 4. Create your Sonos Control Integration

1. Sign into the [Sonos Developer Portal](https://developer.sonos.com/) using your own account. Review the platform terms.
2. Create a new **Control Integration**, not a Content Integration. Describe it truthfully as a personal, noncommercial volume synchronization project using the official Cloud Control API.
3. Create a client credential. Use your own key and secret. Enter these URLs (replace the example domain with yours):
   - Redirect URI: `https://your-project.vercel.app/api/oauth/callback`
   - Event callback URL: `https://your-project.vercel.app/api/sonos/events`
4. Save the **Client Credentials** section and complete the integration registration. Ensure status is active and the callback URL is still visible after reloading. If the event subscription later reports that the callback URL is missing, revisit this page, explicitly re-save the key configuration, and retry.
5. Do not copy the credentials into a README, forum post, screenshot, or code repository. The credential Key is the API client ID; use the Secret as the client secret.

## 5. Configure production environment variables

In Vercel, open the project Settings → Environment Variables. Create the following variables for **Production** only. Use Secret/Sensitive for the keys and codes. `APP_URL` can be Config.

| Variable | Value |
| --- | --- |
| `APP_URL` | Your stable HTTPS production origin; no path or query |
| `SONOS_CLIENT_ID` | The Key in Sonos client credentials |
| `SONOS_CLIENT_SECRET` | The Secret |
| `SETUP_CODE` | A unique random access code, at least 24 characters |
| `CRON_SECRET` | A different random secret, at least 24 characters |

Generate both codes with a trusted password manager. Save your setup code in that password manager. Do not reuse an account password. `BLOB_STORE_ID` is managed by the Blob connection. Never set public client-side environment variables for secrets.

Redeploy the project from Vercel after adding variables. Verify that `/api/health` returns `configured: true`. This is a configuration presence check; it does not verify the credentials or connectivity.

## 6. Authorize, select, and enable

1. Open your production website and enter the setup code.
2. Choose **Authorize Sonos** and sign into the Sonos account that owns your speakers.
3. Review the permission screen. Sonos exposes a broad playback-control scope; the app uses it for discovery, subscriptions and target volume/mute commands only.
4. After returning, select the correct household and click Show speakers.
5. Choose your source (e.g. a Beam) and target (e.g. an Era 100). They must be different and already grouped.
6. Choose volume balance:
   - **Preserve current difference** captures target volume minus source volume.
   - **Match source** uses the same numeric volume.
   - **Manual offset** follows the source plus or minus your chosen number of percentage points.
7. Choose a conservative target ceiling, initially 50% or less. Save the selection.
8. Choose Enable sync. Confirm the dashboard says Enabled. Move the TV remote one step, wait a few seconds, and refresh status.
9. Follow the [physical test checklist](TESTING.md).

The source volume is never changed by this bridge. The target may be adjusted when the source changes, or when an initial/repeated subscription event arrives. A source level of zero commands target level zero, even with a positive offset.

## 7. Manage it later

Keep the project's URL and setup code private. Sign back in when you need to see the dashboard. Disable sync before changing speaker choices. The disable control persists the stopped state and attempts to unsubscribe. Change the setup code via Vercel Secrets and redeploy to expire old admin sessions.

The daily cron job is configured at 08:00 UTC. Hobby execution may be within a time window. Verify it appears in Vercel's Schedules/Cron Jobs view. Check runtime logs for failures; use the restore steps below if it stops working.

## Troubleshooting

| Symptom | Try |
| --- | --- |
| `configured: false` | Ensure all required settings and the private Blob connection exist in Production; redeploy. |
| Authorization failed | The redirect URI must match exactly, and the Sonos credentials must belong to your integration. |
| No speakers | Authorize the Sonos account that owns the correct household. |
| No Enable sync button | Group both devices in the Sonos app, then refresh the dashboard. |
| Event subscription says callback URL missing | Re-save the Event Callback URL in the specific Sonos key configuration; confirm the integration is active. |
| Source changes but target does not | Check the current group, enabled state, cap, network, Sonos callback and Vercel logs; disable/re-enable to resubscribe. |
| Target follows music too | Expected: the event identifies a volume change, not which remote caused it. Disable when you want independent controls. |
| Echo or delayed audio | This app does not change audio timing. Try the lowest suitable Group Audio Delay in Sonos settings. |
| Lost access code | Set a new strong SETUP_CODE in Production and redeploy. This expires old admin sessions. |
| Changed Sonos client secret | Stored state is encrypted using the previous secret. Disable before rotation and create a fresh private state store; then authorize again. |
| Quota issues | Check Vercel usage; disable sync if limits are reached. Do not upgrade without understanding costs. |

## Official references

- [Sonos Control API](https://docs.sonos.com/docs/control-sonos-players)
- [Sonos authorization](https://docs.sonos.com/docs/authorize)
- [Sonos event subscriptions](https://docs.sonos.com/docs/subscribe)
- [Vercel private Blob storage](https://vercel.com/docs/vercel-blob/private-storage)
- [Vercel cron security and management](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs)
