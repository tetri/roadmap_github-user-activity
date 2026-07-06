# GitHub User Activity CLI

A command-line interface that fetches recent GitHub activity for a given user and displays it in a human-readable format.

Built as part of the [GitHub User Activity](https://roadmap.sh/projects/github-user-activity) project on [roadmap.sh](https://roadmap.sh).

## Requirements

- [Node.js](https://nodejs.org/) >= 18 (uses built-in `fetch`)

## Usage

```bash
node index.js <username>
```

Or, after linking globally:

```bash
npm link
github-activity <username>
```

### Example

```bash
node index.js kamranahmedse
```

Sample output:

```
- Pushed 3 commits to kamranahmedse/developer-roadmap
- Opened issue in kamranahmedse/developer-roadmap
- Starred kamranahmedse/developer-roadmap
- Forked kamranahmedse/developer-roadmap
```

## Supported Event Types

| Event Type         | Output Format                                  |
|--------------------|------------------------------------------------|
| PushEvent          | `Pushed N commits to {repo}` or `Pushed to {repo}` |
| IssuesEvent        | `Opened/Closed issue in {repo}`                |
| WatchEvent         | `Starred {repo}`                               |
| CreateEvent        | `Created repository/branch/tag {ref} in {repo}`|
| DeleteEvent        | `Deleted branch/tag {ref} in {repo}`           |
| ForkEvent          | `Forked {repo}`                                |
| PullRequestEvent   | `Opened/Closed/Merged a pull request in {repo}`|
| IssueCommentEvent  | `Commented on an issue in {repo}`              |
| ReleaseEvent       | `Published release {tag} in {repo}`            |
| MemberEvent        | `Added/Removed {user} to {repo}`               |
| PublicEvent        | `Made {repo} public`                           |
| GollumEvent        | `Updated wiki pages in {repo}`                 |
| Others             | `{EventType} in {repo}` (fallback)             |

## Error Handling

- **Missing username:** Prints usage instructions and exits.
- **User not found (404):** `User "name" not found`
- **Rate limited (403):** `API rate limit exceeded. Try again later.`
- **Network errors:** Propagates the native error message.

## Project Structure

```
github-user-activity/
├── index.js              # CLI entry point
├── package.json          # Project metadata
├── test.js               # Unit test suite (node:test)
├── src/
│   └── github-activity.js # Core library (fetch + format)
├── docs/
│   └── adr/
│       └── 001-use-built-in-fetch.md
└── README.md
```

## Testing

Tests use Node.js built-in `node:test` and `node:assert` — no external dependencies.

```bash
npm test
```

The test suite covers:

- **`capitalize()`** — edge cases (empty string, single char, already capitalized)
- **`formatEvent()`** — all 12 supported event types + unknown fallback
- **`formatEvents()`** — list processing and empty input
- **`fetchActivity()`** — mocked HTTP success, 404, 403, 500, and network failure

## Architecture

See [docs/adr/](docs/adr/) for Architecture Decision Records detailing:

- **ADR-001:** Use of Node.js built-in `fetch` over third-party HTTP clients
- **ADR-002:** Pure `formatEvent()` function for testability
- **ADR-003:** Separation of library (`src/`) from CLI (`index.js`)
