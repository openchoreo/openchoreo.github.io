import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Layout from '@theme/Layout';
import Admonition from '@theme/Admonition';
import Link from '@docusaurus/Link';
import { useLocation } from '@docusaurus/router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import yaml from 'js-yaml';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Mermaid from '@theme/Mermaid';
import pluginsData from '@site/src/data/marketplace-plugins.json';
import { itemSlug } from '@site/src/utils/ecosystemItems';
import styles from './styles.module.css';

interface Plugin {
  id: string;
  slug?: string;
  group: string;
  name: string;
  description: string;
  category?: string;
  tags: string[];
  logoUrl?: string;
  author: string;
  sourceUrl?: string;
  overviewUrl?: string;
  default?: boolean;
  released?: boolean;
}

const plugins: Plugin[] = pluginsData as Plugin[];

const GROUP_LABELS: Record<string, string> = {
  module: 'Module',
  integration: 'Integration',
  agent: 'Agent',
  skill: 'Skill',
  'component-type': 'Component Type',
  workflow: 'Workflow',
};

const GROUP_BADGE_CLASSES: Record<string, string> = {
  module: styles.groupModule,
  integration: styles.groupIntegration,
  agent: styles.groupAgent,
  skill: styles.groupSkill,
  'component-type': styles.groupComponentType,
  workflow: styles.groupWorkflow,
};

interface Section {
  id: string;
  title: string;
  content: string;
}

const SKIP_SECTIONS = new Set(['table of contents', 'contents', 'toc']);

function stripFrontmatter(markdown: string): string {
  const lines = markdown.split('\n');
  if (lines[0]?.trim() !== '---') return markdown;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      return lines.slice(i + 1).join('\n').replace(/^\n+/, '');
    }
  }
  return markdown;
}

function parseReadme(markdown: string): { intro: string; sections: Section[] } {
  const lines = stripFrontmatter(markdown).split('\n');
  const sections: Section[] = [];
  let introLines: string[] = [];
  let inIntro = true;
  let currentTitle = '';
  let currentLines: string[] = [];

  const flushSection = () => {
    if (!currentTitle) return;
    const content = currentLines.join('\n').trim();
    if (!SKIP_SECTIONS.has(currentTitle.toLowerCase())) {
      sections.push({
        id: currentTitle.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
        title: currentTitle,
        content,
      });
    }
  };

  for (const line of lines) {
    if (line.startsWith('## ')) {
      if (inIntro) {
        inIntro = false;
      } else {
        flushSection();
      }
      currentTitle = line.slice(3).trim();
      currentLines = [];
    } else if (inIntro) {
      if (!line.startsWith('# ') && !line.startsWith('---')) {
        introLines.push(line);
      }
    } else {
      currentLines.push(line);
    }
  }
  flushSection();

  return { intro: introLines.join('\n').trim(), sections };
}

const DOC_FILENAMES: Record<string, string> = {
  skill: 'SKILL.md',
};

function toRawDocUrl(sourceUrl: string, group: string): string | null {
  if (!sourceUrl || !sourceUrl.includes('github.com') || !sourceUrl.includes('/tree/')) {
    return null;
  }
  const filename = DOC_FILENAMES[group] ?? 'README.md';
  return (
    sourceUrl
      .replace('https://github.com/', 'https://raw.githubusercontent.com/')
      .replace('/tree/', '/') +
    '/' +
    filename
  );
}

interface SkillFrontmatter {
  name?: string;
  description?: string;
  version?: string;
}

