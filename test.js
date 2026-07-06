import { describe, it, mock, afterEach as globalAfterEach } from 'node:test';

globalAfterEach(() => {
  mock.restoreAll();
});
import assert from 'node:assert/strict';
import { fetchActivity, formatEvent, formatEvents, capitalize } from './src/github-activity.js';

// ---------------------------------------------------------------------------
// capitalize
// ---------------------------------------------------------------------------
describe('capitalize()', () => {
  it('capitalizes the first letter of a lowercase string', () => {
    assert.equal(capitalize('opened'), 'Opened');
  });

  it('does not change already capitalized strings', () => {
    assert.equal(capitalize('Opened'), 'Opened');
  });

  it('handles single character', () => {
    assert.equal(capitalize('a'), 'A');
  });

  it('handles empty string', () => {
    assert.equal(capitalize(''), '');
  });
});

// ---------------------------------------------------------------------------
// formatEvent
// ---------------------------------------------------------------------------
const repo = { name: 'user/test-repo' };

describe('formatEvent()', () => {
  it('formats PushEvent with commit count', () => {
    const event = {
      type: 'PushEvent',
      repo,
      payload: { commits: [{ sha: 'abc' }, { sha: 'def' }, { sha: 'ghi' }] },
    };
    assert.equal(formatEvent(event), '- Pushed 3 commits to user/test-repo');
  });

  it('formats PushEvent with single commit', () => {
    const event = {
      type: 'PushEvent',
      repo,
      payload: { commits: [{ sha: 'abc' }] },
    };
    assert.equal(formatEvent(event), '- Pushed 1 commit to user/test-repo');
  });

  it('formats PushEvent when commits array is empty (falls back to size)', () => {
    const event = {
      type: 'PushEvent',
      repo,
      payload: { commits: [], size: 2 },
    };
    assert.equal(formatEvent(event), '- Pushed 2 commits to user/test-repo');
  });

  it('formats PushEvent when commits and size are absent', () => {
    const event = {
      type: 'PushEvent',
      repo,
      payload: {},
    };
    assert.equal(formatEvent(event), '- Pushed to user/test-repo');
  });

  it('formats IssuesEvent (opened)', () => {
    const event = { type: 'IssuesEvent', repo, payload: { action: 'opened' } };
    assert.equal(formatEvent(event), '- Opened issue in user/test-repo');
  });

  it('formats IssuesEvent (closed)', () => {
    const event = { type: 'IssuesEvent', repo, payload: { action: 'closed' } };
    assert.equal(formatEvent(event), '- Closed issue in user/test-repo');
  });

  it('formats WatchEvent', () => {
    const event = { type: 'WatchEvent', repo, payload: {} };
    assert.equal(formatEvent(event), '- Starred user/test-repo');
  });

  it('formats CreateEvent for a repository', () => {
    const event = { type: 'CreateEvent', repo, payload: { ref_type: 'repository' } };
    assert.equal(formatEvent(event), '- Created repository user/test-repo');
  });

  it('formats CreateEvent for a branch', () => {
    const event = { type: 'CreateEvent', repo, payload: { ref_type: 'branch', ref: 'feature-x' } };
    assert.equal(formatEvent(event), '- Created branch feature-x in user/test-repo');
  });

  it('formats CreateEvent for a tag', () => {
    const event = { type: 'CreateEvent', repo, payload: { ref_type: 'tag', ref: 'v1.0' } };
    assert.equal(formatEvent(event), '- Created tag v1.0 in user/test-repo');
  });

  it('formats DeleteEvent', () => {
    const event = {
      type: 'DeleteEvent',
      repo,
      payload: { ref_type: 'branch', ref: 'old-feature' },
    };
    assert.equal(formatEvent(event), '- Deleted branch old-feature in user/test-repo');
  });

  it('formats ForkEvent', () => {
    const event = { type: 'ForkEvent', repo, payload: {} };
    assert.equal(formatEvent(event), '- Forked user/test-repo');
  });

  it('formats PullRequestEvent (opened)', () => {
    const event = { type: 'PullRequestEvent', repo, payload: { action: 'opened' } };
    assert.equal(formatEvent(event), '- Opened a pull request in user/test-repo');
  });

  it('formats PullRequestEvent (closed)', () => {
    const event = { type: 'PullRequestEvent', repo, payload: { action: 'closed' } };
    assert.equal(formatEvent(event), '- Closed a pull request in user/test-repo');
  });

  it('formats IssueCommentEvent', () => {
    const event = { type: 'IssueCommentEvent', repo, payload: {} };
    assert.equal(formatEvent(event), '- Commented on an issue in user/test-repo');
  });

  it('formats ReleaseEvent', () => {
    const event = { type: 'ReleaseEvent', repo, payload: { release: { tag_name: 'v2.0.0' } } };
    assert.equal(formatEvent(event), '- Published release v2.0.0 in user/test-repo');
  });

  it('formats MemberEvent', () => {
    const event = {
      type: 'MemberEvent',
      repo,
      payload: { action: 'added', member: { login: 'collab1' } },
    };
    assert.equal(formatEvent(event), '- Added collab1 to user/test-repo');
  });

  it('formats PublicEvent', () => {
    const event = { type: 'PublicEvent', repo, payload: {} };
    assert.equal(formatEvent(event), '- Made user/test-repo public');
  });

  it('formats GollumEvent', () => {
    const event = { type: 'GollumEvent', repo, payload: {} };
    assert.equal(formatEvent(event), '- Updated wiki pages in user/test-repo');
  });

  it('formats unknown event types with a fallback', () => {
    const event = { type: 'CustomEvent', repo, payload: {} };
    assert.equal(formatEvent(event), '- CustomEvent in user/test-repo');
  });
});

