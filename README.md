# Spudnik

[Take a potato for a spin](https://amirparsadd.github.io/space-potato/).

Drag to rotate. Scroll or pinch to zoom. Select **Grate potato** and drag down to cut, then lift or slide up to return. You can also drag down the slope toward the foot of the grater. The first potato takes 12 full passes and is replaced automatically.

Each credited potato earns one starch. Spend it in **Upgrades** without reducing your story total. The first blade upgrade costs 10 starch. Each blade level removes one full pass, down to two at maximum. You can also upgrade the motor, increase each potato’s value up to 8, or widen the grater to fit three potatoes. The auto-grater runs in bursts while the grater is visible and dialogs are closed. Turbo works even without the motor and recharges in 25 seconds.

In grating mode, Down or Left cuts and Up or Right returns. Use + and − to zoom, Home to reset and Escape to leave the grater. Sound is optional.

Only fully grated potatoes count. **Fresh potato** and Home discard the current potato without scoring. Your total is saved in this browser when local storage is available. The bar includes the current partial potato and shows progress to the next chapter. The first three chapters unlock at 1, 3 and 10 completed potatoes. Open **Story log** to reread chapters. At 10,000 a news bulletin appears with an option to share or save the image. Replay it from the log at any time after unlocking it.

## Development

Use Node.js 24 and run `npm ci`, then `npm run dev`. Run `npm run build` for a static site in `dist`. Pushes to main publish to GitHub Pages.

The WebGL 2 scene runs in Three.js. The mesh and skin maps are precomputed, so Python is optional. To regenerate them, install NumPy, SciPy and Pillow and run `python3 tools/bake.py` from the project root. The [space background prompt](tools/backdrop.md) is included. Web Audio synthesizes the ambience and grating sounds locally.

## Optional worldwide total

GitHub Pages hosts the game. A separate Node 24 service stores a random event ID and credited amount per batch in SQLite. No accounts or browser IDs are required. Without a configured endpoint, only the personal total appears.

Run `npm test` to check stroke direction, scoring and counter requests. To try the shared counter locally, run these commands in separate terminals.

```sh
SITE_ORIGIN=http://localhost:5173 npm run counter
VITE_COUNTER_URL=http://127.0.0.1:8787/count npm run dev -- --port 5173 --strictPort
```

Open http://localhost:5173 in two separate browser profiles. Finish a potato in one. The second profile updates when it enters grating mode or within 30 seconds while visible.

For production, run `npm run counter` on a single Node 24 host with persistent storage behind an HTTPS reverse proxy. The defaults are `HOST=127.0.0.1`, `PORT=8787`, `COUNTER_DB=potatoes.sqlite` and `SITE_ORIGIN=https://amirparsadd.github.io`. Set the database path to a persistent volume outside the public directory. Allow GET and POST to `/count` and rate-limit writes at the proxy. Set the GitHub Actions repository variable `VITE_COUNTER_URL` to the full public HTTPS URL ending in `/count`, then rerun the Pages workflow.

The total is best effort. It starts when connected, with no backfill of earlier personal scores. The game retries a failed POST once using the same event ID. Persistent outages can lose submissions. Origin checks and duplicate detection do not verify gameplay, so treat this as a community counter.

## Beyond the trial

Tap **Explore** or swipe horizontally across the orbit view. Install mills in four bays with grants starting at 10,000. The first five machine tiers unlock at 10,000, 30,000, 80,000, 200,000 and 500,000. Skins have their own button beside Auto-rotate.

At one million, open Lunar Grill. Tap the 3D fryer, wait for the plate, then tap the customer. Hire a cook and server to automate orders. Up to 38 branches share one kitchen queue and double order sizes with each expansion. There are six venue themes. Spend the proceeds on real estate, cars, machines and staff.

At 100 million, mills and hand grating start consuming raw potatoes. Drag across all six rows on Earth to till a field. The first field is free. Expansions charge once on the first row. Harvest by tapping plants or hire farmers. Tractors harvest automatically and can plough an expansion on demand. The 16 land and machine tiers support the story through five quadrillion. Saves from the earlier release retain purchased assets. Diners and farms resume at their new story thresholds.

On first load, existing lifetime totals also seed diner stock. Selling stock does not reduce story progress or starch. The world saves to spudnik.orbit in local storage. Automation runs while the game is visible, including when exploring other stations. Use one active tab per save. The optional worldwide counter targets the original grater and does not support large mill batches.

Umami tracks page views, station visits, manual station actions and workshop purchases on the published domain. Session replay is disabled.

## Potato loading

The game starts with the compact mesh and textures. Touch devices fetch the full model when zooming in. Desktop browsers normally load it after the first frame. Cache Storage retains validated model files and decoded image downloads when available. After changing baked assets, bump the revision in `src/potato-assets.js` so existing players fetch the new files.
