import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { SEO_DEFAULT_ORIGIN, SEO_TAB_META, SEO_TOPIC_CATALOG } from './src/data/seoCatalog.ts';

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveOrigin(req: express.Request): string {
  const configuredAppUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  const forwardedProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim();
  const host = req.get('host');
  if (host && !host.startsWith('0.0.0.0') && !host.startsWith('127.0.0.1')) {
    return `${forwardedProto || req.protocol || 'https'}://${host}`;
  }
  return configuredAppUrl || SEO_DEFAULT_ORIGIN;
}

const DEFAULT_GSC_TOKEN = '0bS6O0qKoaeHmRhT1NhzetehAfD4yKTyELCNr06WmTk';

function extractVerificationToken(rawInput?: string): string {
  const raw = (rawInput || '').trim();
  if (!raw) return DEFAULT_GSC_TOKEN;
  const metaMatch = raw.match(/content=["']([^"']+)["']/i);
  let token = metaMatch ? metaMatch[1].trim() : raw;
  if (token.startsWith('google-site-verification=')) {
    token = token.slice('google-site-verification='.length).trim();
  }
  if (token.length < 16 || !/^[A-Za-z0-9_-]+$/.test(token)) {
    return DEFAULT_GSC_TOKEN;
  }
  return token;
}

