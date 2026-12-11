import { Link } from 'react-router';
import { ArrowRight, BookOpen, Boxes, Code2, Download, FileText, Settings2, Sparkles, Wand2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Badge, Button, Logo, Github } from '../components/ui.jsx';

const SAMPLE_CODE = `import express from 'express';
import { prisma } from './db.js';

const router = express.Router();

// List all invoices for the user
router.get('/invoices', async (req, res) => {
  const invoices = await prisma.invoice.findMany({
    where: { userId: req.user.id },
  });
  res.json(invoices);
});

router.post('/invoices', async (req, res) => {
  const invoice = await prisma.invoice.create({
    data: { ...req.body, userId: req.user.id },
  });
  res.status(201).json(invoice);
});`;

const STEPS = [
  { icon: Code2, title: 'Paste code or a GitHub URL', text: 'Drop in a file, or point DocuGen at any public repository.' },
  { icon: Settings2, title: 'Choose docs and detail level', text: 'README, API reference, setup guide, architecture: brief or in depth.' },
  { icon: Download, title: 'Edit, copy or download', text: 'Review in a live preview, tweak sections with AI, export Markdown.' },
];

const FEATURES = [
  { icon: FileText, title: 'README generation', text: 'A clear first page: what it does, how to install it, how to use it.' },
  { icon: BookOpen, title: 'API reference', text: 'Every endpoint or exported function, with params, responses and examples.' },
  { icon: Settings2, title: 'Setup guides', text: 'From fresh clone to running app, including env variables from your code.' },
  { icon: Boxes, title: 'Architecture overview', text: 'Components, data flow and a Mermaid diagram of how it all connects.' },
  { icon: Wand2, title: 'Revise with AI', text: 'Ask for changes to any section: "make this beginner-friendly".' },
  { icon: Download, title: 'Export as Markdown', text: 'Copy or download .md files ready to commit to your repo.' },
];

