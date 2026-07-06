export async function fetchActivity(username) {
  const url = `https://api.github.com/users/${encodeURIComponent(username)}/events`;
  const response = await fetch(url, { headers: { 'User-Agent': 'github-activity-cli' } });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(`User "${username}" not found`);
    }
    if (response.status === 403) {
      throw new Error('API rate limit exceeded. Try again later.');
    }
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

export function formatEvents(events) {
  return events.map(event => formatEvent(event)).filter(Boolean);
}

export function formatEvent(event) {
  const repo = event.repo.name;

  switch (event.type) {
    case 'PushEvent': {
      const commitCount = event.payload.commits?.length || event.payload.size || event.payload.distinct_size;
      if (commitCount) {
        return `- Pushed ${commitCount} commit${commitCount !== 1 ? 's' : ''} to ${repo}`;
      }
      return `- Pushed to ${repo}`;
    }
    case 'IssuesEvent':
      return `- ${capitalize(event.payload.action)} issue in ${repo}`;
    case 'WatchEvent':
      return `- Starred ${repo}`;
    case 'CreateEvent': {
      const { ref_type, ref } = event.payload;
      if (ref_type === 'repository') return `- Created repository ${repo}`;
      return `- Created ${ref_type} ${ref || ''} in ${repo}`;
    }
    case 'DeleteEvent':
      return `- Deleted ${event.payload.ref_type} ${event.payload.ref} in ${repo}`;
    case 'ForkEvent':
      return `- Forked ${repo}`;
    case 'PullRequestEvent':
      return `- ${capitalize(event.payload.action)} a pull request in ${repo}`;
    case 'IssueCommentEvent':
      return `- Commented on an issue in ${repo}`;
    case 'ReleaseEvent':
      return `- Published release ${event.payload.release.tag_name} in ${repo}`;
    case 'MemberEvent':
      return `- ${capitalize(event.payload.action)} ${event.payload.member.login} to ${repo}`;
    case 'PublicEvent':
      return `- Made ${repo} public`;
    case 'GollumEvent':
      return `- Updated wiki pages in ${repo}`;
    default:
      return `- ${event.type} in ${repo}`;
  }
}

export function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
