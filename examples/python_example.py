"""Run App Store & Google Play Keyword Rank Tracker and print each app's rank.

pip install apify-client
APIFY_TOKEN=... python python_example.py
"""
import os

from apify_client import ApifyClient

client = ApifyClient(os.environ["APIFY_TOKEN"])

run_input = {
    # iOS: App Store id or URL. Android: package name or Google Play URL. Mix freely.
    "apps": ["324684580", "1108187390", "com.spotify.music", "com.apple.android.music"],
    "keywords": ["music", "music player"],
    "countries": ["us", "gb"],
    "maxDepth": 50,  # 1-200 on iOS; Google Play shows at most 30 apps per search
    "onlyChanges": False,  # True: only rows whose rank changed since the last run, plus errors
    "includeTopResults": 0,  # >0 adds the top N apps of every search as rowType "top"
}

# Starts the run and waits for it to finish.
run = client.actor("duongtuanvu1111/app-store-keyword-rank-tracker").call(run_input=run_input)

for row in client.dataset(run["defaultDatasetId"]).iterate_items():
    if row["status"] == "error":
        print(f"ERROR {row['appId']} {row['keyword']}/{row['country']}: {row['error']}")
        continue
    rank = row["rank"] if row["rank"] is not None else f"not in top {row['resultsChecked']}"
    print(f"{row['store']:8} {row['country']} {row['keyword']!r:16} #{rank} "
          f"(was {row['previousRank']}, {row['status']})  {row['appName']}")
