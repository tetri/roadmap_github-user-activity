export async function fetchActivity(username) {
  const url = `https://api.github.com/users/${encodeURIComponent(username)}/events`;

  const headers = {
    'User-Agent': 'github-activity-cli',
  };

  const token = process.env.GITHUB_TOKEN;
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    if (err.name === 'TimeoutError') {
      throw new Error(
        'Request timed out. Please check your internet connection or try again later.',
        { cause: err }
      );
    }
    throw err;
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`User "${username}" not found`);
    }
    if (response.status === 403) {
      throw new Error('API rate limit exceeded. Try again later.');
    }
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Invalid response from GitHub API: expected an array of events.');
  }

  return data;
}

export function formatEvents(events) {
  if (!Array.isArray(events)) {
    return [];
  }
  return events.map((event) => formatEvent(event)).filter(Boolean);
}

export function formatEvent(event) {
  if (!event) return null;
  const repo = event.repo?.name || 'unknown-repo';

  switch (event.type) {
    case 'PushEvent': {
      const commitCount =
        event.payload?.commits?.length || event.payload?.size || event.payload?.distinct_size;
      if (commitCount) {
        return `- Pushed ${commitCount} commit${commitCount !== 1 ? 's' : ''} to ${repo}`;
      }
      return `- Pushed to ${repo}`;
    }
    case 'IssuesEvent':
      return `- ${capitalize(event.payload?.action || 'updated')} issue in ${repo}`;
    case 'WatchEvent':
      return `- Starred ${repo}`;
    case 'CreateEvent': {
      const ref_type = event.payload?.ref_type;
      const ref = event.payload?.ref;
      if (ref_type === 'repository') return `- Created repository ${repo}`;
      return `- Created ${ref_type || 'element'} ${ref || ''} in ${repo}`;
    }
    case 'DeleteEvent':
      return `- Deleted ${event.payload?.ref_type || 'element'} ${event.payload?.ref || ''} in ${repo}`;
    case 'ForkEvent':
      return `- Forked ${repo}`;
    case 'PullRequestEvent':
      return `- ${capitalize(event.payload?.action || 'updated')} a pull request in ${repo}`;
    case 'IssueCommentEvent':
      return `- Commented on an issue in ${repo}`;
    case 'ReleaseEvent':
      return `- Published release ${event.payload?.release?.tag_name || 'unknown'} in ${repo}`;
    case 'MemberEvent':
      return `- ${capitalize(event.payload?.action || 'updated')} ${event.payload?.member?.login || 'user'} to ${repo}`;
    case 'PublicEvent':
      return `- Made ${repo} public`;
    case 'GollumEvent':
      return `- Updated wiki pages in ${repo}`;
    default:
      return `- ${event.type || 'UnknownEvent'} in ${repo}`;
  }
}

export function capitalize(str) {
  if (typeof str !== 'string' || !str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}
