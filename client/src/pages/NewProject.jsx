import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import Editor from '@monaco-editor/react';
import { Check, ClipboardPaste, FileCode2, Sparkles } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { AUDIENCES, DETAIL_LEVELS, DOC_TYPES, LANGUAGES, LIMITS, formatKB } from '../lib/constants.js';
import AppHeader from '../components/AppHeader.jsx';
import { Button, ErrorText, Input, Label, Segmented, Select, Spinner, cx, Github } from '../components/ui.jsx';

const SAMPLE = `// Paste your code here, or try this example.
import express from 'express';

const app = express();
app.use(express.json());

const todos = [];

// List all todos
app.get('/todos', (req, res) => res.json(todos));

// Create a todo
app.post('/todos', (req, res) => {
  const todo = { id: todos.length + 1, title: req.body.title, done: false };
  todos.push(todo);
  res.status(201).json(todo);
});

app.listen(process.env.PORT || 3000);
`;

const SOURCE_TABS = [
  { id: 'paste', label: 'Paste code', icon: ClipboardPaste },
  { id: 'github', label: 'GitHub repo', icon: Github },
];

function GithubPanel({ repo, setRepo, selected, setSelected }) {
  const [url, setUrl] = useState(repo?.repoUrl || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function fetchFiles(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/github/preview', { method: 'POST', body: { repoUrl: url } });
      setRepo(data);
      setSelected(new Set(data.files.filter((f) => f.selected).map((f) => f.path)));
    } catch (err) {
      setError(err.message);
      setRepo(null);
    } finally {
      setLoading(false);
    }
  }

  const totals = useMemo(() => {
    if (!repo) return { count: 0, bytes: 0 };
    const files = repo.files.filter((f) => selected.has(f.path));
    return { count: files.length, bytes: files.reduce((sum, f) => sum + f.size, 0) };
  }, [repo, selected]);

  const overSize = totals.bytes > LIMITS.maxTotalBytes;
  const overCount = totals.count > LIMITS.maxFiles;

  function toggle(path) {
    setSelected((current) => {
      const next = new Set(current);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });
  }

  return (
    <div>
      <form onSubmit={fetchFiles} className="flex flex-col gap-2 sm:flex-row">
        <div className="flex-1">
          <Input
            icon={Github}
            placeholder="https://github.com/username/repo"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="GitHub repository URL"
            invalid={Boolean(error)}
          />
        </div>
        <Button type="submit" loading={loading} disabled={!url.trim()}>
          Fetch files
        </Button>
      </form>
      <ErrorText>{error}</ErrorText>
      <p className="mt-2 text-xs text-zinc-500">Public repositories only. Up to {LIMITS.maxFiles} files and {formatKB(LIMITS.maxTotalBytes)} of code.</p>

      {repo && (
        <div className="mt-5 overflow-hidden rounded-lg border border-line-strong bg-[#0e0e10]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-[#1a1a1d] px-4 py-2.5 text-xs">
            <span className="flex items-center gap-2 font-mono text-zinc-300">
              <Github className="size-3.5" aria-hidden /> {repo.owner}/{repo.repo}
              <span className="text-zinc-600">@ {repo.branch}</span>
            </span>
            <span className="flex gap-3">
              <button type="button" className="text-brand-ink hover:text-brand" onClick={() => setSelected(new Set(repo.files.filter((f) => f.selected).map((f) => f.path)))}>
                Reset selection
              </button>
              <button type="button" className="text-zinc-400 hover:text-zinc-200" onClick={() => setSelected(new Set())}>
                Clear
              </button>
            </span>
          </div>
          <ul className="max-h-[380px] overflow-y-auto py-1 font-mono text-xs">
            {repo.files.map((file) => {
              const checked = selected.has(file.path);
              return (
                <li key={file.path}>
                  <label className="flex min-h-9 cursor-pointer items-center gap-3 px-4 hover:bg-white/[0.03]">
                    <span
                      className={cx(
                        'flex size-4 shrink-0 items-center justify-center rounded border',
                        checked ? 'border-brand bg-brand text-on-brand' : 'border-[#45454c]',
                      )}
                    >
                      {checked && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <input type="checkbox" className="sr-only" checked={checked} onChange={() => toggle(file.path)} />
                    <span className={cx('flex-1 truncate', checked ? 'text-zinc-200' : 'text-zinc-500')}>{file.path}</span>
                    <span className="text-zinc-600">{formatKB(file.size)}</span>
                  </label>
                </li>
              );
            })}
            {repo.skipped.map((file) => (
              <li key={`skip-${file.path}`} className="flex min-h-8 items-center gap-3 px-4 text-zinc-700">
                <span className="size-4 shrink-0" />
                <span className="flex-1 truncate line-through decoration-zinc-800">{file.path}</span>
                <span className="text-[11px]">skipped · {file.reason}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-line bg-[#1a1a1d] px-4 py-3">
            <div className="flex justify-between text-xs">
              <span className={cx(overCount ? 'text-red-300' : 'text-zinc-300')}>
                {totals.count} file{totals.count === 1 ? '' : 's'}
                {overCount && ` (max ${LIMITS.maxFiles})`}
              </span>
              <span className={cx('font-mono', overSize ? 'text-red-300' : 'text-zinc-400')}>
                {formatKB(totals.bytes)} of {formatKB(LIMITS.maxTotalBytes)} limit
              </span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#26262a]">
              <div
                className={cx('h-full rounded-full', overSize ? 'bg-red-400' : 'bg-brand')}
                style={{ width: `${Math.min(100, (totals.bytes / LIMITS.maxTotalBytes) * 100)}%` }}
              />
            </div>
            {overSize && (
              <p className="mt-2 text-xs text-red-300">
                The selection is too large ({formatKB(totals.bytes)}). Deselect some files to stay under {formatKB(LIMITS.maxTotalBytes)}.
              </p>
            )}
            {repo.truncated && <p className="mt-2 text-xs text-amber-200">This repo is very large; GitHub only returned part of its file list.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function NewProject() {
  const navigate = useNavigate();
  const { usage } = useAuth();

  const [source, setSource] = useState('paste');
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(SAMPLE);
  const [repo, setRepo] = useState(null);
  const [selected, setSelected] = useState(new Set());

  const [docTypes, setDocTypes] = useState(['readme', 'api_reference']);
  const [detailLevel, setDetailLevel] = useState('standard');
  const [audience, setAudience] = useState('experienced');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const remaining = usage ? usage.limit - usage.used : null;
  const selectedBytes = repo ? repo.files.filter((f) => selected.has(f.path)).reduce((s, f) => s + f.size, 0) : 0;
  const codeBytes = new Blob([code]).size;

  const problem =
    docTypes.length === 0
      ? 'Choose at least one document type.'
      : source === 'paste'
        ? !code.trim()
          ? 'Paste some code first.'
          : codeBytes > LIMITS.maxTotalBytes
            ? `That's ${formatKB(codeBytes)} of code; the limit is ${formatKB(LIMITS.maxTotalBytes)}.`
            : !name.trim()
              ? 'Give your project a name.'
              : null
        : !repo
          ? 'Fetch a repository first.'
          : selected.size === 0
            ? 'Select at least one file.'
            : selected.size > LIMITS.maxFiles || selectedBytes > LIMITS.maxTotalBytes
              ? 'Your file selection is over the limit.'
              : null;

  const notEnoughCredits = remaining !== null && remaining < docTypes.length;

  function toggleDocType(id) {
    setDocTypes((types) => (types.includes(id) ? types.filter((t) => t !== id) : DOC_TYPES.map((t) => t.id).filter((t) => t === id || types.includes(t))));
  }

  async function onGenerate() {
    setError('');
    setSubmitting(true);
    try {
      const options = { detailLevel, audience };
      const { project } =
        source === 'paste'
          ? await api('/projects', { method: 'POST', body: { name, language, code, ...options } })
          : await api('/projects/github', {
              method: 'POST',
              body: { name: name.trim() || repo.repo, repoUrl: repo.repoUrl, paths: [...selected], ...options },
            });
      navigate(`/projects/${project.id}`, { state: { generate: docTypes } });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-7">
        <h1 className="text-2xl font-semibold tracking-tight">New project</h1>
        <p className="mt-1 text-sm text-zinc-400">Give DocuGen some code, pick the docs you want, and let the AI write the first draft.</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="min-w-0">
            <div className="max-w-md">
              <Label htmlFor="project-name" hint={source === 'github' ? 'Defaults to the repo name' : undefined}>
                Project name
              </Label>
              <Input id="project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="invoice-api" className="font-mono" />
            </div>

            <div role="tablist" aria-label="Code source" className="mt-6 flex gap-6 border-b border-line">
              {SOURCE_TABS.map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={source === tab.id}
                  onClick={() => setSource(tab.id)}
                  className={cx(
                    '-mb-px flex min-h-11 items-center gap-2 border-b-2 text-sm transition-colors',
                    source === tab.id ? 'border-brand text-zinc-100' : 'border-transparent text-zinc-400 hover:text-zinc-200',
                  )}
                >
                  <tab.icon className="size-4" aria-hidden /> {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-5">
              {source === 'paste' ? (
                <div className="overflow-hidden rounded-lg border border-line-strong">
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-[#1a1a1d] px-3 py-2">
                    <span className="flex items-center gap-2 font-mono text-xs text-zinc-400">
                      <FileCode2 className="size-3.5" aria-hidden /> {formatKB(codeBytes)}
                    </span>
                    <Select value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Language" className="min-h-8 py-1 text-xs">
                      {LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Editor
                    height="480px"
                    language={language === 'csharp' ? 'csharp' : language}
                    theme="vs-dark"
                    value={code}
                    onChange={(value) => setCode(value ?? '')}
                    loading={<Spinner className="size-5 text-zinc-500" />}
                    options={{
                      minimap: { enabled: false },
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: 13,
                      lineHeight: 22,
                      scrollBeyondLastLine: false,
                      padding: { top: 12 },
                      tabSize: 2,
                    }}
                  />
                </div>
              ) : (
                <GithubPanel repo={repo} setRepo={setRepo} selected={selected} setSelected={setSelected} />
              )}
            </div>
          </section>

          <aside className="border-t border-line pt-5 lg:sticky lg:top-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <h2 className="font-semibold">Generation options</h2>

            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-zinc-300">Documents</p>
              <div className="flex flex-wrap gap-2">
                {DOC_TYPES.map((type) => {
                  const active = docTypes.includes(type.id);
                  return (
                    <button
                      key={type.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDocType(type.id)}
                      className={cx(
                        'flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                        active ? 'border-brand-line bg-brand-soft text-brand-ink' : 'border-line-strong text-zinc-400 hover:text-zinc-200',
                      )}
                    >
                      {active && <Check className="size-3.5" aria-hidden />}
                      {type.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-zinc-300">Detail level</p>
              <Segmented label="Detail level" options={DETAIL_LEVELS} value={detailLevel} onChange={setDetailLevel} />
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-zinc-300">Audience</p>
              <Segmented label="Audience" options={AUDIENCES} value={audience} onChange={setAudience} />
            </div>

            <Button variant="primary" className="mt-6 w-full" onClick={onGenerate} loading={submitting} disabled={Boolean(problem) || notEnoughCredits}>
              {!submitting && <Sparkles className="size-4" aria-hidden />}
              {submitting ? (source === 'github' ? 'Downloading files…' : 'Creating project…') : 'Generate documentation'}
            </Button>

            <ErrorText>{error}</ErrorText>
            {!error && problem && <p className="mt-2 text-xs text-zinc-500">{problem}</p>}
            {remaining !== null && (
              <p className={cx('mt-3 text-xs', notEnoughCredits ? 'text-red-300' : 'text-zinc-500')}>
                Uses {docTypes.length} of your {remaining} remaining generation{remaining === 1 ? '' : 's'} today.
              </p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
