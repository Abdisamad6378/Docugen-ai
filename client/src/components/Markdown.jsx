import { Children, isValidElement, memo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy, Sparkles } from 'lucide-react';
import Mermaid from './Mermaid.jsx';
import { cx } from './ui.jsx';

const textOf = (children) =>
  Children.toArray(children)
    .map((child) => (typeof child === 'string' ? child : isValidElement(child) ? textOf(child.props.children) : ''))
    .join('');

const METHOD_TONES = {
  GET: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
  POST: 'border-blue-500/25 bg-blue-500/10 text-blue-300',
  PUT: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  PATCH: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
  DELETE: 'border-red-500/25 bg-red-500/10 text-red-300',
};

function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      aria-label={`${label} code block`}
      className="flex min-h-9 items-center gap-2 rounded px-3 text-xs text-zinc-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
    >
      {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

function CodeBlock({ language, code }) {
  return (
    <div className="my-5 overflow-hidden rounded-lg border border-line-strong bg-[#0e0e10]">
      <div className="flex items-center justify-between border-b border-[#29292d] bg-[#1a1a1d] pl-4 pr-1 font-mono text-xs text-zinc-400">
        <span>{language || 'text'}</span>
        <CopyButton text={code} />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-violet-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function SectionHeading({ node, children, source, onRevise, disabled }) {
  // Use the exact source text so the server can find this section again.
  const heading = node?.position
    ? source.slice(node.position.start.offset, node.position.end.offset).replace(/^##\s+/, '').replace(/\s+#*\s*$/, '').trim()
    : textOf(children);
  return (
    <div className="group relative mb-3 mt-8 flex flex-wrap items-center justify-between gap-x-3 border-b border-line-strong pb-1">
      <h2 className="text-xl font-semibold tracking-tight text-zinc-100">{children}</h2>
      {onRevise && (
        <button
          onClick={() => onRevise(heading)}
          disabled={disabled}
          className="flex min-h-9 items-center gap-1.5 rounded-md border border-transparent px-2 text-xs text-violet-300 transition-opacity hover:border-[#49375f] hover:bg-[#251b32] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:hidden lg:opacity-0 lg:group-hover:opacity-100"
        >
          <Sparkles className="size-3.5" aria-hidden /> Revise section
        </button>
      )}
    </div>
  );
}

function Markdown({ content, onRevise, streaming = false }) {
  const components = {
    h1: ({ children }) => <h1 className="mb-4 text-[32px] font-semibold leading-tight tracking-[-1px] text-ink">{children}</h1>,
    h2: ({ node, children }) => (
      <SectionHeading node={node} source={content} onRevise={onRevise} disabled={streaming}>
        {children}
      </SectionHeading>
    ),
    h3: ({ children }) => <h3 className="mb-2 mt-6 text-base font-semibold text-zinc-100">{children}</h3>,
    h4: ({ children }) => <h4 className="mb-2 mt-5 text-sm font-semibold text-zinc-200">{children}</h4>,
    p: ({ children }) => <p className="my-3 text-sm leading-7 text-zinc-300">{children}</p>,
    a: ({ href, children }) => (
      <a href={href} target="_blank" rel="noreferrer" className="text-violet-300 underline decoration-violet-300/30 underline-offset-2 hover:decoration-violet-300">
        {children}
      </a>
    ),
    ul: ({ children }) => <ul className="my-3 list-disc space-y-1.5 pl-6 text-sm leading-7 text-zinc-300 marker:text-zinc-600">{children}</ul>,
    ol: ({ children }) => <ol className="my-3 list-decimal space-y-1.5 pl-6 text-sm leading-7 text-zinc-300 marker:text-zinc-500">{children}</ol>,
    li: ({ children }) => <li className="pl-1">{children}</li>,
    blockquote: ({ children }) => <blockquote className="my-4 border-l-2 border-[#4b3869] pl-4 text-zinc-400">{children}</blockquote>,
    hr: () => <hr className="my-8 border-line-strong" />,
    table: ({ children }) => (
      <div className="my-5 overflow-x-auto rounded-lg border border-line-strong">
        <table className="w-full text-left text-sm">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="bg-[#1d1d21]">{children}</thead>,
    tr: ({ children }) => <tr className="border-t border-[#2b2b30] first:border-t-0">{children}</tr>,
    th: ({ children }) => <th className="whitespace-nowrap px-4 py-3 text-xs font-medium text-zinc-300">{children}</th>,
    td: ({ children }) => <td className="px-4 py-3 align-top text-sm text-zinc-300">{children}</td>,
    strong: ({ children }) => {
      const text = textOf(children);
      if (/^⚠?\s*TODO:\s*verify/i.test(text)) {
        return (
          <span className="mr-2 inline-flex items-center gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-200">
            <span aria-hidden>⚠</span>TODO: verify
          </span>
        );
      }
      return <strong className="font-semibold text-zinc-100">{children}</strong>;
    },
    code: ({ children }) => {
      const text = textOf(children);
      if (METHOD_TONES[text]) {
        return <span className={cx('rounded border px-2 py-0.5 font-mono text-xs', METHOD_TONES[text])}>{text}</span>;
      }
      return (
        <code className="rounded border border-[#343038] bg-[#242027] px-1.5 py-0.5 font-mono text-xs text-violet-200">{children}</code>
      );
    },
    pre: ({ children }) => {
      const child = Children.toArray(children)[0];
      const className = child?.props?.className || '';
      const language = className.replace('language-', '');
      const code = textOf(child?.props?.children).replace(/\n$/, '');
      const block = <CodeBlock language={language} code={code} />;
      if (language === 'mermaid' && !streaming) return <Mermaid code={code} fallback={block} />;
      return block;
    },
  };

  return (
    <article className={cx(streaming && 'stream-cursor')}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </article>
  );
}

export default memo(Markdown);
