#!/usr/bin/env node
/**
 * Generates projects.json from the public GitHub API.
 *
 * SECURITY:
 * - This script runs on GitHub Actions (or locally), NOT in the browser.
 * - The token is read from GITHUB_TOKEN / GH_PAT environment variables only.
 * - It is never written to projects.json, committed, or sent to the client.
 * - Without a token, public repositories & public stars still work.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'portfolio.config.json'), 'utf8'));
const username = (process.env.GITHUB_USERNAME || config.githubUsername || '').trim();
const token = (process.env.GITHUB_TOKEN || process.env.GH_PAT || '').trim();

if (!username || username === 'YOUR_GITHUB_USERNAME') {
  console.error('ERROR: Set "githubUsername" in portfolio.config.json');
  process.exit(1);
}

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'gharyn-portfolio-builder',
  'X-GitHub-Api-Version': '2022-11-28'
};
if (token) headers.Authorization = `Bearer ${token}`;

async function github(pathname) {
  const url = `https://api.github.com${pathname}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body.message ? ` — ${body.message}` : '';
    } catch (_) {}
    throw new Error(`GitHub API ${res.status} for ${url}${detail}`);
  }
  return res.json();
}

async function fetchAllPages(pathname) {
  const items = [];
  for (let page = 1; page <= 20; page++) {
    const sep = pathname.includes('?') ? '&' : '?';
    const batch = await github(`${pathname}${sep}per_page=100&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items;
}

function pickRepo(repo) {
  return {
    name: repo.name,
    full_name: repo.full_name,
    description: repo.description || '',
    html_url: repo.html_url,
    homepage: repo.homepage || '',
    language: repo.language || null,
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    stargazers_count: repo.stargazers_count || 0,
    forks_count: repo.forks_count || 0,
    pushed_at: repo.pushed_at || repo.updated_at,
    updated_at: repo.updated_at,
    created_at: repo.created_at,
    fork: Boolean(repo.fork),
    archived: Boolean(repo.archived)
  };
}

async function main() {
  console.log(`Fetching GitHub data for "${username}"${token ? ' (authenticated)' : ' (public API)'}`);

  const [profile, reposRaw, starredRaw] = await Promise.all([
    github(`/users/${encodeURIComponent(username)}`),
    fetchAllPages(`/users/${encodeURIComponent(username)}/repos?sort=updated`),
    fetchAllPages(`/users/${encodeURIComponent(username)}/starred`).catch((err) => {
      console.warn(`Could not fetch starred list: ${err.message}`);
      return [];
    })
  ]);

  const exclude = new Set((config.excludeRepos || []).map((n) => n.toLowerCase()));
  const starred = new Set(starredRaw.map((r) => r.full_name.toLowerCase()));

  const repos = reposRaw
    .filter((r) => !r.private)
    .filter((r) => !config.excludeForks || !r.fork)
    .filter((r) => !exclude.has(r.name.toLowerCase()) && !exclude.has(r.full_name.toLowerCase()))
    .map(pickRepo)
    .map((r) => ({ ...r, featured: starred.has(r.full_name.toLowerCase()) }))
    .sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0);
    });

  const output = {
    generatedAt: new Date().toISOString(),
    username: profile.login,
    profile: {
      name: profile.name || '',
      avatar_url: profile.avatar_url || '',
      html_url: profile.html_url || '',
      bio: profile.bio || '',
      public_repos: profile.public_repos || 0,
      followers: profile.followers || 0
    },
    totalCount: repos.length,
    featuredCount: repos.filter((r) => r.featured).length,
    repos
  };

  fs.writeFileSync(path.join(ROOT, 'projects.json'), JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`Done: ${output.totalCount} repos (${output.featuredCount} featured) → projects.json`);
}

main().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});
