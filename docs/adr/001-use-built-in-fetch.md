# ADR 001: Use Node.js built-in fetch for GitHub API calls

**Status:** Accepted

**Date:** 2026-07-06

## Context

The project requires fetching recent activity data from the GitHub public API (`https://api.github.com/users/<username>/events`). The main constraint is: *do not use any external libraries or frameworks to fetch the GitHub activity*.

Options considered:

1. **`http`/`https` module** – Node.js core module, available in all versions, but requires manual request/response handling, chunked data assembly, and JSON parsing.
2. **`fetch` API** – Globally available since Node.js 18 (experimental in 16–17, stable in 21+). Uses a modern Promise-based API familiar to developers across runtimes.
3. **Third-party HTTP clients** (e.g., `axios`, `got`, `node-fetch`) – Explicitly ruled out by the project requirements.

## Decision

Use Node.js's built-in **`fetch`** API.

## Rationale

- Available as a global without any `import` or `require` statement.
- Concise, Promise-based syntax with built-in JSON parsing via `response.json()`.
- Aligns with the Web API standard, making the code portable across runtimes.
- The runtime version (Node 22) provides a stable, production-grade implementation.

## Consequences

- **Positive:** No dependency management; zero install step beyond Node.js itself.
- **Positive:** Clean, readable async/await flow for HTTP requests.
- **Negative:** Not available in Node.js < 18 — users on older versions must upgrade. This is considered acceptable for a modern CLI tool.

---

# ADR 002: Format event display with a pure function

**Status:** Accepted

**Date:** 2026-07-06

## Context

Events from the GitHub API have different payload structures depending on the event type (PushEvent, IssuesEvent, WatchEvent, etc.). The CLI needs to translate each raw event into a human-readable line.

## Decision

Implement `formatEvent(event)` as a **pure function** that takes a single event object and returns a formatted string.

## Rationale

- **Testability:** Pure functions with no side effects are trivial to unit test — provide an event, assert the output string.
- **Separation of concerns:** The HTTP fetching, JSON parsing, and display formatting are decoupled.
- **Extensibility:** Adding support for a new event type means adding one `case` in a `switch` statement, with zero changes to other parts of the system.

## Consequences

- The formatting logic is isolated in its own module (`src/github-activity.js`), reusable from both the CLI entry point and tests.
- Unknown event types fall through to a `default` case that prints the raw event type, ensuring no data is silently dropped.

---

# ADR 003: Modular architecture with separate library and CLI entry point

**Status:** Accepted

**Date:** 2026-07-06

## Context

The project requirements call for a CLI binary (`github-activity <username>`) but the core logic (fetching, formatting) is also needed by the test suite. If everything lives in a single file, tests cannot import the formatting function without executing the CLI logic.

## Decision

Split the code into two files:

- **`src/github-activity.js`** — Library module exporting `fetchActivity(username)`, `formatEvent(event)`, and `formatActivity(events)`.
- **`index.js`** — Thin CLI entry point that imports from the library, reads `process.argv`, calls the library, and prints results.

## Rationale

- Tests import only the library module, never the CLI wrapper.
- The `bin` field in `package.json` points to `index.js`, giving a clean `github-activity` command after `npm link`.
- A future GUI, web interface, or REPL can reuse the same library without modification.

## Consequences

- Slight increase in file count (2 files instead of 1).
- Requires ESM (`"type": "module"`) in `package.json` for `import`/`export` syntax.
