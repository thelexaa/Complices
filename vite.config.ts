import { rmSync } from 'node:fs';
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import type { HtmlTagDescriptor, Plugin } from 'vite';

/**
 * Content files keep editorial QA fields (proof quotes, sample answers, vote tests, drawing hints…)
 * so tests/content.test.ts can check them. The app never shows them: drop them from the build.
 */
const QA_FIELDS: Record<string, string[]> = {
  'faits.json': ['quote', 'checkedAt', 'theme', 'difficulty'],
  'potins.json': ['theme'],
  'invites.json': ['theme'],
  'meche.json': ['sample', 'size', 'theme'],
  'ecart.json': ['votes', 'theme'],
  'synchro.json': ['difficulty', 'theme'],
  'trait.json': ['features', 'difficulty'],
  'coup.json': ['kind'],
};

function stripContentQa(): Plugin {
  const strip = (node: unknown, keys: string[]): unknown => {
    if (Array.isArray(node)) return node.map((n) => strip(n, keys));
    if (node && typeof node === 'object') {
      return Object.fromEntries(Object.entries(node).filter(([k]) => !keys.includes(k)).map(([k, v]) => [k, strip(v, keys)]));
    }
    return node;
  };
  return {
    name: 'strip-content-qa',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      const m = /\/src\/content\/data\/(?:[a-z]{2}\/)?([a-z]+\.json)$/.exec(id.split('?')[0]);
      if (!m || !QA_FIELDS[m[1]]) return null;
      return { code: JSON.stringify(strip(JSON.parse(code), QA_FIELDS[m[1]])), map: null };
    },
  };
}

/** GitHub Pages build only: link previews (Open Graph), install as an app (manifest), home screen icon. */
function webMeta(): Plugin {
  const site = 'https://thelexaa.github.io/Complices.beta.v1/';
  const title = 'Complices, jeux de soirée';
  const desc = '7 jeux de soirée sur un seul téléphone qu’on se passe : bluff, dilemmes, dessin, missions secrètes. Gratuit, sans compte.';
  return {
    name: 'web-meta',
    apply: () => process.env.NET === 'peer',
    transformIndexHtml: (): HtmlTagDescriptor[] => [
      ...[
        ['og:type', 'website'], ['og:locale', 'fr_FR'], ['og:site_name', 'Complices'], ['og:title', title],
        ['og:description', desc], ['og:url', site], ['og:image', site + 'og.jpg'], ['og:image:width', '1200'],
        ['og:image:height', '630'], ['og:image:alt', 'Logo Complices : deux disques de lumière qui se croisent'],
      ].map(([property, content]): HtmlTagDescriptor => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })),
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './apple-touch-icon.png' }, injectTo: 'head' },
    ],
  };
}

/** Native build only: the page may load nothing from outside the app (defence in depth). */
function nativeCsp(): Plugin {
  // Inline script and styles are the single-file build itself; `data:` in connect-src is the share image read back by fetch.
  const content = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'";
  return {
    name: 'native-csp',
    apply: () => process.env.NET === 'native',
    // Written as text: an escaped policy (&#39;) makes the single-file plugin think inline code is forbidden.
    transformIndexHtml: (html) => html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${content}">`),
  };
}

/**
 * Native build only: drop the website's files of public/ (link preview, web app manifest and icons, legal
 * pages). The app has its own icons and opens the legal pages online (ui/legal.tsx).
 */
function nativeWithoutSiteFiles(): Plugin {
  return {
    name: 'native-without-site-files',
    apply: () => process.env.NET === 'native',
    closeBundle() {
      for (const f of ['og.jpg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'manifest.webmanifest', 'legal']) rmSync(new URL('./dist-native/' + f, import.meta.url), { recursive: true, force: true });
    },
  };
}

export default defineConfig({
  define: {
    __SHARE_URL__: JSON.stringify(process.env.SHARE_URL ?? ''),
    __NET__: JSON.stringify(process.env.NET ?? 'room'),
  },
  plugins: [stripContentQa(), webMeta(), nativeCsp(), nativeWithoutSiteFiles(), preact(), viteSingleFile()],
  build: { target: 'es2020', assetsInlineLimit: 100000000, cssCodeSplit: false, outDir: process.env.NET === 'peer' ? 'dist-web' : process.env.NET === 'native' ? 'dist-native' : 'dist' },
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: { provider: 'v8', include: ['src/core/**', 'src/net/mythoNet.ts', 'src/store.ts'], reporter: ['text-summary', 'text'] },
  },
});
