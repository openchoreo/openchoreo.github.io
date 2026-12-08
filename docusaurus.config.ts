import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import fs from 'fs';
import path from 'path';
import versions from './versions.json';
import ecosystemEntries from './src/data/marketplace-plugins.json';
import { itemSlug, itemPath } from './src/utils/ecosystemItems';

// Ecosystem items moved from /ecosystem/item/<id> to /ecosystem/<slug>. The old
// URLs are linked from the docs, the blog and externally, so keep them working:
// maps each item's current path to the old paths that should redirect to it.
// Keyed off the entry's id rather than its slug, so an item that later takes a
// custom slug does not silently lose its original URL.
const ecosystemLegacyPaths = new Map<string, string[]>(
  ecosystemEntries.map((entry) => [
    itemPath(entry),
    [
      ...new Set([entry.id, itemSlug(entry)].map((s) => `/ecosystem/item/${s}`)),
      ...(entry.id === itemSlug(entry) ? [] : [`/ecosystem/${entry.id}`]),
    ],
  ]),
);

// The docs version served unprefixed at /docs/* — must match `lastVersion` in
// the docs preset below. This is NOT always versions[0]: a pre-release can be
// prepended to versions.json while a stable release stays the default.
const lastVersion = 'v1.3.x';
const latestVersion = lastVersion;

// Docs pages that moved: maps a page's current id to the ids it had before, so
// links to the old URLs keep working. A docs version that still has the page at
// its old path keeps serving it there; the redirect only applies to versions
// where the old page is gone.
const movedDocs = new Map<string, string[]>([
  [
    'platform-engineer-guide/observability/overview',
    ['platform-engineer-guide/observability-alerting'],
  ],
  [
    'platform-engineer-guide/observability/platform-logs',
    ['platform-engineer-guide/platform-logs'],
  ],
  [
    'platform-engineer-guide/observability/cost-insights',
    ['platform-engineer-guide/cost-insights'],
  ],
  [
    'platform-engineer-guide/observability/delivery-insights',
    ['platform-engineer-guide/delivery-insights'],
  ],
  [
    'platform-engineer-guide/observability/audit-logging',
    ['platform-engineer-guide/audit-logging'],
  ],
  [
    'developer-guide/monitor-and-troubleshoot/troubleshooting',
    ['developer-guide/deploying-applications/logs-and-troubleshooting'],
  ],
]);

