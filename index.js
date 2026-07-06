#!/usr/bin/env node
import { fetchActivity, formatEvents } from './src/github-activity.js';
import { readFileSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

// ANSI escape codes for coloring without external dependencies
const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, '..');

function getVersion() {
  try {
    const pkgPath = join(__dirname, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    return pkg.version || '1.0.0';
  } catch {
    return '1.0.0';
  }
}

const arg = process.argv[2];

if (!arg || arg === '--help' || arg === '-h') {
  console.log(`
${CYAN}GitHub User Activity CLI${RESET} - Version ${getVersion()}

${YELLOW}Usage:${RESET}
  github-activity <username>
  node index.js <username>

${YELLOW}Options:${RESET}
  -h, --help     Show this help message
  -v, --version  Show version information

${YELLOW}Environment Variables:${RESET}
  GITHUB_TOKEN   Optional personal access token to avoid API rate limits
`);
  process.exit(0);
}

if (arg === '--version' || arg === '-v') {
  console.log(`github-activity v${getVersion()}`);
  process.exit(0);
}

const username = arg;

try {
  console.log(`${CYAN}Fetching recent activity for user "${username}"...${RESET}\n`);
  const events = await fetchActivity(username);

  if (events.length === 0) {
    console.log(`${YELLOW}No recent activity found for "${username}".${RESET}`);
    process.exit(0);
  }

  const lines = formatEvents(events);
  for (const line of lines) {
    if (line.startsWith('- ')) {
      console.log(`${GREEN}•${RESET} ${line.slice(2)}`);
    } else {
      console.log(line);
    }
  }
} catch (err) {
  console.error(`${RED}Error:${RESET} ${err.message}`);
  process.exit(1);
}
