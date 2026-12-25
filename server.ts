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

const RATE_LIMIT_BUCKETS = new Map<string, number[]>();

function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (RATE_LIMIT_BUCKETS.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    RATE_LIMIT_BUCKETS.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  RATE_LIMIT_BUCKETS.set(key, timestamps);
  if (RATE_LIMIT_BUCKETS.size > 2000) {
    for (const [k, list] of RATE_LIMIT_BUCKETS.entries()) {
      const fresh = list.filter((t) => now - t < windowMs);
      if (fresh.length === 0) RATE_LIMIT_BUCKETS.delete(k);
    }
  }
  return false;
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '16:9', '9:16', '4:3', '3:4']);
const ALLOWED_EGO_MODES = new Set(['child', 'adult', 'parent', 'balanced']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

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
      { loc: `${origin}/?tab=games`, lastmod: today, changefreq: 'weekly', priority: '0.85' },
      { loc: `${origin}/?tab=single_mother`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
      { loc: `${origin}/?tab=support`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
      { loc: `${origin}/?tab=about`, lastmod: today, changefreq: 'monthly', priority: '0.75' },
      { loc: `${origin}/privacy`, lastmod: today, changefreq: 'monthly', priority: '0.6' },
      { loc: `${origin}/delete-account`, lastmod: today, changefreq: 'monthly', priority: '0.5' },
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

  // Standalone Google Play compliance pages (Privacy Policy & Account/Data Deletion)
  const renderLegalPage = (params: {
    origin: string;
    title: string;
    heading: string;
    bodyHtml: string;
  }) => {
    const safeOrigin = escapeHtmlAttr(params.origin);
    const safeTitle = escapeHtmlAttr(params.title);
    const safeHeading = escapeHtmlAttr(params.heading);
    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <meta name="theme-color" content="#355C4A" />
  <link rel="icon" type="image/svg+xml" href="/icon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet" />
  <style>
    body { margin: 0; font-family: 'Tajawal', sans-serif; background: #F7F3EA; color: #26332D; line-height: 1.85; }
    main { max-width: 760px; margin: 40px auto; padding: 32px 24px; background: #FDFBF7; border: 1px solid #E8DDCC; border-radius: 24px; box-shadow: 0 2px 12px rgba(38,51,45,.04); }
    h1 { color: #355C4A; font-size: 26px; margin: 0 0 10px; }
    h2 { color: #26332D; font-size: 18px; margin: 26px 0 8px; }
    p, li { color: #4A5A52; font-size: 15px; }
    ul, ol { padding-right: 22px; }
    .badge { display: inline-block; background: #E9F0EC; color: #355C4A; font-weight: 700; font-size: 12px; padding: 4px 12px; border-radius: 999px; margin-bottom: 12px; }
    .note { background: #F7F3EA; border: 1px solid #E8DDCC; border-radius: 16px; padding: 14px 18px; margin: 18px 0; font-size: 14px; }
    .back { display: inline-block; margin-top: 24px; background: #355C4A; color: #fff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 10px 20px; border-radius: 12px; }
    .muted { font-size: 13px; color: #6E7E76; margin-top: 24px; border-top: 1px solid #E8DDCC; padding-top: 14px; }
    @media (max-width: 640px) { main { margin: 16px; padding: 24px 18px; } }
  </style>
</head>
<body>
  <main>
    <span class="badge">نسمة الحياة</span>
    <h1>${safeHeading}</h1>
    ${params.bodyHtml}
    <a class="back" href="${safeOrigin}/">العودة إلى التطبيق</a>
    <p class="muted">نسمة الحياة تطبيق للتوعية النفسية والاستكشاف الذاتي غير التشخيصي، وليس بديلاً عن الطبيب أو المعالج النفسي أو خدمات الطوارئ.</p>
  </main>
</body>
</html>`;
  };

  app.get('/privacy', (req, res) => {
    const origin = resolveOrigin(req);
    const contactEmail = escapeHtmlAttr(
      (process.env.DPO_CONTACT_EMAIL || 'privacy@nesmatalhayat.org').trim()
    );
    const bodyHtml = `
      <p>توضح هذه الصفحة كيف يتعامل تطبيق <strong>نسمة الحياة</strong> مع بياناتك وفق مبادئ الخصوصية وحماية البيانات الشخصية (بما فيها القانون المصري رقم 151 لسنة 2020).</p>
      <h2>1. البيانات التي يجمعها التطبيق</h2>
      <ul>
        <li>عند الاستخدام دون تسجيل دخول: تُحفظ تسجيلات المزاج والملاحظات والتفضيلات محلياً على جهازك فقط.</li>
        <li>عند اختيار تسجيل الدخول عبر Google: يُستخدم الاسم والبريد الإلكتروني ومُعرّف الحساب لربط بياناتك ومزامنتها عبر أجهزتك بأمان.</li>
        <li>طلبات الدعم التطوعي والمحادثات: تُحفظ لتتمكن أنت وفريق الدعم المصرح له من متابعتها فقط.</li>
        <li>بيانات الاستخدام المجمعة لتطوير المحتوى (دون نشر أي ملاحظات شخصية).</li>
      </ul>
      <h2>2. كيف نستخدم البيانات</h2>
      <p>تُستخدم بياناتك حصراً لتقديم ميزات التطبيق لك (متابعة المزاج، المفضلة، التقييم الذاتي غير التشخيصي، وطلبات الدعم). لا نبيع بياناتك ولا نشاركها مع أي جهة إعلانية.</p>
      <h2>3. التخزين والأمان</h2>
      <p>تُحفظ البيانات السحابية في قواعد بيانات مشفّرة ومحمية بقواعد وصول تضمن أن كل مستخدم يرى بياناته الخاصة فقط، مع نقل آمن عبر HTTPS.</p>
      <h2>4. حقوقك وحذف البيانات</h2>
      <p>يحق لك تصدير بياناتك بصيغة JSON أو مسح البيانات المحلية من داخل صفحة «حسابي»، أو طلب حذف حسابك وبياناتك السحابية بالكامل عبر <a href="${escapeHtmlAttr(origin)}/delete-account">صفحة حذف الحساب والبيانات</a>.</p>
      <h2>5. إخلاء مسؤولية طبي</h2>
      <p>التطبيق توعوي وداعم فقط، ولا يُقدّم تشخيصاً طبياً أو علاجاً نفسياً أو استجابة فورية لحالات الطوارئ.</p>
      <h2>6. التواصل للخصوصية</h2>
      <p>للاستفسارات أو طلبات البيانات: <strong>${contactEmail}</strong></p>
    `;
    res.status(200).type('text/html; charset=utf-8').send(
      renderLegalPage({
        origin,
        title: 'سياسة الخصوصية — نسمة الحياة',
        heading: 'سياسة الخصوصية وحماية البيانات',
        bodyHtml,
      })
    );
  });

  app.get('/delete-account', (req, res) => {
    const origin = resolveOrigin(req);
    const contactEmail = escapeHtmlAttr(
      (process.env.DPO_CONTACT_EMAIL || 'privacy@nesmatalhayat.org').trim()
    );
    const bodyHtml = `
      <p>يمكنك حذف بياناتك المحلية أو طلب حذف حسابك السحابي وجميع البيانات المرتبطة به في <strong>نسمة الحياة</strong> بسهولة.</p>
      <h2>أولاً: حذف البيانات المحلية فوراً</h2>
      <ol>
        <li>افتح تطبيق «نسمة الحياة» وانتقل إلى قسم <strong>حسابي</strong>.</li>
        <li>يمكنك أولاً تحميل نسخة احتياطية من بياناتك (JSON) إذا رغبت.</li>
        <li>اضغط على خيار <strong>استعادة الوضع الأصلي / مسح البيانات المحلية</strong> لمسح السجلات المخزنة على جهازك فوراً.</li>
      </ol>
      <h2>ثانياً: طلب حذف الحساب والبيانات السحابية بالكامل</h2>
      <div class="note">
        أرسل رسالة من نفس بريد Google المستخدم في التطبيق إلى: <strong>${contactEmail}</strong><br />
        بعنوان: <strong>طلب حذف حساب — نسمة الحياة</strong>.
      </div>
      <p>البيانات التي سيتم حذفها نهائياً بعد التحقق من ملكية الحساب:</p>
      <ul>
        <li>بيانات الحساب الأساسية (الاسم والبريد الإلكتروني والمُعرّف).</li>
        <li>تسجيلات المزاج اليومية والملاحظات والتقييمات الذاتية والمفضلة وخطط الأمان.</li>
        <li>طلبات الدعم والرسائل المرتبطة بالحساب (باستثناء أي سجل يتطلب القانون الاحتفاظ به مؤقتاً).</li>
      </ul>
      <p>يتم تنفيذ طلب الحذف خلال مدة أقصاها <strong>30 يوماً</strong> مع إرسال رسالة تأكيد بعد إتمام الحذف.</p>
    `;
    res.status(200).type('text/html; charset=utf-8').send(
      renderLegalPage({
        origin,
        title: 'حذف الحساب والبيانات — نسمة الحياة',
        heading: 'طلب حذف الحساب والبيانات',
        bodyHtml,
      })
    );
  });

  // API endpoint for natural calm image generation
  app.post('/api/gemini/generate-image', async (req, res) => {
    const clientIp = getClientIp(req);
    if (isRateLimited(`img:${clientIp}`, 6, 10 * 60 * 1000)) {
      return res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'تم تجاوز الحد المؤقت لتوليد الصور. يرجى الانتظار بضع دقائق والمحاولة مجدداً.',
      });
    }

    try {
      const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const rawAspect = typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio.trim() : '16:9';

      if (!rawPrompt || rawPrompt.length > 600) {
        return res.status(400).json({ error: 'يرجى إدخال وصف مختصر وصالح للصورة (حتى 600 حرف).' });
      }
      const safeAspect = ALLOWED_ASPECT_RATIOS.has(rawAspect) ? rawAspect : '16:9';

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: rawPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: safeAspect,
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
    } catch (err: unknown) {
      const errObj = err as { message?: string; status?: number | string } | undefined;
      const rawMsg = String(errObj?.message || '');
      const status =
        Number(errObj?.status) ||
        (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
          ? 429
          : rawMsg.includes('403') || rawMsg.includes('PERMISSION_DENIED')
            ? 403
            : 500);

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
    const clientIp = getClientIp(req);
    if (isRateLimited(`chat:${clientIp}`, 20, 10 * 60 * 1000)) {
      return res.status(429).json({
        code: 'RATE_LIMITED',
        error: 'أرسلت عدداً كبيراً من الرسائل في وقت قصير. خذ نفساً هادئاً وجرّب بعد دقائق قليلة.',
      });
    }

    try {
      const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const rawMode =
        typeof req.body?.egoStateMode === 'string' ? req.body.egoStateMode.trim() : 'balanced';
      const egoStateMode = ALLOWED_EGO_MODES.has(rawMode) ? rawMode : 'balanced';

      if (!rawMessage || rawMessage.length > 1500) {
        return res
          .status(400)
          .json({ error: 'يرجى كتابة رسالة صالحة (حتى 1500 حرف).' });
      }

      const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-20) : [];
      const safeHistory = rawHistory
        .filter(
          (entry: unknown): entry is { role: 'user' | 'model'; parts: { text: string }[] } => {
            if (!entry || typeof entry !== 'object') return false;
            const candidate = entry as { role?: unknown; parts?: unknown };
            return (
              (candidate.role === 'user' || candidate.role === 'model') &&
              Array.isArray(candidate.parts) &&
              candidate.parts.length > 0 &&
              typeof (candidate.parts[0] as { text?: unknown })?.text === 'string'
            );
          }
        )
        .map((entry: { role: 'user' | 'model'; parts: { text: string }[] }) => ({
          role: entry.role,
          parts: [{ text: entry.parts[0].text.slice(0, 1500) }],
        }));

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
        history: safeHistory,
      });

      const response = await chat.sendMessage({ message: rawMessage });
      res.json({ reply: response.text });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'خطأ داخلي في الخادم';
      console.error('Companion chat error:', msg);
      res.status(500).json({ error: 'تعذر التواصل مع الرفيق نسيم حالياً، يرجى المحاولة بعد قليل.' });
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
