import { useState } from 'react';
import type { ReactElement } from 'react';
import { defineComponentSide, useAddToHead, useIsPreviewMode, useSettings, useStyler } from '@mosetta/react';
import { PlatformTheme, ThemeToggle, usePlatformTheme } from '@mosetta/ui';
import '@mosetta/ui/base.css';
import '@mosetta/ui/platform-theme.css';
import './blogShowcase.styles.css';

export interface IBlogShowcaseSettings {
  readonly cabinetOrigin?: string;
  readonly docsOrigin?: string;
  readonly projectOrigin?: string;
}

const DEFAULT_SETTINGS: Required<IBlogShowcaseSettings> = {
  cabinetOrigin: 'https://platform.mosetta.link',
  docsOrigin: 'https://docs.mosetta.dev',
  projectOrigin: 'https://blog-kit.mosetta.link',
};

type TCategoryKey = 'all' | 'engineering' | 'guides' | 'releases';

interface ISampleArticle {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly category: Exclude<TCategoryKey, 'all'>;
  readonly categoryLabel: string;
  readonly date: string;
}

const SAMPLE_ARTICLES: readonly ISampleArticle[] = [
  {
    slug: 'typed-tile-architecture',
    title: 'Zero-runtime-bloat editorial blogs with Mosetta tiles',
    summary: 'Server-rendered article feeds, localized metadata, and isolated draft previews without leaving your site.',
    category: 'engineering',
    categoryLabel: 'Engineering',
    date: '2026-12-10',
  },
  {
    slug: 'category-filtering-guide',
    title: 'Structuring categories and clean /blog/{slug} routes',
    summary: 'Pair the Categories bar with Article List to filter posts cleanly via URL query parameters.',
    category: 'guides',
    categoryLabel: 'Guides',
    date: '2026-12-04',
  },
  {
    slug: 'blog-kit-release-notes',
    title: 'Blog Kit 0.0.15: responsive cover sliders & analytics script tag',
    summary: 'Includes starter /blog pages, deferred HTTPS analytics script support, and aspect-reserved gallery slides.',
    category: 'releases',
    categoryLabel: 'Releases',
    date: '2026-11-28',
  },
];

const CATEGORIES: readonly { readonly key: TCategoryKey; readonly label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'engineering', label: 'Engineering' },
  { key: 'guides', label: 'Guides' },
  { key: 'releases', label: 'Releases' },
];

const SAMPLE_SLIDES = [
  {
    id: 'cover-grid',
    title: 'Editorial cover layout',
    body: 'Aspect-ratio reserved 3:2 frames prevent layout shift before images decode.',
    label: 'Slide 1 / 3 · Cover backdrop',
  },
  {
    id: 'category-feed',
    title: 'Server-fed article list',
    body: 'Reads published pages under /blog/ automatically with category query filtering.',
    label: 'Slide 2 / 3 · Live catalog feed',
  },
  {
    id: 'analytics-script',
    title: 'Safe external analytics',
    body: 'Injects deferred HTTPS analytics scripts with validated attributes in the document head.',
    label: 'Slide 3 / 3 · Script block',
  },
] as const;

const HIGHLIGHTS = [
  {
    title: 'Article List & Starter Routes',
    body: 'Ships managed /blog and /blog/{slug} starter pages alongside a server-fed Article List tile with cover backdrops and date formatting.',
  },
  {
    title: 'Category Filtering',
    body: 'Drop Categories and Category chips above your feed to let readers filter posts cleanly via query parameters.',
  },
  {
    title: 'Responsive Image Slider',
    body: 'Present photo essays and release galleries with keyboard navigation and reserved slide proportions.',
  },
  {
    title: 'HTTPS Analytics Script Block',
    body: 'Attach privacy-friendly analytics such as Plausible or Umami safely using strict HTTPS validation and attribute allowlisting.',
  },
] as const;

function installHrefOf(cabinetOrigin: string, projectOrigin: string): string {
  const from = typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)
    ? window.location.origin
    : projectOrigin;
  const base = cabinetOrigin.replace(/\/+$/, '');
  return `${base}/install?${new URLSearchParams({ from, palette: '@mosetta/blog-kit' }).toString()}`;
}

