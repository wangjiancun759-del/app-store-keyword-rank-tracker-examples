# Integration guide

How to get App Store and Google Play keyword rank changes for your apps (and your competitors) delivered to Slack, a spreadsheet or your own system, using the [App Store & Google Play Keyword Rank Tracker](https://apify.com/duongtuanvu1111/app-store-keyword-rank-tracker) actor.

All options below rely on the same facts:

- Each result row is one app x keyword x country (`store`, `appId`, `appName`, `keyword`, `country`, `rank`, `previousRank`, `change`, `status`, `rankSource`, `resultsChecked`, `rating`, `url`, ...). An input line that is not an app, an app not sold in a country, or a failed search becomes a row with `status: "error"` and an `error` text. The other rows still come back.
- With `"onlyChanges": true`, a run returns only rows whose status is `new`, `up`, `down`, `entered`, `dropped` or `error`. Rows with `same` and `not_ranked` are skipped and not charged. When nothing moved, the result is an empty array.
- History is kept per saved Apify task in a key-value store named `app-store-keyword-rank-tracker-state` in your account. Runs started straight from the API without a task share one history, and a run with a different app/keyword/country list replaces it. Use one saved task per app list, or always send the same input from the same script.
- Search time grows with keyword x country pairs: about 2 seconds per App Store search (Apple's limit), so 60 pairs take about 2 minutes. The sync endpoint waits at most 300 seconds, so keep it under about 100 pairs or use the task + schedule route (Option 0).

Useful API endpoints (send your token as `Authorization: Bearer <APIFY_TOKEN>`):

| What | Endpoint |
|---|---|
| Run and wait for the rows (max 300 s) | `POST https://api.apify.com/v2/acts/duongtuanvu1111~app-store-keyword-rank-tracker/run-sync-get-dataset-items` |
| Start a run without waiting | `POST https://api.apify.com/v2/acts/duongtuanvu1111~app-store-keyword-rank-tracker/runs` |
| Rows of the last successful run | `GET https://api.apify.com/v2/acts/duongtuanvu1111~app-store-keyword-rank-tracker/runs/last/dataset/items?status=SUCCEEDED` |

Get your token in **Apify Console > Settings > API & Integrations**.

## Option 0: schedule inside Apify (recommended base for all options)

1. Open the [actor page](https://apify.com/duongtuanvu1111/app-store-keyword-rank-tracker) and click **Try for free**.
2. Paste your apps (App Store ids or URLs, Google Play packages or URLs), your keywords and your countries. Turn **Only changes** on.
3. Click **Start** once. This first run is the baseline: every ranked app comes back as `new`.
4. Click **Save as a new task**, for example `aso-ranks-daily`. The task now has its own rank history.
5. Go to **Schedules > Create new**, choose daily, and add the task.

Now every run contains only the ranks that moved since the day before. The sections below send them somewhere you will see them.

## n8n

Import [`n8n/workflow.json`](n8n/workflow.json), or build it yourself:

1. In n8n, create a credential of type **Header Auth**. Set **Name** to `Authorization` and **Value** to `Bearer <your Apify token>`.
2. Add a **Schedule Trigger** node: every day.
3. Add an **HTTP Request** node:
   - Method: `POST`
   - URL: `https://api.apify.com/v2/acts/duongtuanvu1111~app-store-keyword-rank-tracker/run-sync-get-dataset-items`
   - Authentication: Generic Credential Type, then Header Auth, then the credential from step 1
   - Send Body: on, Body Content Type: JSON, Specify Body: Using JSON
   - JSON: `{"apps": ["123456789", "com.your.app"], "keywords": ["your keyword"], "countries": ["us"], "onlyChanges": true}`
   - Options, Timeout: `310000` (the sync endpoint waits up to 300 seconds)

   n8n turns each row of the returned array into one item. If no rank moved, the array is empty and the workflow stops here.
4. Add an **IF** node with the condition `{{ $json.status }}` **is not equal to** `error`. Send the false branch to a separate channel if you want to hear about errors.
5. On the true branch, add a **Slack** node (Send Message) with the text:

   ```
   {{ $json.store }} {{ $json.country }} "{{ $json.keyword }}": {{ $json.appName }} {{ $json.status }} {{ $json.previousRank ?? '-' }} -> {{ $json.rank ?? 'not ranked' }}
   {{ $json.url }}
   ```

6. After importing the JSON file, open the HTTP Request and Slack nodes and select your own credentials. The file contains placeholders (`REPLACE_WITH_YOUR_CREDENTIAL_ID`) instead of real credentials. Change the apps, keywords and Slack channel, then activate the workflow.

This workflow calls the actor directly, so it uses the shared API history. Keep the input the same from run to run, or use Option 0 and fetch the "rows of the last successful run" endpoint a few minutes after the Apify schedule.

## Make

1. Create a scenario and set its schedule to **Every day**.
2. Add **HTTP > Make a request**:
   - URL: `https://api.apify.com/v2/acts/duongtuanvu1111~app-store-keyword-rank-tracker/run-sync-get-dataset-items`
   - Method: `POST`
   - Headers: `Authorization` = `Bearer <your Apify token>`
   - Body type: Raw, Content type: JSON (application/json)
   - Request content: `{"apps": ["123456789", "com.your.app"], "keywords": ["your keyword"], "countries": ["us"], "onlyChanges": true}`
   - Parse response: Yes
   - Timeout: 300
3. Run the module once so Make learns the response structure.
4. Add **Flow Control > Iterator** and map the response **Data** array into it. Each bundle is now one rank row.
5. Optional: add a **filter** after the Iterator, for example `status` **Equal to** `down`, or `change` **Less than** `-3` for big drops only.
6. Add **Slack > Create a Message** and map `store`, `country`, `keyword`, `appName`, `previousRank`, `rank` and `status` into the text.
7. Save and turn the scenario on.

Make also has an official Apify app. With it you can use **Watch Actor Runs** on the task from Option 0, then **Get Dataset Items**, instead of the HTTP module. That way the task's own history is used.

## Zapier, or any webhook receiver, via Apify integrations

This keeps the schedule in Apify (Option 0) and pushes to the other tool when a run finishes.

Zapier:

1. Create a Zap. As the trigger, choose the **Apify** app and the **Finished Task Run** event, connect your Apify account, and select the task from Option 0.
2. Add the action **Apify > Fetch Dataset Items** and map the dataset ID from the trigger.
3. If the step returns several rows at once, add **Looping by Zapier** so each row is handled separately.
4. Add **Slack > Send Channel Message**, **Gmail > Send Email** or any other action.

Plain webhook (a Slack workflow webhook, your own backend):

1. Open the task from Option 0 and go to the **Integrations** tab.
2. Add an **HTTP webhook**. Set the event to **Run succeeded** and the URL to your endpoint.
3. Apify sends a JSON payload that includes `resource.defaultDatasetId`. Your endpoint then fetches `https://api.apify.com/v2/datasets/<defaultDatasetId>/items` with your token and stores the rows keyed on `store`, `appId`, `keyword`, `country` and `checkedAt`.

## Google Sheets

Simplest way: use the Apify Google Sheets integration.

1. Open the task from Option 0, go to **Integrations**, and add **Google Sheets** (connect your Google account when asked).
2. Choose the spreadsheet and set it to append the run's rows after each successful run.

For a full daily rank history (one row per app x keyword x country per day, good for charts), turn **Only changes** off in that task. With it on, the sheet is a log of rank moves only.

Do not paste a URL that contains `?token=` into a spreadsheet formula such as `IMPORTDATA`. Anyone with access to the sheet could read your token.

## Plain cron + curl

For a server you already have. No other tool needed.

1. Save the script below as `/usr/local/bin/aso-rank-changes.sh` and make it executable.

   ```bash
   #!/usr/bin/env bash
   set -euo pipefail
   rows=$(curl -sS --fail-with-body -X POST \
     "https://api.apify.com/v2/acts/duongtuanvu1111~app-store-keyword-rank-tracker/run-sync-get-dataset-items" \
     -H "Authorization: Bearer ${APIFY_TOKEN}" \
     -H "Content-Type: application/json" \
     -d '{"apps": ["123456789", "com.your.app"], "keywords": ["your keyword", "another keyword"], "countries": ["us"], "onlyChanges": true}')
   moves=$(echo "$rows" | jq -r '.[] | "\(.store) \(.country) \"\(.keyword)\": \(.appName // .appId) \(.status) \(.previousRank // "-") -> \(.rank // "-") \(.error // "")"')
   if [ -n "$moves" ]; then
     echo "$moves" | mail -s "App keyword rank changes" you@example.com
   fi
   ```

2. Put the token in a file only your user can read, for example `~/.apify_token` with `chmod 600`.
3. Add a crontab line with `crontab -e`:

   ```
   0 7 * * * APIFY_TOKEN=$(cat ~/.apify_token) /usr/local/bin/aso-rank-changes.sh
   ```

4. Make sure `jq` and a working `mail` command are installed, or replace `mail` with a `curl` POST to a Slack incoming webhook.

The run uses the shared API history, so keep one app list per script.
