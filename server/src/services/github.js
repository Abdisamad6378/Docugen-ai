import { HttpError, badRequest, notFound } from '../lib/errors.js';

export const LIMITS = {
  maxFiles: 80,
  // Keeps a full prompt under ~100k tokens, where Claude Haiku's per-token price is lowest.
  maxTotalBytes: 230 * 1024,
  maxFileBytes: 50 * 1024,
};

const IGNORED_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt', '.vercel',
  '.svelte-kit', 'vendor', '__pycache__', '.venv', 'venv', 'env', 'target', 'bin', 'obj',
  '.idea', '.vscode', '.github', '.turbo', '.cache',
]);

const LOCKFILES = new Set([
  'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb', 'bun.lock', 'Cargo.lock',
  'poetry.lock', 'composer.lock', 'Gemfile.lock', 'go.sum', 'Pipfile.lock',
]);

const CODE_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'mjs', 'cjs', 'py', 'rb', 'go', 'java', 'kt', 'php', 'cs', 'rs',
  'swift', 'vue', 'svelte', 'prisma', 'sql', 'graphql', 'gql', 'sh', 'c', 'h', 'cpp', 'dart',
]);

// Project manifest / config files that explain how a project is set up.
const KEY_FILES = new Set([
  'package.json', 'requirements.txt', 'pyproject.toml', 'setup.py', 'go.mod', 'Cargo.toml',
  'Gemfile', 'composer.json', 'Dockerfile', 'docker-compose.yml', 'docker-compose.yaml',
  '.env.example', 'Makefile', 'Procfile', 'vercel.json', 'netlify.toml', 'pom.xml', 'build.gradle',
]);

const CORE_DIRS = new Set(['src', 'app', 'lib', 'server', 'api', 'routes', 'controllers', 'services', 'models', 'pages', 'components']);

const extOf = (p) => (p.includes('.') ? p.split('.').pop().toLowerCase() : '');
const baseName = (p) => p.split('/').pop();
const isTest = (p) => /(^|\/)(__tests__|tests?|spec)\//.test(p) || /\.(test|spec)\.[a-z]+$/.test(p);

/** Accepts "https://github.com/owner/repo", ".git" URLs, /tree/... URLs or "owner/repo". */
export function parseRepoUrl(input) {
  const value = String(input || '').trim();
  const match =
    value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/.*)?$/i) ||
    value.match(/^([\w.-]+)\/([\w.-]+)$/);
  const invalid = () => badRequest('Enter a GitHub URL like https://github.com/owner/repo', { field: 'repoUrl' });
  if (!match || value.length > 300) throw invalid();
  const [, owner, repo] = match;
  // Block "." and ".." so the API path can't be redirected elsewhere on api.github.com.
  if ([owner, repo].some((part) => /^\.+$/.test(part))) throw invalid();
  return { owner, repo };
}

async function gh(path) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'docugen-app',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (res.status === 404) throw notFound('Repository not found. Check the URL and make sure the repo is public.');
  if (res.status === 403 || res.status === 429) {
    throw new HttpError(429, 'GitHub rate limit reached. Try again in a few minutes.');
  }
  if (!res.ok) throw new HttpError(502, `GitHub returned an error (${res.status}).`);
  return res.json();
}

/** Why a file can't be included, or null if it's eligible. */
function skipReason(path, size) {
  const name = baseName(path);
  if (LOCKFILES.has(name)) return 'lockfile';
  if (/\.min\.(js|css)$/.test(name)) return 'minified';
  if (!KEY_FILES.has(name) && !CODE_EXTENSIONS.has(extOf(name))) return 'not source code';
  if (size > LIMITS.maxFileBytes) return 'file too large';
  return null;
}

function priority(path) {
  const parts = path.split('/');
  if (KEY_FILES.has(baseName(path)) && parts.length <= 2) return 0;
  if (isTest(path)) return 3;
  if (parts.some((p) => CORE_DIRS.has(p)) || parts.length === 1) return 1;
  return 2;
}

/**
 * Lists a public repo's files and picks a default selection that fits the limits.
 * Returns eligible files (selected or not) plus a short list of what was skipped.
 */
export async function listRepoFiles(repoUrl) {
  const { owner, repo } = parseRepoUrl(repoUrl);
  const meta = await gh(`/repos/${owner}/${repo}`);
  if (meta.private) throw badRequest('Private repositories are not supported yet.');
  const branch = meta.default_branch;

  const tree = await gh(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);

  const eligible = [];
  const skipped = [];
  const skippedDirs = new Set();

  for (const item of tree.tree) {
    if (item.type !== 'blob') continue;
    const parts = item.path.split('/');
    const ignoredIdx = parts.findIndex((p) => IGNORED_DIRS.has(p));
    if (ignoredIdx !== -1) {
      skippedDirs.add(parts.slice(0, ignoredIdx + 1).join('/') + '/');
      continue;
    }
    const reason = skipReason(item.path, item.size);
    if (reason) skipped.push({ path: item.path, size: item.size, reason });
    else eligible.push({ path: item.path, size: item.size });
  }

  // Default selection: most useful files first, until a limit is reached.
  eligible.sort((a, b) =>
    priority(a.path) - priority(b.path) ||
    a.path.split('/').length - b.path.split('/').length ||
    a.path.localeCompare(b.path),
  );
  let total = 0;
  let count = 0;
  for (const file of eligible) {
    file.selected = count < LIMITS.maxFiles && total + file.size <= LIMITS.maxTotalBytes;
    if (file.selected) {
      total += file.size;
      count += 1;
    }
  }
  eligible.sort((a, b) => a.path.localeCompare(b.path));

  return {
    owner,
    repo,
    branch,
    repoUrl: `https://github.com/${owner}/${repo}`,
    language: meta.language,
    description: meta.description,
    files: eligible,
    skipped: [
      ...[...skippedDirs].sort().map((path) => ({ path, size: null, reason: 'ignored folder' })),
      ...skipped.slice(0, 100),
    ],
    truncated: Boolean(tree.truncated),
    limits: LIMITS,
  };
}

/** Downloads the selected files' contents from the repo. */
export async function fetchRepoFiles({ owner, repo, branch }, paths) {
  return Promise.all(
    paths.map(async (path) => {
      const url = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${path
        .split('/')
        .map(encodeURIComponent)
        .join('/')}`;
      const res = await fetch(url, { headers: { 'User-Agent': 'docugen-app' } });
      if (!res.ok) throw new HttpError(502, `Couldn't download ${path} from GitHub.`);
      const content = await res.text();
      return { path, content, sizeBytes: Buffer.byteLength(content) };
    }),
  );
}