function SlideVector({ index }: { readonly index: number }): ReactElement {
  return (
    <svg className="bksc-slide-stage__art"
         viewBox="0 0 240 120"
         fill="none"
         aria-hidden="true">
      <rect x="8"
            y="10"
            width="224"
            height="100"
            rx="10"
            stroke="currentColor"
            strokeWidth="2"
            strokeOpacity="0.45" />
      {index === 0 && (
        <>
          <rect x="24" y="26" width="96" height="68" rx="6" fill="currentColor" fillOpacity="0.18" />
          <rect x="132" y="28" width="82" height="12" rx="4" fill="currentColor" fillOpacity="0.55" />
          <rect x="132" y="48" width="68" height="8" rx="3" fill="currentColor" fillOpacity="0.28" />
          <rect x="132" y="64" width="76" height="8" rx="3" fill="currentColor" fillOpacity="0.22" />
        </>
      )}
      {index === 1 && (
        <>
          <rect x="24" y="24" width="192" height="20" rx="5" fill="currentColor" fillOpacity="0.24" />
          <rect x="24" y="52" width="192" height="20" rx="5" fill="currentColor" fillOpacity="0.16" />
          <rect x="24" y="80" width="144" height="16" rx="5" fill="currentColor" fillOpacity="0.12" />
        </>
      )}
      {index === 2 && (
        <>
          <polyline points="28,88 74,58 118,70 164,34 212,44"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round" />
          <circle cx="74" cy="58" r="4" fill="currentColor" />
          <circle cx="164" cy="34" r="4" fill="currentColor" />
          <circle cx="212" cy="44" r="4" fill="currentColor" />
        </>
      )}
    </svg>
  );
}

