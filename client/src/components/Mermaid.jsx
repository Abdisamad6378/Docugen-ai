import { useEffect, useId, useState } from 'react';

let mermaidPromise;
function loadMermaid() {
  // Loaded only when a document contains a diagram (the library is large).
  mermaidPromise ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      fontFamily: 'JetBrains Mono, monospace',
      themeVariables: {
        darkMode: true,
        background: '#0e0e10',
        primaryColor: '#191c14',
        primaryBorderColor: '#6f7f4a',
        primaryTextColor: '#e4e4e7',
        secondaryColor: '#202024',
        tertiaryColor: '#202024',
        lineColor: '#a9bf74',
        textColor: '#e4e4e7',
        mainBkg: '#202024',
        nodeBorder: '#414149',
        clusterBkg: '#141416',
        clusterBorder: '#303034',
        edgeLabelBackground: '#141416',
        fontSize: '13px',
      },
    });
    return mermaid;
  });
  return mermaidPromise;
}

export default function Mermaid({ code, fallback }) {
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [svg, setSvg] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    loadMermaid()
      .then((mermaid) => mermaid.render(id, code))
      .then(({ svg }) => !cancelled && setSvg(svg))
      .catch(() => {
        document.getElementById(`d${id}`)?.remove(); // mermaid leaves an error element behind
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [code, id]);

  if (failed) return fallback;
  return (
    <figure className="my-5 overflow-x-auto border-y border-line bg-surface p-5">
      {svg ? (
        <div className="mx-auto flex justify-center [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <div className="h-40 animate-pulse rounded bg-white/[0.02]" />
      )}
      <figcaption className="mt-3 text-center text-xs text-zinc-500">Proposed architecture · verify against your source</figcaption>
    </figure>
  );
}