// ---------------------------------------------------------------------------
// formatEvents
// ---------------------------------------------------------------------------
describe('formatEvents()', () => {
  it('formats a list of events', () => {
    const events = [
      { type: 'WatchEvent', repo, payload: {} },
      { type: 'ForkEvent', repo, payload: {} },
    ];
    assert.deepEqual(formatEvents(events), ['- Starred user/test-repo', '- Forked user/test-repo']);
  });

  it('returns an empty array for an empty input', () => {
    assert.deepEqual(formatEvents([]), []);
  });

  it('filters out falsy entries (none currently)', () => {
    const events = [{ type: 'WatchEvent', repo, payload: {} }];
    assert.equal(formatEvents(events).length, 1);
  });
});

// ---------------------------------------------------------------------------
// fetchActivity – tests with mocked fetch
// ---------------------------------------------------------------------------
describe('fetchActivity()', () => {
  it('returns parsed events on a successful response', async () => {
    const fakeEvents = [{ id: 1, type: 'WatchEvent' }];
    mock.method(globalThis, 'fetch', () =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(fakeEvents),
      })
    );

    const result = await fetchActivity('someuser');
    assert.deepEqual(result, fakeEvents);
  });

  it('throws on 404', async () => {
    mock.method(globalThis, 'fetch', () => Promise.resolve({ ok: false, status: 404 }));

    await assert.rejects(() => fetchActivity('nonexistent'), /User "nonexistent" not found/);
  });

  it('throws on 403 rate limit', async () => {
    mock.method(globalThis, 'fetch', () => Promise.resolve({ ok: false, status: 403 }));

    await assert.rejects(() => fetchActivity('someuser'), /API rate limit exceeded/);
  });

  it('throws on other HTTP errors', async () => {
    mock.method(globalThis, 'fetch', () =>
      Promise.resolve({ ok: false, status: 500, statusText: 'Internal Server Error' })
    );

    await assert.rejects(
      () => fetchActivity('someuser'),
      /GitHub API error: 500 Internal Server Error/
    );
  });

  it('throws on network failure', async () => {
    mock.method(globalThis, 'fetch', () => Promise.reject(new Error('ENOTFOUND')));

    await assert.rejects(() => fetchActivity('someuser'), /ENOTFOUND/);
  });

  it('sends GITHUB_TOKEN in headers if process.env.GITHUB_TOKEN is set', async () => {
    const originalToken = process.env.GITHUB_TOKEN;
    process.env.GITHUB_TOKEN = 'secret-token-123';

    let capturedHeaders = null;
    mock.method(globalThis, 'fetch', (url, options) => {
      capturedHeaders = options.headers;
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve([]),
      });
    });

    try {
      await fetchActivity('someuser');
      assert.equal(capturedHeaders['Authorization'], 'Bearer secret-token-123');
    } finally {
      if (originalToken === undefined) {
        delete process.env.GITHUB_TOKEN;
      } else {
        process.env.GITHUB_TOKEN = originalToken;
      }
    }
  });

  it('throws an error if the response is not an array', async () => {
    mock.method(globalThis, 'fetch', () =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ message: 'not an array' }),
      })
    );

    await assert.rejects(() => fetchActivity('someuser'), /Invalid response from GitHub API/);
  });

  it('throws a timeout error if request times out', async () => {
    const timeoutErr = new Error('The operation was aborted.');
    timeoutErr.name = 'TimeoutError';
    mock.method(globalThis, 'fetch', () => Promise.reject(timeoutErr));

    await assert.rejects(() => fetchActivity('someuser'), /Request timed out/);
  });
});
