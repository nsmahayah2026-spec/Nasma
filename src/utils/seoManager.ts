import { ContentItem } from '../types/nesma';
import { SEO_DEFAULT_ORIGIN, SEO_TAB_META } from '../data/seoCatalog';

function setMetaTag(attr: 'name' | 'property', key: string, value: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

function setCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

function setJsonLd(payload: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById('nesma-seo-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'nesma-seo-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(payload);
}

export function getPublicOrigin(configuredShareUrl?: string): string {
  if (configuredShareUrl && configuredShareUrl.startsWith('http')) {
    return configuredShareUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return SEO_DEFAULT_ORIGIN;
}

export function buildCleanCanonicalUrl(params: {
  origin: string;
  activeTab: string;
  topicItem?: ContentItem | null;
}): string {
  if (params.topicItem) {
    return `${params.origin}/?topic=${encodeURIComponent(params.topicItem.id)}`;
  }
  const tabMeta = SEO_TAB_META[params.activeTab];
  if (tabMeta && params.activeTab !== 'home') {
    return `${params.origin}${tabMeta.pathSuffix}`;
  }
  return `${params.origin}/`;
}

export function applyDynamicSeo(params: {
  activeTab: string;
  topicItem?: ContentItem | null;
  publicShareUrl?: string;
}): void {
  if (typeof document === 'undefined') return;

  const origin = getPublicOrigin(params.publicShareUrl);
  const ogImage = `${origin}/og-share.jpg`;
  const canonicalUrl = buildCleanCanonicalUrl({
    origin,
    activeTab: params.activeTab,
    topicItem: params.topicItem,
  });

  if (params.topicItem) {
    const topic = params.topicItem;
    const title = `${topic.title} — نسمة الحياة`;
    const description = topic.description;

    document.title = title;
    setCanonicalLink(canonicalUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:type', 'article');
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('name', 'twitter:title', title);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', ogImage);

    setJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Article',
          headline: topic.title,
          description: topic.description,
          inLanguage: 'ar',
          articleSection: topic.categoryLabel,
          keywords: [topic.categoryLabel, topic.subtopic, 'نسمة الحياة', 'توعية نفسية'],
          datePublished: topic.publishedAt,
          dateModified: topic.updatedAt,
          image: ogImage,
          mainEntityOfPage: canonicalUrl,
          author: {
            '@type': 'Organization',
            name: topic.author,
          },
          publisher: {
            '@type': 'Organization',
            name: 'نسمة الحياة',
            logo: {
              '@type': 'ImageObject',
              url: `${origin}/pwa-512x512.png`,
            },
          },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'أفهم نفسي', item: `${origin}/?tab=explore` },
            { '@type': 'ListItem', position: 3, name: topic.title, item: canonicalUrl },
          ],
        },
      ],
    });
    return;
  }

  const tabMeta = SEO_TAB_META[params.activeTab] || SEO_TAB_META.home;
  document.title = tabMeta.title;
  setCanonicalLink(canonicalUrl);
  setMetaTag('name', 'description', tabMeta.description);
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:title', tabMeta.title);
  setMetaTag('property', 'og:description', tabMeta.description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:image', ogImage);
  setMetaTag('name', 'twitter:title', tabMeta.title);
  setMetaTag('name', 'twitter:description', tabMeta.description);
  setMetaTag('name', 'twitter:image', ogImage);

  setJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'نسمة الحياة',
    url: canonicalUrl,
    inLanguage: 'ar',
    applicationCategory: 'HealthApplication',
    operatingSystem: 'All',
    description: tabMeta.description,
    image: ogImage,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EGP',
    },
  });
}

export function syncBrowserUrlForView(params: {
  activeTab: string;
  selectedContentId: string | null;
}): void {
  if (typeof window === 'undefined') return;
  try {
    const current = new URL(window.location.href);
    const next = new URL(window.location.origin + window.location.pathname);

    if (params.activeTab === 'explore' && params.selectedContentId) {
      next.searchParams.set('topic', params.selectedContentId);
    } else if (params.activeTab !== 'home' && params.activeTab !== 'admin') {
      next.searchParams.set('tab', params.activeTab);
    }

    if (current.search !== next.search) {
      window.history.replaceState({}, '', `${next.pathname}${next.search}`);
    }
  } catch {
    // Ignore history sync errors in restricted sandboxes
  }
}
