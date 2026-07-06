#!/usr/bin/env node
import { fetchActivity, formatEvents } from './src/github-activity.js';

const username = process.argv[2];

if (!username) {
  console.error('Usage: github-activity <username>');
  process.exit(1);
}

try {
  const events = await fetchActivity(username);

  if (events.length === 0) {
    console.log(`No recent activity found for ${username}`);
    process.exit(0);
  }

  const lines = formatEvents(events);
  for (const line of lines) {
    console.log(line);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
