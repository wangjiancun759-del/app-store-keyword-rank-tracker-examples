// Run App Store & Google Play Keyword Rank Tracker and print each app's rank.
//
// npm install apify-client
// APIFY_TOKEN=... node javascript_example.mjs
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });

const input = {
    // iOS: App Store id or URL. Android: package name or Google Play URL. Mix freely.
    apps: ['https://apps.apple.com/us/app/notion-notes-tasks-ai/id1232780281', 'notion.id'],
    keywords: ['notes', 'planner'],
    countries: ['us', 'gb', 'au'],
    maxDepth: 200, // 1-200 on iOS; Google Play shows at most 30 apps per search
    onlyChanges: false, // true: only rows whose rank changed since the last run, plus errors
};

// Starts the run and waits for it to finish.
const run = await client.actor('duongtuanvu1111/app-store-keyword-rank-tracker').call(input);
const { items } = await client.dataset(run.defaultDatasetId).listItems();

for (const row of items) {
    if (row.status === 'error') {
        console.log(`ERROR ${row.appId} ${row.keyword}/${row.country}: ${row.error}`);
        continue;
    }
    const rank = row.rank ?? `not in top ${row.resultsChecked}`;
    console.log(`${row.store.padEnd(8)} ${row.country} ${row.keyword.padEnd(14)} #${rank} (was ${row.previousRank ?? '-'}, ${row.status}, source ${row.rankSource ?? '-'})  ${row.appName}`);
}
