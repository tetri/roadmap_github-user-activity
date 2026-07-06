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

### Options

- `-h, --help` Show help instructions.
- `-v, --version` Show version number.

### Authentication (Optional)

To avoid GitHub API rate limits (which limit unauthenticated requests to 60 per hour), you can set the `GITHUB_TOKEN` environment variable with a personal access token:

```bash
# Linux/macOS
export GITHUB_TOKEN=your_token_here

# Windows (PowerShell)
$env:GITHUB_TOKEN="your_token_here"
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

| Event Type        | Output Format                                      |
| ----------------- | -------------------------------------------------- |
| PushEvent         | `Pushed N commits to {repo}` or `Pushed to {repo}` |
| IssuesEvent       | `Opened/Closed issue in {repo}`                    |
| WatchEvent        | `Starred {repo}`                                   |
| CreateEvent       | `Created repository/branch/tag {ref} in {repo}`    |
| DeleteEvent       | `Deleted branch/tag {ref} in {repo}`               |
| ForkEvent         | `Forked {repo}`                                    |
| PullRequestEvent  | `Opened/Closed/Merged a pull request in {repo}`    |
| IssueCommentEvent | `Commented on an issue in {repo}`                  |
| ReleaseEvent      | `Published release {tag} in {repo}`                |
| MemberEvent       | `Added/Removed {user} to {repo}`                   |
| PublicEvent       | `Made {repo} public`                               |
| GollumEvent       | `Updated wiki pages in {repo}`                     |
| Others            | `{EventType} in {repo}` (fallback)                 |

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

## Development and Testing

### Testing and Coverage

Tests use Node.js built-in `node:test` and `node:assert` — with zero external dependencies.

```bash
# Run all tests
npm test

# Run tests and view code coverage report
npm run test:coverage
```

The test suite covers:

- **`capitalize()`** — edge cases (empty string, single char, already capitalized)
- **`formatEvent()`** — all 12 supported event types + unknown fallback
- **`formatEvents()`** — list processing, empty input and validation checks
- **`fetchActivity()`** — mocked HTTP success, 404, 403, 500, GITHUB_TOKEN header injections, response validation, request timeouts, and network failure

### Code Style (Linting and Formatting)

This project uses ESLint and Prettier for code quality and consistency:

```bash
# Check code style issues
npm run lint

# Format code automatically
npm run format
```

## Architecture

See [docs/adr/](docs/adr/) for Architecture Decision Records detailing:

- **ADR-001:** Use of Node.js built-in `fetch` over third-party HTTP clients
- **ADR-002:** Pure `formatEvent()` function for testability
- **ADR-003:** Separation of library (`src/`) from CLI (`index.js`)

## GitHub Releases and Packages

This section outlines how to create releases and publish this CLI tool as a package to the GitHub Packages registry.

### 1. Creating a GitHub Release

GitHub Releases allow you to package and deliver software iterations to users. To create a release:

1. **Tag the commit** locally:
   ```bash
   git tag -a v1.0.0 -m "Release v1.0.0"
   ```
2. **Push the tag** to GitHub:
   ```bash
   git push origin v1.0.0
   ```
3. **Draft the Release on GitHub**:
   - Go to your repository on GitHub.
   - Click on **Releases** -> **Draft a new release**.
   - Select the tag `v1.0.0`.
   - Click **Generate release notes** to automatically compile the list of commits/pull requests.
   - Click **Publish release**.

Alternatively, use the [GitHub CLI (`gh`)](https://cli.github.com/):

```bash
gh release create v1.0.0 --generate-notes
```

### 2. Publishing to GitHub Packages (npm Registry)

GitHub Packages allows you to host npm packages. To prepare and publish:

#### Step A: Configure `package.json`

Change the package name to include your GitHub username or organization scope, and add the `publishConfig` field. For example:

```json
{
  "name": "@YOUR_GITHUB_USERNAME/github-activity",
  "publishConfig": {
    "registry": "https://npm.pkg.github.com"
  }
}
```

#### Step B: Local Authentication

Create or update your local `~/.npmrc` file to include your GitHub Personal Access Token (PAT) with `read:packages` and `write:packages` scopes:

```text
//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN
```

Then publish manually:

```bash
npm publish
```

#### Step C: Automated Publishing via GitHub Actions

To publish automatically whenever a new GitHub Release is published, create a workflow file at `.github/workflows/publish.yml`:

```yaml
name: Publish Package

on:
  release:
    types: [published]

jobs:
  publish:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          registry-url: 'https://npm.pkg.github.com'

      - name: Install dependencies and run tests
        run: |
          npm ci
          npm test

      - name: Publish to GitHub Packages
        run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```