function getSkillRefs(sourceUrl: string): { repo: string; name: string } | null {
  const match = sourceUrl.match(
    /github\.com\/([^/]+\/[^/]+)\/tree\/[^/]+\/skills\/([^/?#]+)/,
  );
  if (!match) return null;
  return { repo: match[1], name: match[2] };
}

// The skills repo's root catalog.yaml holds every skill's detail-page body
// (Prerequisites / Use cases / Samples), keyed by slug. We fetch it once and
// pick out the current skill's entry.
function toSkillCatalogRawUrl(sourceUrl: string): string | null {
  const refs = getSkillRefs(sourceUrl);
  if (!refs) return null;
  const branchMatch = sourceUrl.match(
    /github\.com\/[^/]+\/[^/]+\/tree\/([^/]+)\//,
  );
  if (!branchMatch) return null;
  return `https://raw.githubusercontent.com/${refs.repo}/${branchMatch[1]}/catalog.yaml`;
}

function extractSkillBody(catalogYaml: string, slug: string): string | null {
  const doc = yaml.load(catalogYaml) as { skills?: Record<string, string> } | null;
  const body = doc?.skills?.[slug];
  return typeof body === 'string' ? body : null;
}

type MarketplaceSection = { title: string; body: string };
type MarketplaceSample = { title: string; body: string };

function parseMarketplaceSections(markdown: string): MarketplaceSection[] {
  const lines = markdown.split('\n');
  const out: MarketplaceSection[] = [];
  let title: string | null = null;
  let buf: string[] = [];
  const flush = () => {
    if (title !== null) out.push({ title, body: buf.join('\n').trim() });
    buf = [];
  };
  for (const line of lines) {
    if (line.startsWith('## ')) {
      flush();
      title = line.slice(3).trim();
    } else if (title !== null) {
      buf.push(line);
    }
  }
  flush();
  return out;
}

function parseMarketplaceSamples(body: string): MarketplaceSample[] {
  const lines = body.split('\n');
  const out: MarketplaceSample[] = [];
  let current: { title: string; lines: string[] } | null = null;
  const flush = () => {
    if (!current) return;
    out.push({ title: current.title, body: current.lines.join('\n').trim() });
    current = null;
  };
  for (const line of lines) {
    if (line.startsWith('### ')) {
      flush();
      current = { title: line.slice(4).trim(), lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  flush();
  return out;
}

function parseSkillFrontmatter(markdown: string): SkillFrontmatter | null {
  const lines = markdown.split('\n');
  if (lines[0]?.trim() !== '---') return null;
  let endIdx = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') {
      endIdx = i;
      break;
    }
  }
  if (endIdx === -1) return null;
  const fm = lines.slice(1, endIdx);
  const result: SkillFrontmatter = {};

  const stripQuotes = (s: string) => s.replace(/^["']|["']$/g, '');

  for (let i = 0; i < fm.length; i++) {
    const line = fm[i];
    const topMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*):\s*(.*)$/);
    if (topMatch) {
      const key = topMatch[1];
      const rawValue = topMatch[2].trim();
      if (key === 'description') {
        if (rawValue === '|' || rawValue === '>') {
          const collected: string[] = [];
          for (let j = i + 1; j < fm.length; j++) {
            const next = fm[j];
            if (next === '' || /^\s/.test(next)) {
              collected.push(next.replace(/^\s+/, ''));
            } else {
              break;
            }
          }
          result.description = (rawValue === '>'
            ? collected.join(' ')
            : collected.join('\n')
          ).trim();
        } else if (rawValue) {
          result.description = stripQuotes(rawValue);
        }
      } else if (key === 'name' && rawValue) {
        result.name = stripQuotes(rawValue);
      }
    }
    const versionMatch = line.match(/^\s+version:\s*["']?([^"']+?)["']?\s*$/);
    if (versionMatch) {
      result.version = versionMatch[1].trim();
    }
  }

  return result;
}

function SampleBlock({
  sample,
  components,
}: {
  sample: MarketplaceSample;
  components: ReturnType<typeof createMdComponents>;
}) {
  const [open, setOpen] = useState(false);
  const inlineComponents = useMemo(
    () => ({
      ...components,
      p: ({ children }: { children?: ReactNode }) => <>{children}</>,
    }),
    [components],
  );
  return (
    <div className={styles.sampleBlock}>
      <button
        type="button"
        className={styles.sampleBlockToggle}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span
          className={`${styles.sampleBlockChevron} ${
            open ? styles.sampleBlockChevronOpen : ''
          }`}
          aria-hidden
        />
        <span className={styles.sampleBlockTitle}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={inlineComponents as any}
          >
            {sample.title}
          </ReactMarkdown>
        </span>
      </button>
      {open && sample.body && (
        <div className={styles.sampleBlockBody}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={components as any}
          >
            {sample.body}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard API not available
    }
  };

  return (
    <button onClick={handleCopy} className={styles.copyBtn} aria-label="Copy code" title="Copy">
      {copied ? (
        <svg className={styles.copyIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ) : (
        <svg className={styles.copyIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      )}
    </button>
  );
}

function resolveUrl(src: string, rawBaseUrl: string): string {
  if (!src) return src;
  if (
    /^(https?:)?\/\//i.test(src) ||
    src.startsWith('mailto:') ||
    src.startsWith('#') ||
    src.startsWith('data:')
  ) {
    return src;
  }
  if (!rawBaseUrl) return src;
  try {
    return new URL(src, rawBaseUrl).toString();
  } catch {
    return src;
  }
}

// GitHub alert markers (> [!WARNING]) mapped to Docusaurus admonition types, so a
// README renders the same callouts here as it does on GitHub.
const GITHUB_ALERT_TYPES: Record<string, string> = {
  NOTE: 'note',
  TIP: 'tip',
  IMPORTANT: 'info',
  WARNING: 'warning',
  CAUTION: 'danger',
};

// remark-gfm does not implement GitHub alerts, so they arrive as plain blockquotes
// with a literal "[!WARNING]" prefix. This rewrites those into an `admonition` node
// that createMdComponents renders with the theme's own Admonition component.
function remarkGithubAlerts() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (node.type === 'blockquote') {
        const paragraph = node.children?.[0];
        const text = paragraph?.type === 'paragraph' ? paragraph.children?.[0] : undefined;
        const match =
          text?.type === 'text'
            ? /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\r?\n?/.exec(text.value)
            : null;
        if (match) {
          text.value = text.value.slice(match[0].length);
          if (!text.value) {
            // The marker sat on its own; drop it, and the paragraph too if that
            // emptied it, which is the case for the multi-paragraph alert form.
            paragraph.children.shift();
            if (paragraph.children.length === 0) {
              node.children.shift();
            }
          }
          node.data = {
            ...node.data,
            hName: 'admonition',
            hProperties: { type: GITHUB_ALERT_TYPES[match[1]] },
          };
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

function createMdComponents(rawBaseUrl: string) {
  return {
    admonition({ type, children }: { type?: string; children?: ReactNode }) {
      return <Admonition type={type ?? 'note'}>{children}</Admonition>;
    },
    pre({ children }: { children?: ReactNode }) {
      return <>{children}</>;
    },
    code({ className, children }: { className?: string; children?: ReactNode }) {
      const text = String(children ?? '').replace(/\n$/, '');
      // Render Mermaid diagrams the way GitHub and the docs pages do.
      if (className === 'language-mermaid') {
        return <Mermaid value={text} />;
      }
      const isBlock = Boolean(className) || text.includes('\n');
      if (isBlock) {
        return (
          <div className={styles.codeBlockWrap}>
            <pre className={styles.codeBlock}>
              <code className={className}>{children}</code>
            </pre>
            <CopyButton text={text} />
          </div>
        );
      }
      return <code className={styles.inlineCode}>{children}</code>;
    },
    img({ src, alt }: { src?: string; alt?: string }) {
      const resolvedSrc = src ? resolveUrl(src, rawBaseUrl) : undefined;
      return (
        <img
          src={resolvedSrc}
          alt={alt ?? ''}
          className={styles.mdImage}
          loading="lazy"
        />
      );
    },
    a({ href, children }: { href?: string; children?: ReactNode }) {
      const resolvedHref = href ? resolveUrl(href, rawBaseUrl) : undefined;
      const isExternal = Boolean(resolvedHref && /^https?:\/\//i.test(resolvedHref));
      return (
        <a
          href={resolvedHref}
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {children}
        </a>
      );
    },
  };
}

// Extracts the slug segment from an /ecosystem/<slug> pathname. Returns null
// for /ecosystem/ itself or a malformed segment.
function matchPathSlug(pathname: string): string | null {
  const pathMatch = pathname.match(/\/ecosystem\/([^/]+)\/?$/);
  if (!pathMatch) return null;
  try {
    return decodeURIComponent(pathMatch[1]);
  } catch {
    return null;
  }
}

export default function EcosystemItem(): ReactNode {
  const location = useLocation();
  const slug = useMemo(() => matchPathSlug(location.pathname), [location.pathname]);

  const plugin = plugins.find((p) => itemSlug(p) === slug);
  const defaultLogo = useBaseUrl('/img/openriti-icon-ink.svg');
  const [logoFailed, setLogoFailed] = useState(false);

  const [readmeRaw, setReadmeRaw] = useState<string | null>(null);
  const [readmeLoading, setReadmeLoading] = useState(false);
  const [readmeError, setReadmeError] = useState(false);
  const [marketplaceRaw, setMarketplaceRaw] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(0);

  const tabListRef = useRef<HTMLElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateTabAffordances = useCallback(() => {
    const tabListEl = tabListRef.current;
    if (!tabListEl) return;
    const { scrollLeft, scrollWidth, clientWidth } = tabListEl;
    setCanScrollLeft(scrollLeft > 1);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
  }, []);

  const scrollTabs = useCallback((dir: 'left' | 'right') => {
    const tabListEl = tabListRef.current;
    if (!tabListEl) return;
    const scrollDistance = tabListEl.clientWidth * 0.7;
    tabListEl.scrollBy({
      left: dir === 'left' ? -scrollDistance : scrollDistance,
      behavior: 'smooth',
    });
  }, []);

  const rawUrl = plugin?.sourceUrl ? toRawDocUrl(plugin.sourceUrl, plugin.group) : null;
  const skillRefs =
    plugin?.group === 'skill' && plugin.sourceUrl
      ? getSkillRefs(plugin.sourceUrl)
      : null;
  const marketplaceUrl =
    plugin?.group === 'skill' && plugin.sourceUrl
      ? toSkillCatalogRawUrl(plugin.sourceUrl)
      : null;
  const skillSlug = skillRefs?.name ?? null;

  useEffect(() => {
    setReadmeRaw(null);
    setReadmeError(false);
    setActiveTab(0);
    setLogoFailed(false);
    if (!rawUrl) {
      setReadmeLoading(false);
      return;
    }
    const controller = new AbortController();
    setReadmeLoading(true);
    fetch(rawUrl, { signal: controller.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((text) => {
        setReadmeRaw(text);
        setReadmeLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setReadmeError(true);
        setReadmeLoading(false);
      });
    return () => controller.abort();
  }, [rawUrl]);

  useEffect(() => {
    setMarketplaceRaw(null);
    if (!marketplaceUrl || !skillSlug) return;
    const controller = new AbortController();
    fetch(marketplaceUrl, { signal: controller.signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((text) => setMarketplaceRaw(extractSkillBody(text, skillSlug)))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // 404 / network / parse error: silently omit the marketplace sections
      });
    return () => controller.abort();
  }, [marketplaceUrl, skillSlug]);

  const isSkill = plugin?.group === 'skill';

  const parsed = useMemo(
    () =>
      readmeRaw && !isSkill ? parseReadme(readmeRaw) : { intro: '', sections: [] },
    [readmeRaw, isSkill],
  );

  const skillInfo = useMemo(
    () => (readmeRaw && isSkill ? parseSkillFrontmatter(readmeRaw) : null),
    [readmeRaw, isSkill],
  );

  // The tabs use a roving tabindex, so Tab reaches the tab list but cannot move
  // within it — arrow keys (and Home/End) are what select another tab, per the
  // WAI-ARIA tabs pattern. Without this the other sections are pointer-only.
  const handleTabKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      const { sections } = parsed;
      if (sections.length === 0) return;

      let next: number | null = null;
      if (event.key === 'ArrowRight') next = (activeTab + 1) % sections.length;
      else if (event.key === 'ArrowLeft')
        next = (activeTab - 1 + sections.length) % sections.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = sections.length - 1;
      if (next === null) return;

      event.preventDefault();
      setActiveTab(next);
      document.getElementById(`section-tab-${sections[next].id}`)?.focus();
    },
    [activeTab, parsed],
  );

  useEffect(() => {
    const tabListEl = tabListRef.current;
    if (!tabListEl) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    updateTabAffordances();
    const resizeObserver = new ResizeObserver(updateTabAffordances);
    resizeObserver.observe(tabListEl);
    return () => resizeObserver.disconnect();
  }, [parsed.sections.length, updateTabAffordances]);

  const usingPlaceholderLogo = !plugin?.logoUrl || logoFailed;
  const logoSrc = usingPlaceholderLogo ? defaultLogo : plugin.logoUrl;
  const groupLabel = plugin ? (GROUP_LABELS[plugin.group] ?? plugin.group) : '';
  const groupBadgeClass = plugin
    ? (GROUP_BADGE_CLASSES[plugin.group] ?? styles.groupModule)
    : styles.groupModule;
  const isGitHub = Boolean(plugin?.sourceUrl?.includes('github.com'));

  // Base URL for resolving relative image paths in the README
  const rawBaseUrl = rawUrl ? rawUrl.slice(0, rawUrl.lastIndexOf('/') + 1) : '';
  const mdComponents = useMemo(() => createMdComponents(rawBaseUrl), [rawBaseUrl]);

  const marketplaceBaseUrl = marketplaceUrl
    ? marketplaceUrl.slice(0, marketplaceUrl.lastIndexOf('/') + 1)
    : '';
  const marketplaceMdComponents = useMemo(
    () => createMdComponents(marketplaceBaseUrl),
    [marketplaceBaseUrl],
  );

  const marketplaceSections = useMemo(
    () => (marketplaceRaw ? parseMarketplaceSections(marketplaceRaw) : []),
    [marketplaceRaw],
  );

  if (!plugin) {
    return (
      <Layout title="Not Found">
        <div className={styles.notFound}>
          <p>Item not found.</p>
          <Link to="/ecosystem/">← Back to Ecosystem</Link>
        </div>
      </Layout>
    );
  }

  const hasTabs = parsed.sections.length > 1;
  const activeSection = parsed.sections[activeTab] ?? null;

  return (
    <Layout title={plugin.name} description={plugin.description}>
      <div className={styles.root}>
        {/* Breadcrumb */}
        <nav className={styles.breadcrumbBar} aria-label="Breadcrumb">
          <div className={styles.container}>
            <ol className={styles.breadcrumbList}>
              <li>
                <Link to="/ecosystem/" className={styles.breadcrumbLink}>
                  Ecosystem
                </Link>
              </li>
              <li aria-hidden>
                <svg className={styles.breadcrumbChevron} fill="currentColor" viewBox="0 0 20 20">
                  <path
                    clipRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    fillRule="evenodd"
                  />
                </svg>
              </li>
              <li>
                <Link
                  to={`/ecosystem/?group=${plugin.group}`}
                  className={styles.breadcrumbLink}
                >
                  {groupLabel}
                </Link>
              </li>
              <li aria-hidden>
                <svg className={styles.breadcrumbChevron} fill="currentColor" viewBox="0 0 20 20">
                  <path
                    clipRule="evenodd"
                    d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                    fillRule="evenodd"
                  />
                </svg>
              </li>
              <li>
                <span className={styles.breadcrumbCurrent} aria-current="page">
                  {plugin.name}
                </span>
              </li>
            </ol>
          </div>
        </nav>

        <div className={styles.container}>
          <main className={styles.main}>
            <div className={styles.card}>
            {/* Item Header */}
            <section className={styles.header}>
              <div className={styles.headerLeft}>
                <div className={styles.logoWrap}>
                  <img
                    src={logoSrc}
                    alt={usingPlaceholderLogo ? '' : `${plugin.name} logo`}
                    aria-hidden={usingPlaceholderLogo || undefined}
                    className={usingPlaceholderLogo ? `${styles.logo} ${styles.logoPlaceholder}` : styles.logo}
                    onError={() => setLogoFailed(true)}
                  />
                </div>
                <div className={styles.headerInfo}>
                  <h1 className={styles.title}>{plugin.name}</h1>
                  <div className={styles.badgeRow}>
                    <span className={`${styles.groupBadge} ${groupBadgeClass}`}>
                      {groupLabel}
                    </span>
                    {plugin.category && (
                      <span className={styles.categoryBadge}>{plugin.category}</span>
                    )}
                  </div>
                  <div className={styles.tagRow}>
                    {plugin.tags.map((tag) => (
                      <span key={tag} className={styles.tag}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <p className={styles.description}>{plugin.description}</p>
                </div>
              </div>

              {plugin.sourceUrl && (
                <div className={styles.headerActions}>
                  <a
                    href={plugin.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.externalButton}
                  >
                    {isGitHub ? 'View on GitHub' : 'View Documentation'}
                    <svg
                      className={styles.externalIcon}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                </div>
              )}
            </section>

            {/* Loading state */}
            {readmeLoading && (
              <div className={styles.stateBox}>
                <p className={styles.stateText}>Loading documentation…</p>
              </div>
            )}

            {/* Skill: About (frontmatter description) + Installation. SKILL.md body is agent-facing and skipped. */}
            {!readmeLoading && readmeRaw && isSkill && (
              <>
                {(() => {
                  const refs = plugin.sourceUrl ? getSkillRefs(plugin.sourceUrl) : null;
                  const skillName = skillInfo?.name ?? refs?.name;
                  const repo = refs?.repo;
                  const canRenderInstall = Boolean(skillName && repo);
                  const installCard = canRenderInstall ? (
                    <div key="install" className={styles.contentCard}>
                      <h2 className={styles.singleSectionTitle}>Installation</h2>
                      <div className={styles.markdownContent}>
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={mdComponents as any}
                        >
                          {[
                            '```sh',
                            `npx skills add ${repo} --skill ${skillName}`,
                            '```',
                          ].join('\n')}
                        </ReactMarkdown>
                      </div>
                    </div>
                  ) : null;
                  const updateCard = canRenderInstall ? (
                    <div key="update" className={styles.contentCard}>
                      <h2 className={styles.singleSectionTitle}>Updating</h2>
                      <div className={styles.markdownContent}>
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={mdComponents as any}
                        >
                          {[
                            'Pull the latest version of an installed skill:',
                            '',
                            '```sh',
                            `npx skills update ${skillName}`,
                            '```',
                          ].join('\n')}
                        </ReactMarkdown>
                      </div>
                    </div>
                  ) : null;

                  const renderSection = (section: MarketplaceSection, idx: number) => {
                    const isSamples =
                      section.title.trim().toLowerCase() === 'samples';
                    const samples = isSamples
                      ? parseMarketplaceSamples(section.body)
                      : [];
                    return (
                      <div key={`mp-${idx}`} className={styles.contentCard}>
                        <h2 className={styles.singleSectionTitle}>
                          {section.title}
                        </h2>
                        <div className={styles.markdownContent}>
                          {isSamples ? (
                            samples.map((s, i) => (
                              <SampleBlock
                                key={`s-${i}`}
                                sample={s}
                                components={marketplaceMdComponents}
                              />
                            ))
                          ) : (
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm, remarkGithubAlerts]}
                              components={marketplaceMdComponents as any}
                            >
                              {section.body}
                            </ReactMarkdown>
                          )}
                        </div>
                      </div>
                    );
                  };

                  const isPrereq = (s: MarketplaceSection) => {
                    const t = s.title.trim().toLowerCase();
                    return t === 'prerequisites' || t === 'prerequisite';
                  };
                  const prereqIdx = marketplaceSections.findIndex(isPrereq);
                  const prereqSection =
                    prereqIdx >= 0 ? marketplaceSections[prereqIdx] : null;
                  const otherSections = marketplaceSections.filter(
                    (_, i) => i !== prereqIdx,
                  );
                  return (
                    <>
                      {prereqSection && renderSection(prereqSection, -1)}
                      {installCard}
                      {updateCard}
                      {otherSections.map((s, i) => renderSection(s, i))}
                    </>
                  );
                })()}
              </>
            )}

            {/* README sections */}
            {!readmeLoading && readmeRaw && !isSkill && (
              <>
                {/* Intro (content before first H2) */}
                {parsed.intro && (
                  <div className={styles.introCard}>
                    <div className={styles.markdownContent}>
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm, remarkGithubAlerts]}
                        components={mdComponents as any}
                      >
                        {parsed.intro}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}

                {parsed.sections.length > 0 && (
                  <>
                    {/* Tab bar */}
                    {hasTabs && (
                      <div
                        className={[
                          styles.tabBar,
                          canScrollLeft ? styles.tabBarLeftFaded : '',
                          canScrollRight ? styles.tabBarRightFaded : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {canScrollLeft && (
                          <button
                            type="button"
                            className={`${styles.tabScrollBtn} ${styles.tabScrollBtnLeft}`}
                            aria-label="Scroll tabs left"
                            onClick={() => scrollTabs('left')}
                          >
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 19l-7-7 7-7"
                              />
                            </svg>
                          </button>
                        )}
                        <nav
                          ref={tabListRef as React.RefObject<HTMLElement>}
                          className={styles.tabList}
                          role="tablist"
                          aria-label="Section tabs"
                          onScroll={updateTabAffordances}
                          onKeyDown={handleTabKeyDown}
                        >
                          {parsed.sections.map((section, idx) => {
                            const isActive = idx === activeTab;
                            return (
                              <button
                                key={section.id}
                                id={`section-tab-${section.id}`}
                                role="tab"
                                type="button"
                                aria-selected={isActive}
                                aria-controls={`section-panel-${section.id}`}
                                tabIndex={isActive ? 0 : -1}
                                className={
                                  isActive
                                    ? `${styles.tab} ${styles.tabActive}`
                                    : styles.tab
                                }
                                onClick={() => setActiveTab(idx)}
                              >
                                {section.title}
                              </button>
                            );
                          })}
                        </nav>
                        {canScrollRight && (
                          <button
                            type="button"
                            className={`${styles.tabScrollBtn} ${styles.tabScrollBtnRight}`}
                            aria-label="Scroll tabs right"
                            onClick={() => scrollTabs('right')}
                          >
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Content card */}
                    {activeSection && (
                      <div
                        className={styles.contentCard}
                        {...(hasTabs
                          ? {
                              role: 'tabpanel',
                              id: `section-panel-${activeSection.id}`,
                              'aria-labelledby': `section-tab-${activeSection.id}`,
                              tabIndex: 0,
                            }
                          : {})}
                      >
                        {!hasTabs && (
                          <h2 className={styles.singleSectionTitle}>
                            {activeSection.title}
                          </h2>
                        )}
                        <div className={styles.markdownContent}>
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm, remarkGithubAlerts]}
                            components={mdComponents as any}
                          >
                            {activeSection.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {/* Error fetching README */}
            {!readmeLoading && readmeError && (
              <div className={styles.stateBox}>
                <p className={styles.stateText}>Could not load documentation.</p>
                {plugin.sourceUrl && (
                  <a
                    href={plugin.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.stateLink}
                  >
                    View source on GitHub →
                  </a>
                )}
              </div>
            )}

            {/* No GitHub README (docs link or no sourceUrl) */}
            {!readmeLoading && !rawUrl && !readmeError && (
              <div className={styles.stateBox}>
                <p className={styles.stateText}>
                  {plugin.sourceUrl
                    ? 'Documentation for this item is available externally.'
                    : 'No documentation available yet.'}
                </p>
                <div className={styles.stateLinkRow}>
                  {plugin.sourceUrl && (
                    <a
                      href={plugin.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.stateLink}
                    >
                      View Documentation →
                    </a>
                  )}
                  {plugin.overviewUrl && (
                    <a
                      href={plugin.overviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.stateLink}
                    >
                      Screenshots and features →
                    </a>
                  )}
                </div>
              </div>
            )}
            </div>{/* end .card */}
          </main>
        </div>
      </div>
    </Layout>
  );
}
