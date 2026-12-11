import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import legacy from '@vitejs/plugin-legacy';
import postcss from 'postcss';
import postcssPresetEnv from 'postcss-preset-env';

// Browsers that support ES modules get the modern bundle, lowered and polyfilled to these versions.
const MODERN_TARGETS = ['chrome >= 64', 'edge >= 79', 'firefox >= 67', 'safari >= 12', 'ios >= 12', 'samsung >= 9', 'opera >= 51'];
// Browsers without ES module support get a separate fallback bundle built for these.
// Floor is the first versions with native generators and (except Safari 10.1) async/await: below that Babel's regenerator
// transform crashes on some dependency code and makes the build take minutes.
const LEGACY_TARGETS = ['chrome >= 55', 'firefox >= 53', 'safari >= 10.1', 'ios >= 10.3', 'samsung >= 6', 'opera >= 42', 'edge >= 15'];

/** Splits `a,b(c,d),e` on top-level commas only. */
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim());
}

/** Expands every `:where(x, y)` in a selector into plain `x` / `y` variants. */
function unwrapWhere(selector) {
  const at = selector.indexOf(':where(');
  if (at === -1) return [selector];
  let depth = 0;
  let end = at + ':where('.length;
  for (; end < selector.length; end++) {
    if (selector[end] === '(') depth++;
    else if (selector[end] === ')') {
      if (depth === 0) break;
      depth--;
    }
  }
  const inner = selector.slice(at + ':where('.length, end);
  const before = selector.slice(0, at);
  const after = selector.slice(end + 1);
  return splitTopLevel(inner).flatMap((arg) => unwrapWhere(before + arg + after));
}

/**
 * Chrome < 88 and Safari < 14 drop any rule using `:where()` (Tailwind uses it for space-y,
 * divide-y, group-hover and preflight resets). Add a plain copy of each such rule that only
 * applies under `html.no-where`, a class an inline script in index.html sets on those browsers.
 * Modern browsers never match the copies, so their cascade is untouched.
 */
function whereFallback() {
  return {
    postcssPlugin: 'where-fallback',
    OnceExit(root) {
      root.walkRules((rule) => {
        if (!rule.selector.includes(':where(')) return;
        const plain = rule.selectors
          .flatMap(unwrapWhere)
          .map((sel) => (/^html\b/.test(sel) ? sel.replace(/^html/, 'html.no-where') : `html.no-where ${sel}`));
        rule.cloneAfter({ selectors: plain });
      });
    },
  };
}

/**
 * Tailwind v4 writes CSS for 2023+ browsers: everything sits in cascade layers, which older
 * browsers skip entirely, leaving the page unstyled. Rewrite the final CSS so they can read it.
 */
function olderBrowserCss() {
  const processor = postcss([
    postcssPresetEnv({
      browsers: [...MODERN_TARGETS, ...LEGACY_TARGETS],
      stage: 2,
      features: { 'cascade-layers': true, 'oklab-function': true, 'color-mix-function': true },
    }),
    whereFallback(),
  ]);
  return {
    name: 'older-browser-css',
    apply: 'build',
    async generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'asset' && file.fileName.endsWith('.css')) {
          const result = await processor.process(String(file.source), { from: undefined });
          file.source = result.css;
        }
      }
    },
  };
}

// plugin-legacy's modern-browser check imports a `data:` URL (an import.meta.resolve test).
const DATA_URL_IMPORT = /import\s*'data:text\/javascript,[^']*';/g;

/**
 * The site's Content-Security-Policy (vercel.json) does not allow `data:` scripts, so drop
 * plugin-legacy's `data:` import from the modern chunks and the inline detection script.
 * The rest of the check (import.meta, dynamic import, async generators) still sends any
 * browser below MODERN_TARGETS to the legacy bundle. The inline scripts that remain are
 * allowed in vercel.json by their sha256 hashes: rebuild and update those if they change.
 */
function cspSafeLegacy() {
  return {
    name: 'csp-safe-legacy',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk' && !file.fileName.includes('-legacy')) {
          file.code = file.code.replace(DATA_URL_IMPORT, '');
        } else if (file.type === 'asset' && file.fileName.endsWith('.html')) {
          file.source = String(file.source).replace(DATA_URL_IMPORT, '');
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    legacy({ targets: LEGACY_TARGETS, modernTargets: MODERN_TARGETS, modernPolyfills: true }),
    olderBrowserCss(),
    cspSafeLegacy(),
  ],
  server: {
    // In development, forward /api calls to the Express server.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