// Old paths that should redirect to a moved docs page, in the same docs
// version (/docs/next/, /docs/<version>/ or the unprefixed latest version).
function movedDocRedirects(existingPath: string): string[] {
  const match = existingPath.match(/^\/docs\/(.+?)\/?$/);
  if (!match) return [];
  const [first, ...rest] = match[1].split('/');
  const prefixed = first === 'next' || versions.includes(first);
  const oldIds = movedDocs.get(prefixed ? rest.join('/') : match[1]);
  if (!oldIds) return [];

  const version = prefixed ? first : lastVersion;
  const contentDir =
    version === 'next' ? 'docs' : `versioned_docs/version-${version}`;
  const oldPageExists = (id: string) =>
    ['.md', '.mdx'].some((ext) =>
      fs.existsSync(path.join(__dirname, contentDir, id + ext)),
    );
  const trailingSlash = existingPath.endsWith('/') ? '/' : '';
  return oldIds
    .filter((id) => !oldPageExists(id))
    .map((id) => `/docs/${prefixed ? `${first}/` : ''}${id}${trailingSlash}`);
}

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const config: Config = {
  title: 'OpenRiti',
  tagline:
    'Build your Internal Developer Platform with OpenRiti. Go from zero to platform, or take what you have further. One IDP for humans and agents.',
  customFields: {
    buildTimestamp: new Date().toISOString(),
    // The canonical one-sentence definition of OpenRiti. Used as the
    // homepage meta description and structured data, the llms.txt summary
    // and the "What is OpenRiti?" homepage section. The docs overview page
    // and README.md repeat it word for word; keep them in sync.
    definition:
      'OpenRiti is an open-source, self-hostable internal developer platform to run your apps, infrastructure resources and AI agents on Kubernetes.',
  },

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },
  // Set the production url of your site here
  url: 'https://openchoreo.dev',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: '/',
  // Set true for GitHub pages deployment.
  trailingSlash: true,

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'openriti-platform', // Usually your GitHub org/user name.
  projectName: 'openriti-platform.github.io', // Usually your repo name.

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  // Enable mermaid for markdown files
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  plugins: [
    '@docsearch/docusaurus-adapter',
    './plugins/docusaurus-plugin-swagger-dark-mode',
    './plugins/docusaurus-plugin-markdown-export',
    './plugins/docusaurus-plugin-llms-txt',
    './plugins/docusaurus-plugin-docs-scripts',
    './plugins/docusaurus-plugin-ecosystem-items',
    './plugins/docusaurus-plugin-github-repo',
    './plugins/docusaurus-plugin-homepage-images',
    './plugins/docusaurus-plugin-blog-thumbnails',
    ['./plugins/docusaurus-plugin-blog-pagination', { postsPerPage: 12 }],
    [
      '@docusaurus/plugin-client-redirects',
      {
        // Blog posts whose slug changed after publishing.
        redirects: [
          {
            from: '/blog/building-an-internal-developer-platform-on-azure',
            to: '/blog/how-to-build-an-internal-developer-platform-on-azure/',
          },
        ],
        // Docusaurus serves the latest docs version unprefixed (/docs/foo),
        // so /docs/<latestVersion>/foo 404s. For each real /docs/foo page,
        // register /docs/<latestVersion>/foo as an alias that redirects to it.
        // Reads latestVersion from versions.json, so no manual updates per release.
        // Moved docs pages also get redirects from their old paths (movedDocs).
        createRedirects(existingPath: string) {
          // Routes reach this hook with a trailing slash (/ecosystem/foo/).
          const ecosystemLegacy = ecosystemLegacyPaths.get(
            existingPath.replace(/\/$/, ''),
          );
          if (ecosystemLegacy) return ecosystemLegacy;

          const isDocsPath =
            existingPath === '/docs' || existingPath.startsWith('/docs/');
          const isVersionedDocsPath = versions.some((v) => {
            const versionedDocsPath = `/docs/${v}`;
            return (
              existingPath === versionedDocsPath ||
              existingPath.startsWith(`${versionedDocsPath}/`)
            );
          });
          const isLatestDocsPath = isDocsPath && !isVersionedDocsPath;
          const moved = movedDocRedirects(existingPath);

          if (!isLatestDocsPath) return moved.length ? moved : undefined;

          const aliasWithLatestVersionPrefix = existingPath.replace(
            /^\/docs/,
            `/docs/${latestVersion}`,
          );
          return [aliasWithLatestVersionPrefix, ...moved];
        },
      },
    ],
    function webpackPolyfillsPlugin() {
      const webpack = require('webpack');
      return {
        name: 'webpack-polyfills',
        configureWebpack() {
          return {
            resolve: {
              fallback: {
                stream: require.resolve('stream-browserify'),
                buffer: require.resolve('buffer/'),
              },
            },
            plugins: [
              new webpack.ProvidePlugin({
                Buffer: ['buffer', 'Buffer'],
              }),
            ],
          };
        },
      };
    },
  ],

  // Enable mermaid theme
  themes: ['@docusaurus/theme-mermaid'],

  presets: [
    [
      'classic',
      {
        docs: {
          lastVersion,
          versions: {
            // Unreleased docs at /docs/next/. Nearly every page duplicates one
            // in the latest release, so keep them out of search results.
            current: {
              noIndex: true,
            },
            'v1.4.0-m.3': {
              label: 'v1.4.0-m.3 (pre-release)',
              banner: 'unreleased',
              noIndex: true,
            },
            'v1.3.x': {
              label: 'v1.3.x',
            },
            'v1.2.x': {
              label: 'v1.2.x',
              banner: 'none',
              noIndex: true,
            },
            'v1.1.x': {
              label: 'v1.1.x',
              banner: 'none',
              noIndex: true,
            },
            'v1.0.x': {
              label: 'v1.0.x (EOL)',
              banner: 'unmaintained',
              noIndex: true,
            },
          },
          sidebarPath: './sidebars.ts',
          showLastUpdateAuthor: true,
          showLastUpdateTime: true,
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl:
            'https://github.com/openriti-platform/openriti-platform.github.io/edit/main/',
        },
        blog: {
          blogTitle: 'OpenRiti Blog',
          blogDescription:
            'Guides, release notes and stories from the OpenRiti maintainers and the community on platform engineering, internal developer platforms and Kubernetes.',
          showReadingTime: true,
          postsPerPage: 'ALL',
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
          },
          blogSidebarTitle: 'All posts',
          blogSidebarCount: 'ALL',
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl:
            'https://github.com/openriti-platform/openriti-platform.github.io/edit/main/',
          // Useful options to enforce blogging best practices
          onInlineTags: 'throw',
          onInlineAuthors: 'throw',
          onUntruncatedBlogPosts: 'throw',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
        sitemap: {
          // Google ignores changefreq and priority but uses lastmod when it is
          // accurate. Dates come from git (showLastUpdateTime above).
          lastmod: 'date',
          changefreq: null,
          priority: null,
          // Listing pages with little content of their own.
          ignorePatterns: [
            '/search/**',
            '/blog/tags/**',
            '/blog/authors/**',
            '/blog/archive/**',
          ],
        },
        gtag: {
          trackingID: 'G-5EY968JNZT',
          anonymizeIP: true,
        },
      } satisfies Preset.Options,
    ],
  ],

  headTags: [
    {
      tagName: 'link',
      attributes: { rel: 'icon', href: '/img/favicon.ico', sizes: '48x48' },
    },
    // Order matters: browsers that ignore `media` take the last icon, which must be the ink one.
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/img/openriti-favicon-white.svg',
        media: '(prefers-color-scheme: dark)',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/svg+xml',
        href: '/img/openriti-favicon-ink.svg',
        media: '(prefers-color-scheme: light)',
      },
    },
    {
      tagName: 'script',
      attributes: {},
      innerHTML: `
(function () {
  var latestDocsVersionPath = '/docs/${latestVersion}';
  var pathname = window.location.pathname;
  var normalizedPathname =
    pathname !== '/' && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

  if (normalizedPathname === latestDocsVersionPath) {
    window.location.replace('/docs/' + window.location.search + window.location.hash);
  }
})();
`,
    },
  ],

  clientModules: [
    path.join(__dirname, 'src/clientModules/gtagGuard.ts'),
    path.join(__dirname, 'src/clientModules/webVitals.ts'),
  ],

  themeConfig: {
    announcementBar: {
      id: 'openchoreo_is_now_openriti',
      // The link is a placeholder until the announcement post exists.
      content:
        '🎉 OpenChoreo is now <strong>OpenRiti</strong>. <a href="/blog/">Read the announcement →</a> 🎉',
      backgroundColor: 'var(--site-announcement-bg)',
      textColor: 'var(--site-announcement-text)',
      isCloseable: true,
    },
    docsearch: {
      appId: 'B8ST9KVWVJ',
      // Public API key: it is safe to commit it
      apiKey: '53ad1b2482e937fc0fa7b577236e6d1a',
      indexName: 'openchoreo',
      askAi: {
        assistantId: 'a5c29055-7164-4661-b4ac-8d5c28d4d593',
        // LLM-optimized index (paragraph-level markdown) used for Ask AI retrieval,
        // separate from the keyword-oriented DocSearch index above.
        indexName: 'openchoreo-llm-md',
        sidePanel: true,
        // Route chat through Agent Studio (the assistant above was created
        // under Generative AI → Agent Studio). Experimental per DocSearch docs.
        agentStudio: true,
      },
    },
    colorMode: {
      respectPrefersColorScheme: true,
    },
    image: 'img/openchoreo-opengraph.png',
    navbar: {
      logo: {
        alt: 'OpenRiti',
        src: 'img/openriti-product-ink.svg',
        srcDark: 'img/openriti-product-white.svg',
      },
      items: [
        {
          label: 'Explore',
          position: 'left',
          items: [
            {
              to: '/explore/backstage-powered-developer-portal',
              label: 'Backstage-Powered Developer Portal',
            },
            {
              to: '/explore/observability',
              label: 'Observability',
            },
            {
              to: '/explore/agentic-developer-platform',
              label: 'Agentic Developer Platform',
            },
          ],
        },
        {
          type: 'docSidebar',
          sidebarId: 'docsSidebar',
          position: 'left',
          label: 'Docs',
        },
        {
          type: 'dropdown',
          label: 'Learn',
          position: 'left',
          items: [
            {
              label: 'Self-paced courses',
              href: 'https://training.linuxfoundation.org/?s=openchoreo&filter=resources',
              className: 'navbar-no-external-icon',
            },
            { label: 'Enterprise training programs', to: '/enterprise/#training' },
            { label: 'Community support', to: '/slack' },
          ],
        },
        { to: '/ecosystem', label: 'Ecosystem', position: 'left' },
        { to: '/blog', label: 'Blog', position: 'left' },
        { to: '/community', label: 'Community', position: 'left' },
        { to: '/enterprise', label: 'Enterprise', position: 'left' },
        {
          type: 'docsVersionDropdown',
          position: 'right',
        },
        {
          type: 'custom-gitHubRepo',
          position: 'right',
        },
        {
          to: '/slack',
          position: 'right',
          className: 'header-slack-link',
          'aria-label': 'Slack channel',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Documentation',
          items: [
            {
              label: 'Overview',
              to: '/docs',
            },
            {
              label: 'Quick Start Guide',
              to: '/docs/getting-started/quick-start-guide',
            },
            {
              label: 'Concepts',
              to: '/docs/category/concepts',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'CNCF Slack (#openriti)',
              href: 'https://slack.cncf.io/',
            },
            {
              label: 'GitHub Discussions',
              href: 'https://github.com/openchoreo/openchoreo/discussions',
            },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'Blog',
              to: '/blog',
            },
            {
              label: 'GitHub',
              href: 'https://github.com/openchoreo/openchoreo',
            },
          ],
        },
      ],
      copyright: `Copyright © 2026 OpenRiti Project Authors. All rights reserved.<br>The Linux Foundation has registered trademarks and uses trademarks. For a list of trademarks of The Linux Foundation, please see our <a href="https://www.linuxfoundation.org/trademark-usage">Trademark Usage page</a>.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['bash'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