function BlogInteractivePreview(): ReactElement {
  const [category, setCategory] = useState<TCategoryKey>('all');
  const [slideIndex, setSlideIndex] = useState(0);

  const visibleArticles = category === 'all'
    ? SAMPLE_ARTICLES
    : SAMPLE_ARTICLES.filter((article) => article.category === category);
  const activeSlide = SAMPLE_SLIDES[slideIndex] ?? SAMPLE_SLIDES[0];

  const stepSlide = (delta: number): void => {
    setSlideIndex((current) => (current + delta + SAMPLE_SLIDES.length) % SAMPLE_SLIDES.length);
  };

  return (
    <section className="bksc-studio"
             aria-label="Interactive Blog kit preview"
             data-test-id="blog-showcase-preview">
      <div className="bksc-studio__bar">
        <span className="bksc-studio__badge">@mosetta/blog-kit · Article List · Categories · Slider</span>
        <div className="bksc-tabs"
             role="group"
             aria-label="Filter articles by category">
          {CATEGORIES.map((item) => (
            <button key={item.key}
                    type="button"
                    className={`bksc-tab${category === item.key ? ' bksc-tab--active' : ''}`}
                    data-test-id={`blog-showcase-category-${item.key}`}
                    onClick={() => setCategory(item.key)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bksc-studio__split">
        <div className="bksc-articles"
             data-test-id="blog-showcase-articles">
          {visibleArticles.map((article) => (
            <article key={article.slug}
                     className="bksc-article">
              <div className="bksc-article__meta">
                <span className="bksc-article__cat">{article.categoryLabel}</span>
                <span>{article.date}</span>
              </div>
              <h2 className="bksc-article__title">{article.title}</h2>
              <p className="bksc-article__summary">{article.summary}</p>
            </article>
          ))}
        </div>

        <div className="bksc-slider"
             data-test-id="blog-showcase-slider">
          <span className="bksc-studio__badge">{activeSlide.label}</span>
          <div className="bksc-slide-stage">
            <SlideVector index={slideIndex} />
          </div>
          <div className="bksc-slide-caption">
            <h3 className="bksc-slide-caption__title">{activeSlide.title}</h3>
            <p className="bksc-slide-caption__body">{activeSlide.body}</p>
          </div>
          <div className="bksc-slider__controls">
            <button type="button"
                    className="bksc-tab"
                    data-test-id="blog-showcase-slider-prev"
                    onClick={() => stepSlide(-1)}>
              Previous
            </button>
            <div className="bksc-slider__dots"
                 role="group"
                 aria-label="Choose slide">
              {SAMPLE_SLIDES.map((slide, idx) => (
                <button key={slide.id}
                        type="button"
                        aria-label={slide.title}
                        className={`bksc-dot${idx === slideIndex ? ' bksc-dot--active' : ''}`}
                        onClick={() => setSlideIndex(idx)} />
              ))}
            </div>
            <button type="button"
                    className="bksc-tab"
                    data-test-id="blog-showcase-slider-next"
                    onClick={() => stepSlide(1)}>
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default defineComponentSide<IBlogShowcaseSettings>({
  Component() {
    const styler = useStyler();
    const settings = useSettings<IBlogShowcaseSettings>();
    const addToHead = useAddToHead();
    const isPreview = useIsPreviewMode();
    const { theme, toggleTheme } = usePlatformTheme({
      defaultTheme: 'dark',
      scope: 'site',
      storageKey: 'mosetta.site.blog-kit.theme',
      isolated: isPreview || undefined,
    });

    if (!isPreview) {
      addToHead('nc-theme-boot', 'script', {}, PlatformTheme.bootstrapScript({
        defaultTheme: 'dark',
        scope: 'site',
        storageKey: 'mosetta.site.blog-kit.theme',
      }));
    }

    const cabinetOrigin = settings.cabinetOrigin || DEFAULT_SETTINGS.cabinetOrigin;
    const docsOrigin = settings.docsOrigin || DEFAULT_SETTINGS.docsOrigin;
    const projectOrigin = settings.projectOrigin || DEFAULT_SETTINGS.projectOrigin;
    const installHref = installHrefOf(cabinetOrigin, projectOrigin);

    return (
      <div {...styler.part('root')}
           className="dui-root bksc-page"
           data-theme={theme}
           data-test-id="blog-showcase">
        <header className="bksc-topbar">
          <div className="bksc-topbar__inner">
            <a className="bksc-brand"
               href="#top">
              <span className="bksc-brand__mark"
                    aria-hidden="true">M</span>
              <span>Mosetta Blog Kit</span>
              <span className="bksc-brand__tag">@mosetta/blog-kit</span>
            </a>
            <nav className="bksc-nav"
                 aria-label="Blog kit showcase navigation">
              <a className="bksc-nav__link"
                 href={cabinetOrigin}
                 rel="noreferrer">Cabinet</a>
              <a className="bksc-nav__link"
                 href={docsOrigin}
                 rel="noreferrer">Docs</a>
              <ThemeToggle theme={theme}
                           onToggle={toggleTheme}
                           testId="blog-showcase-theme-toggle" />
            </nav>
          </div>
        </header>

        <main id="top"
              className="bksc-main">
          <section className="bksc-hero">
            <span className="bksc-eyebrow">Official Mosetta Palette · Editorial &amp; Publishing</span>
            <h1 className="bksc-title">Everything a Mosetta blog needs beyond the UI kit.</h1>
            <p className="bksc-lead">
              Add a server-fed article list, category filtering, an image slider, safe external analytics
              scripts, and ready-to-edit /blog starter pages to any site in one click.
            </p>
            <div className="bksc-actions">
              <a className="bksc-btn bksc-btn--primary"
                 data-test-id="palette-showcase-install"
                 href={installHref}>Connect to my site</a>
              <a className="bksc-btn bksc-btn--ghost"
                 href={docsOrigin}
                 rel="noreferrer">Read documentation</a>
            </div>
            <ul className="bksc-pills"
                aria-label="Included Blog kit tiles">
              <li className="bksc-pill">Article List</li>
              <li className="bksc-pill">Categories</li>
              <li className="bksc-pill">Category</li>
              <li className="bksc-pill">Slider</li>
              <li className="bksc-pill">Script</li>
              <li className="bksc-pill">/blog starter pages</li>
            </ul>
          </section>

          <BlogInteractivePreview />

          <section className="bksc-grid"
                   aria-label="Key capabilities">
            {HIGHLIGHTS.map((item) => (
              <article key={item.title}
                       className="bksc-card">
                <h2 className="bksc-card__title">{item.title}</h2>
                <p className="bksc-card__body">{item.body}</p>
              </article>
            ))}
          </section>

          <footer className="bksc-footer">
            <span>@mosetta/blog-kit · Published from its own independent project catalog</span>
            <a className="bksc-nav__link"
               href={installHref}>Connect via Install Deep-link</a>
          </footer>
        </main>
      </div>
    );
  },
  defaultSettings() {
    return DEFAULT_SETTINGS;
  },
});