function buildHeadMetadataHtml(req: express.Request, html: string): string {
  const topicId = typeof req.query.topic === 'string' ? req.query.topic.trim() : '';
  const tabId = typeof req.query.tab === 'string' ? req.query.tab.trim() : '';

  const origin = resolveOrigin(req);
  const ogImageUrl = `${origin}/og-share.jpg`;

  const topic = topicId ? SEO_TOPIC_CATALOG[topicId] : undefined;
  const tabMeta = tabId ? SEO_TAB_META[tabId] : undefined;

  let pageTitle = SEO_TAB_META.home.title;
  let pageDesc = SEO_TAB_META.home.description;
  let canonicalUrl = `${origin}/`;
  let ogType = 'website';
  let jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'نسمة الحياة',
    url: canonicalUrl,
    inLanguage: 'ar',
    applicationCategory: 'HealthApplication',
    operatingSystem: 'All',
    description: pageDesc,
    image: ogImageUrl,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EGP',
    },
  };

  if (topic) {
    pageTitle = `${topic.title} — نسمة الحياة`;
    pageDesc = topic.description;
    canonicalUrl = `${origin}/?topic=${encodeURIComponent(topic.id)}`;
    ogType = 'article';
    jsonLd = {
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
          image: ogImageUrl,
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
    };
  } else if (tabMeta && tabId !== 'home') {
    pageTitle = tabMeta.title;
    pageDesc = tabMeta.description;
    canonicalUrl = `${origin}${tabMeta.pathSuffix}`;
  }

  const safeTitle = escapeHtmlAttr(pageTitle);
  const safeDesc = escapeHtmlAttr(pageDesc);
  const safeUrl = escapeHtmlAttr(canonicalUrl);
  const safeImage = escapeHtmlAttr(ogImageUrl);

  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/,
      `<link rel="canonical" href="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/,
      `<meta property="og:url" content="${safeUrl}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/,
      `<meta property="og:type" content="${ogType}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/,
      `<meta property="og:image" content="${safeImage}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/,
      `<meta name="twitter:image" content="${safeImage}" />`
    )
    .replace(
      /<script id="nesma-seo-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script id="nesma-seo-jsonld" type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
    )
    .replace(
      /<meta\s+name="google-site-verification"[\s\S]*?\/>/,
      `<meta name="google-site-verification" content="${escapeHtmlAttr(
        extractVerificationToken(process.env.GOOGLE_SITE_VERIFICATION)
      )}" />`
    );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Dynamic domain-aware robots.txt, sitemap.xml, and Play Store TWA Digital Asset Links
  app.get('/robots.txt', (req, res) => {
    const origin = resolveOrigin(req);
    res
      .status(200)
      .type('text/plain; charset=utf-8')
      .send(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = resolveOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const staticTabs = [
      { loc: `${origin}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
      { loc: `${origin}/?tab=explore`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${origin}/?tab=relaxation`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
      { loc: `${origin}/?tab=assessments`, lastmod: today, changefreq: 'monthly', priority: '0.85' },
      { loc: `${origin}/?tab=support`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${origin}/?tab=about`, lastmod: today, changefreq: 'monthly', priority: '0.75' },
    ];
    const topicUrls = Object.values(SEO_TOPIC_CATALOG).map((topic) => ({
      loc: `${origin}/?topic=${encodeURIComponent(topic.id)}`,
      lastmod: topic.updatedAt || today,
      changefreq: 'monthly',
      priority: '0.85',
    }));

    const xmlEntries = [...staticTabs, ...topicUrls]
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeHtmlAttr(u.loc)}</loc>\n    <lastmod>${escapeHtmlAttr(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n');

    res
      .status(200)
      .type('application/xml; charset=utf-8')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlEntries}\n</urlset>\n`);
  });

  app.get('/.well-known/assetlinks.json', (_req, res) => {
    const packageName = (process.env.ANDROID_PACKAGE_NAME || 'app.nesmatalhayat.twa').trim();
    const fingerprint = (
      process.env.ANDROID_SHA256_FINGERPRINT ||
      '00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00'
    ).trim();
    res.status(200).json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: packageName,
          sha256_cert_fingerprints: [fingerprint],
        },
      },
    ]);
  });

  // API endpoint for natural calm image generation
  app.post('/api/gemini/generate-image', async (req, res) => {
    try {
      const { prompt, aspectRatio } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio || '16:9',
          },
        },
      });

      let imageUrl: string | null = null;
      let textOutput: string | null = null;

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const base64 = part.inlineData.data;
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageUrl = `data:${mime};base64,${base64}`;
        } else if (part.text) {
          textOutput = part.text;
        }
      }

      if (!imageUrl) {
        return res.status(500).json({ error: textOutput || 'لم يتم توليد الصورة بنجاح' });
      }

      res.json({ imageUrl, text: textOutput });
    } catch (err: any) {
      const rawMsg = String(err?.message || '');
      const status = Number(err?.status) || (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED') ? 429 : rawMsg.includes('403') || rawMsg.includes('PERMISSION_DENIED') ? 403 : 500);

      if (status === 429) {
        console.warn('Gemini image generation quota exceeded (429 RESOURCE_EXHAUSTED).');
        return res.status(429).json({
          code: 'QUOTA_EXCEEDED',
          error:
            'خدمة توليد الصور بالذكاء الاصطناعي تتطلب مفتاح Gemini مدفوعاً (تم استنفاد حصة المستوى المجاني 429). يمكنك اختيار مفتاح مفعل الفوترة من Settings > Secrets أو عرض المشهد الطبيعي الجاهز.',
        });
      }

      if (status === 403 || rawMsg.includes('API_KEY_INVALID')) {
        console.warn('Gemini image generation key/permission error:', status);
        return res.status(status).json({
          code: 'AUTH_ERROR',
          error:
            'تعذر التحقق من مفتاح خدمة توليد الصور. يرجى مراجعة المفتاح في Settings > Secrets.',
        });
      }

      console.error('Image generation error:', rawMsg || err);
      res.status(500).json({ error: 'تعذر توليد المشهد البصري حالياً، يرجى المحاولة لاحقاً.' });
    }
  });

  // API endpoint for comprehensive psychological companion chatbot ("نسيم") with dynamic Ego State mode
  app.post('/api/gemini/companion-chat', async (req, res) => {
    try {
      const { message, history, egoStateMode } = req.body;
      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      let modeInstruction = '';
      if (egoStateMode === 'child') {
        modeInstruction =
          'أنت تتحدث الآن من منظور "الطفل الداخلي" أو لتخاطب طفل المستخدم الداخلي الخائف أو المتألم: قدم مواساة عميقة جداً، احتواء حانياً، وكلمات تطمين تلامس القلب.';
      } else if (egoStateMode === 'adult') {
        modeInstruction =
          'أنت تتحدث الآن من منظور "الراشد العاقل": قدم حكمة واقعية، تقييم هادئ للأمور، وخطوات عملية متوازنة بدون عاطفة مفرطة أو قسوة.';
      } else if (egoStateMode === 'parent') {
        modeInstruction =
          'أنت تتحدث الآن من منظور "الوالد الداعم الحنون": قدم توجيهاً لطيفاً، احمِ المستخدم من قسوة لومه لنفسه، وامنحه شعور الأمان والدعم الأبوي/الأمومي.';
      } else {
        modeInstruction =
          'وازن بذكاء بين حالات الأنا الثلاث (الطفل، الراشد، والوالد) حسب ما يحتاجه المستخدم في هذه اللحظة.';
      }

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          systemInstruction: `أنت «نسيم»، الرفيق النفسي والعاطفي الاحترافي والدافئ في تطبيق «نسمة الحياة» (Nesmat Al Hayat). ${modeInstruction}
قواعد صارمة:
- لا تقدم أبداً أي تشخيص طبي أو نفسي أو وصفات علاجية دوائية.
- تحدث بلغة عربية فصحى مبسطة، دافئة، مطمئنة، وخالية من أي تكلف.
- إذا لاحظت أزمة حادة أو أذى نفسي شديد، وجّه المستخدم بحنان إلى طلب المساعدة المتخصصة أو خطوط الطوارئ.`,
        },
        history: history || [],
      });

      const response = await chat.sendMessage({ message });
      res.json({ reply: response.text });
    } catch (err: any) {
      console.error('Companion chat error:', err);
      res.status(500).json({ error: err.message || 'خطأ داخلي في الخادم' });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });

    app.get('/', async (req, res, next) => {
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf-8');
        const injected = buildHeadMetadataHtml(req, rawHtml);
        const transformed = await vite.transformIndexHtml(req.originalUrl, injected);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (e) {
        next(e);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexPath)) return next();
      const rawHtml = fs.readFileSync(indexPath, 'utf-8');
      const injected = buildHeadMetadataHtml(req, rawHtml);
      res.status(200).set({ 'Content-Type': 'text/html' }).send(injected);
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
