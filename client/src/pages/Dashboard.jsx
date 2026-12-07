import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ClipboardPaste, FileText, FolderOpen, MoreHorizontal, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { timeAgo } from '../lib/constants.js';
import AppHeader, { UsageMeter } from '../components/AppHeader.jsx';
import { Badge, Button, EmptyState, Input, Spinner, Github } from '../components/ui.jsx';
import { useToast } from '../components/Toast.jsx';

function ProjectMenu({ onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
        }}
        className="flex size-8 items-center justify-center rounded-md text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
        aria-label="Project actions"
        aria-expanded={open}
      >
        <MoreHorizontal className="size-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-40 rounded-lg border border-line-strong bg-card p-1 shadow-xl shadow-black/50">
          <button
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              onDelete();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-300 hover:bg-red-500/10"
          >
            <Trash2 className="size-4" aria-hidden /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, onDelete }) {
  const docCount = project.documents.length;
  return (
    <Link
      to={`/projects/${project.id}`}
      className="group flex flex-col rounded-xl border border-line bg-panel p-5 transition-colors hover:border-[#4b3869] hover:bg-[#17161a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-card text-zinc-300">
            {project.sourceType === 'github' ? <Github className="size-4" aria-hidden /> : <ClipboardPaste className="size-4" aria-hidden />}
          </span>
          <h3 className="truncate font-mono text-sm font-medium text-zinc-100">{project.name}</h3>
        </div>
        <ProjectMenu onDelete={onDelete} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone={project.sourceType === 'github' ? 'violet' : 'neutral'}>{project.sourceType === 'github' ? 'GitHub' : 'Pasted'}</Badge>
        {project.language && <Badge mono>{project.language}</Badge>}
      </div>
      <div className="mt-auto flex items-center justify-between pt-5 text-xs text-zinc-500">
        <span className="flex items-center gap-1.5">
          <FileText className="size-3.5" aria-hidden />
          {docCount === 0 ? 'No docs yet' : `${docCount} doc${docCount > 1 ? 's' : ''}`}
          <span className="text-zinc-700">·</span>
          {project._count.files} file{project._count.files === 1 ? '' : 's'}
        </span>
        <span>Updated {timeAgo(project.updatedAt)}</span>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { usage } = useAuth();
  const toast = useToast();
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    api('/projects')
      .then((data) => setProjects(data.projects))
      .catch((err) => setError(err.message));
  }, []);

  async function deleteProject(project) {
    if (!window.confirm(`Delete "${project.name}" and all its generated docs? This can't be undone.`)) return;
    try {
      await api(`/projects/${project.id}`, { method: 'DELETE' });
      setProjects((list) => list.filter((p) => p.id !== project.id));
      toast(`Deleted ${project.name}`);
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  const filtered = (projects || []).filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Your projects</h1>
            <p className="mt-1 text-sm text-zinc-400">
              {projects ? `${projects.length} project${projects.length === 1 ? '' : 's'}` : 'Loading…'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <UsageMeter usage={usage} className="md:hidden" />
            {projects?.length > 0 && (
              <div className="w-56">
                <Input icon={Search} placeholder="Search projects" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search projects" />
              </div>
            )}
            <Button to="/new" variant="primary">
              <Plus className="size-4" aria-hidden /> New project
            </Button>
          </div>
        </div>

        <div className="mt-8">
          {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
          {!projects && !error && (
            <div className="flex justify-center py-20 text-zinc-500">
              <Spinner className="size-6" />
            </div>
          )}
          {projects?.length === 0 && (
            <EmptyState
              icon={FolderOpen}
              title="No projects yet"
              action={
                <Button to="/new" variant="primary">
                  <Plus className="size-4" aria-hidden /> New project
                </Button>
              }
            >
              Paste some code or import a GitHub repo to generate your first docs.
            </EmptyState>
          )}
          {projects?.length > 0 && filtered.length === 0 && (
            <p className="py-16 text-center text-sm text-zinc-500">No projects match “{query}”.</p>
          )}
          {filtered.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((project) => (
                <ProjectCard key={project.id} project={project} onDelete={() => deleteProject(project)} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
