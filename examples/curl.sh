#!/usr/bin/env bash
# Run App Store & Google Play Keyword Rank Tracker and print one line per app x keyword x country.
# Usage: APIFY_TOKEN=... ./curl.sh
# Needs: curl. jq is optional (used only to format the output).
set -euo pipefail
: "${APIFY_TOKEN:?Set APIFY_TOKEN (Apify Console > Settings > API & Integrations)}"

ACTOR="duongtuanvu1111~app-store-keyword-rank-tracker"

# Starts a run, waits for it to finish (up to 300 s) and returns the dataset items as JSON.
# iOS: App Store id or URL. Android: package name or Google Play URL.
curl -sS --fail-with-body -X POST \
  "https://api.apify.com/v2/acts/${ACTOR}/run-sync-get-dataset-items" \
  -H "Authorization: Bearer ${APIFY_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
        "apps": ["1110145109", "com.google.android.keep"],
        "keywords": ["notes", "notepad"],
        "countries": ["us"],
        "maxDepth": 50,
        "onlyChanges": false
      }' \
  | if command -v jq >/dev/null; then
      jq -r '.[] | if .status == "error"
        then "ERROR\t\(.appId)\t\(.keyword)\t\(.error)"
        else "\(.store)\t\(.country)\t\(.keyword)\t#\(.rank // "-") (was \(.previousRank // "-"))\t\(.status)\t\(.appName)" end'
    else
      cat
    fi