function HeroMockup() {
  return (
    <div className="relative mx-auto mt-16 grid max-w-5xl grid-cols-1 overflow-hidden border-y border-line-strong bg-panel md:grid-cols-2">
      <div className="border-b border-line md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 border-b border-line bg-surface px-4 py-2.5 font-mono text-xs text-zinc-400">
          <Code2 className="size-3.5" aria-hidden /> routes/invoices.js
        </div>
        <pre className="overflow-hidden p-4 font-mono text-[11px] leading-5 text-zinc-400">
          {SAMPLE_CODE.split('\n').map((line, i) => (
            <div key={i} className="flex gap-4">
              <span className="w-4 shrink-0 select-none text-right text-zinc-700">{i + 1}</span>
              <span className={line.trim().startsWith('//') ? 'text-zinc-600' : ''}>{line || ' '}</span>
            </div>
          ))}
        </pre>
      </div>
      <div className="p-6">
        <div className="mb-4 flex items-center gap-2 font-mono text-xs text-zinc-500">
          <FileText className="size-3.5" aria-hidden /> README.md
        </div>
        <h3 className="text-2xl font-semibold tracking-tight">invoice-api</h3>
        <p className="mt-2 text-xs leading-6 text-zinc-400">A REST API for creating and managing invoices, built with Express and Prisma.</p>
        <div className="mt-3 flex gap-2">
          <Badge mono tone="green">Node.js ≥ 22</Badge>
          <Badge mono>Express 5</Badge>
        </div>
        <h4 className="mt-5 border-b border-line-strong pb-1 text-sm font-semibold">API endpoints</h4>
        <div className="mt-3 overflow-hidden rounded-lg border border-line-strong text-xs">
          {[
            ['GET', '/invoices', 'List invoices', 'green'],
            ['POST', '/invoices', 'Create an invoice', 'blue'],
          ].map(([method, path, desc, tone]) => (
            <div key={method} className="flex items-center gap-3 border-t border-line px-3 py-2.5 first:border-t-0">
              <Badge mono tone={tone}>{method}</Badge>
              <code className="font-mono text-brand-ink">{path}</code>
              <span className="ml-auto text-zinc-400">{desc}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-zinc-400">
          <Badge tone="amber" className="mr-2">⚠ TODO: verify</Badge>
          Authentication middleware not shown in source.
        </p>
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 hidden size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-on-brand md:flex">
        <ArrowRight className="size-4" aria-hidden />
      </div>
    </div>
  );
}

const CONTACTS = [
  {
    label: 'WhatsApp',
    detail: '0793 580 640',
    qr: '/whatsapp-qr.svg',
    href: `https://wa.me/254793580640?text=${encodeURIComponent('Hello Abdisamad, I would like to learn more about DocuGen for my team. When would be a convenient time to talk?')}`,
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 md:px-7">
          <Link to="/" aria-label="DocuGen home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-zinc-400 md:flex">
            <a href="#how-it-works" className="hover:text-zinc-100">How it works</a>
            <a href="#features" className="hover:text-zinc-100">Features</a>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Button to="/dashboard" variant="primary" size="sm">Go to dashboard</Button>
            ) : (
              <>
                <Button to="/login" variant="ghost" size="sm">Log in</Button>
                <Button to="/signup" variant="primary" size="sm">Get started</Button>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative px-5 pb-24 pt-20 md:px-7">
        <div className="relative mx-auto max-w-3xl text-center">
          <Badge tone="brand" className="mb-6">
            <Sparkles className="size-3" aria-hidden /> AI documentation for developers
          </Badge>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-[-1.5px] md:text-6xl">
            Docs your code deserves,{' '}
            <span className="text-brand-ink">in seconds.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-zinc-400">
            Paste code or drop a GitHub link. DocuGen uses AI to write your README, API reference and setup guide, grounded in
            your actual code.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button to={user ? '/new' : '/signup'} variant="primary" size="lg">
              Generate docs free <ArrowRight className="size-4" aria-hidden />
            </Button>
            <Button size="lg" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
              See how it works
            </Button>
          </div>
        </div>
        <HeroMockup />
      </section>

      <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-surface px-5 py-24 md:px-7">
        <div className="mx-auto max-w-[1200px]">
          <h2 className="text-center text-3xl font-semibold tracking-tight">How it works</h2>
          <p className="mt-3 text-center text-zinc-300">Three steps from code to documentation.</p>
          <ol className="mt-14 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step.title} className="rounded-xl bg-card px-6 py-7 md:px-7">
                <div className="flex items-center justify-between">
                  <step.icon className="size-5 text-brand" aria-hidden />
                  <span className="font-mono text-3xl font-semibold text-zinc-600">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-semibold text-zinc-100">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 border-t border-line px-5 py-24 md:px-7">
        <div className="mx-auto max-w-[1200px]">
          <h2 className="text-center text-3xl font-semibold tracking-tight">Everything your project needs</h2>
          <p className="mt-3 text-center text-zinc-300">Four kinds of documentation, generated from the code you already wrote.</p>
          <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="group rounded-xl bg-panel p-7 transition-colors hover:bg-card">
                <feature.icon className="size-5 text-brand" aria-hidden />
                <h3 className="mt-4 font-semibold text-zinc-100">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-zinc-300">{feature.text}</p>
              </li>
            ))}
          </ul>
          <div className="mt-20 border-t border-line pt-14 text-center">
            <h2 className="text-2xl font-semibold tracking-tight">Stop putting off your docs.</h2>
            <p className="mt-2 text-zinc-400">Your next README is one click away.</p>
            <Button to={user ? '/new' : '/signup'} variant="primary" size="lg" className="mt-6">
              Get started free <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-line px-5 py-10 md:px-7">
        <div className="mx-auto mb-8 flex max-w-[1200px] flex-col items-center gap-6 rounded-xl bg-card p-6 md:flex-row md:p-8">
          <div className="text-center md:mr-auto md:text-left">
            <h2 className="text-lg font-semibold text-zinc-100">Bring DocuGen to your team</h2>
            <p className="mt-1 text-sm text-zinc-400">Scan the code or tap it to start a conversation on WhatsApp. I’ll respond to discuss your documentation needs.</p>
          </div>
          <div className="flex gap-4">
            {CONTACTS.map((c) => (
              <a key={c.label} href={c.href} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2">
                <span className="rounded-lg bg-white p-2">
                  <img src={c.qr} alt={`QR code: ${c.label}`} width="112" height="112" className="size-[112px]" />
                </span>
                <span className="text-xs font-medium text-brand group-hover:text-brand-ink">{c.label}</span>
                <span className="text-[11px] text-zinc-500">{c.detail}</span>
              </a>
            ))}
          </div>
        </div>
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <Link to="/" aria-label="DocuGen home" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <Logo className="opacity-80" />
          </Link>
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-3.5" aria-hidden /> Built with Claude
          </span>
          <span className="flex items-center gap-1.5">
            <Github className="size-3.5" aria-hidden /> © 2026 DocuGen
          </span>
        </div>
      </footer>
    </div>
  );
}
