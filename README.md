# app-store-keyword-rank-tracker-examples

Examples for calling the [App Store & Google Play Keyword Rank Tracker (ASO)](https://apify.com/duongtuanvu1111/app-store-keyword-rank-tracker) Apify actor from your own code and automation tools.

The actor takes a list of apps, keywords and countries and returns one row per app x keyword x country:

- iOS apps (App Store id or URL) and Android apps (package name or Google Play URL) in the same list; the store is detected automatically,
- each keyword is searched once per store and country, and the result is shared by all your apps, so adding competitors costs no extra searches,
- every row has `rank`, `previousRank`, `change` (positive = moved up) and `status` (`new`, `up`, `down`, `same`, `entered`, `dropped`, `not_ranked`, `error`), compared with the last run of the same saved task,
- with `onlyChanges: true`, rows whose rank did not move are not returned and not charged, so a daily schedule becomes a feed of rank changes,
- `includeTopResults: N` adds the top N apps of every search as `rowType: "top"` rows, for competitor research,
- 17 fixed fields: `rowType`, `store`, `appId`, `appName`, `keyword`, `country`, `rank`, `previousRank`, `change`, `status`, `rankSource`, `resultsChecked`, `rating`, `ratingCount`, `url`, `error`, `checkedAt`.

No API key, no login, no browser. This repo contains only examples. The actor itself runs on Apify.

## Quick start

1. Create a free Apify account and copy your API token from **Console > Settings > API & Integrations**.
2. Export it. Never commit it.

   ```bash
   export APIFY_TOKEN=your_token_here
   ```

3. Run one of the examples:

   ```bash
   ./examples/curl.sh                                   # curl (+ jq if installed)

   pip install apify-client
   python examples/python_example.py                    # Python

   npm install apify-client
   node examples/javascript_example.mjs                 # Node.js 18+
   ```

Example input:

```json
{
    "apps": ["1110145109", "com.google.android.keep"],
    "keywords": ["notes", "note taking", "notepad"],
    "countries": ["us"],
    "includeTopResults": 10
}
```

On Apify on 2026-12-11 this input returned 66 rows in 6 seconds: Apple Notes ranked 1 for `notes`, 2 for `notepad` and 8 for `note taking` on iPhone; Google Keep ranked 2, 4 and 1 on Google Play; plus the top 10 apps of each of the 6 searches.

`examples/curl.sh` prints lines like these (real output, 2026-12-11):

```
ios	us	notes	#1 (was -)	new	Notes
android	us	notes	#2 (was -)	new	Google Keep - Notes and lists
ios	us	notepad	#2 (was -)	new	Notes
android	us	notepad	#4 (was -)	new	Google Keep - Notes and lists
```

## What is in here

| Path | What it does |
|---|---|
| [`examples/curl.sh`](examples/curl.sh) | Runs the actor synchronously and prints one line per rank row |
| [`examples/python_example.py`](examples/python_example.py) | Same with the `apify-client` Python package |
| [`examples/javascript_example.mjs`](examples/javascript_example.mjs) | Same with the `apify-client` npm package |
| [`n8n/workflow.json`](n8n/workflow.json) | n8n workflow: daily schedule, run with `onlyChanges`, post each rank change to Slack |
| [`INTEGRATION.md`](INTEGRATION.md) | Step-by-step setup for n8n, Make, Zapier/webhooks, Google Sheets and plain cron |

## Good to know (measured 2026-12-11)

- **App Store**: the first ~11 ranks come from the App Store search page itself, in the order an iPhone user sees (`rankSource: "appstore-web"`). Ranks after that, up to `maxDepth` (max 200), come from Apple's iTunes Search API (`rankSource: "itunes-api"`), whose order does not always match the App Store. Treat deep iOS ranks as an estimate.
- **Google Play shows at most 30 apps per search** and has no next page, so Android ranks stop at 30. Some keywords return fewer (`music` in the US: 21). An app below that is `not_ranked`.
- The App Store search page allows about 30 requests per minute, so the actor waits 2 seconds between App Store searches: 60 keyword x country pairs take about 2 minutes, 500 pairs about 17 minutes. The `run-sync-get-dataset-items` endpoint waits at most 300 seconds; for big inputs start the run asynchronously (see `INTEGRATION.md`).
- Rank history is kept per saved Apify task in a key-value store named `app-store-keyword-rank-tracker-state` in your account. Runs started straight from the API without a task (including these examples) share one history, and a run with a different app list replaces it. Use one saved task per app list if you want `previousRank`.
- Ranks move during the day, and Apify servers are in the US, so ranks in other countries can differ slightly from what a local user sees.
- An app that is not sold in a country gets an error row for each keyword in that country, on every run. Remove that app or country from the input.
- Price: $1.00 per 1,000 rows (less on Bronze, Silver and Gold), no start fee. With `onlyChanges` you pay only for rows that moved.

## Links

- Actor page: https://apify.com/duongtuanvu1111/app-store-keyword-rank-tracker
- Actor ID for the API: `duongtuanvu1111~app-store-keyword-rank-tracker`
- Daily App Store top charts with rank changes: https://apify.com/duongtuanvu1111/app-store-chart-tracker
- New App Store reviews: https://apify.com/duongtuanvu1111/app-store-reviews-monitor
- New Google Play reviews: https://apify.com/duongtuanvu1111/google-play-reviews-monitor
- Apify API docs: https://docs.apify.com/api/v2
- apify-client for Python: https://docs.apify.com/api/client/python
- apify-client for JavaScript: https://docs.apify.com/api/client/js
