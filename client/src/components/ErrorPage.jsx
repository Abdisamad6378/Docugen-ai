import { Component } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { Button, Logo } from './ui.jsx';

const PRESETS = {
  404: {
    title: "We can't find that page",
    text: 'The link may be broken, or the page may have been moved or deleted.',
  },
  403: { title: "You don't have access to this", text: 'This belongs to another account. Check you are logged in as the right person.' },
  0: { title: "We can't connect right now", text: 'Check your internet connection, then try again.' },
  500: {
    title: 'Something went wrong on our end',
    text: "It's not you, it's us. We've logged the problem. Please try again in a moment.",
  },
};

/** A full-page error in the style of big sites: code, plain headline, next steps, reference id. */
export function ErrorPage({ status = 500, title, text, requestId, onRetry }) {
  const preset = PRESETS[status] || PRESETS[status >= 500 ? 500 : 404];
  return (
    <div className="flex min-h-screen flex-col px-5 py-8 md:px-10">
      <Link to="/" aria-label="DocuGen home" className="self-start">
        <Logo />
      </Link>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center py-16">
        <p className="font-mono text-sm text-brand-ink">{status ? `Error ${status}` : 'Connection problem'}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">{title || preset.title}</h1>
        <p className="mt-4 max-w-md text-base leading-7 text-zinc-300">{text || preset.text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          {onRetry && (
            <Button variant="primary" onClick={onRetry}>
              <RotateCw className="size-4" aria-hidden /> Try again
            </Button>
          )}
          <Button to="/dashboard" variant={onRetry ? 'secondary' : 'primary'}>
            <ArrowLeft className="size-4" aria-hidden /> Back to dashboard
          </Button>
          <Button to="/" variant="ghost">
            Go to home page
          </Button>
        </div>
        {requestId && (
          <p className="mt-10 border-t border-line pt-4 font-mono text-xs text-zinc-500">
            Reference: {requestId} · include this if you contact support
          </p>
        )}
      </main>
    </div>
  );
}

/** Catches crashes in the page so users see a recovery screen instead of a blank page. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <ErrorPage
        status={500}
        title="This page stopped working"
        text="Something unexpected happened while showing this page. Reloading usually fixes it, and your saved work is safe."
        onRetry={() => window.location.reload()}
      />
    );
  }
}
