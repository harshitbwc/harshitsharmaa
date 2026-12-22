import { next } from "@vercel/functions";

import { products } from "./src/constants/index.js";
import { buildProductSchema } from "./src/lib/structuredData.js";

// This whole file only exists for one problem: this is a client-rendered
// SPA with no server-side rendering, so a real visitor's browser runs JS
// and sees the right per-product title/OG tags (see useSEO.js) — but a
// link-preview bot (Twitter, Discord, Slack, iMessage) never executes
// that JS. Without this, sharing any /products/<slug> link always shows
// the generic homepage card, no matter which product it actually is.
//
// Routing Middleware runs before the SPA rewrite in vercel.json, so a
// matched bot request never reaches index.html at all — it gets a tiny,
// static HTML document with the right tags instead. Everything else
// (every real visitor, every other path) hits `next()` immediately and
// is completely unaffected.
//
// Link-preview bots only. Search and SEO crawlers (Googlebot, bingbot,
// Applebot, SemrushBot, AhrefsBot, ...) are deliberately NOT listed: they
// must get the real SPA so they index the full product page, not this
// stripped-down stand-in.
const BOT_UA_RE =
  /facebookexternalhit|Facebot|Twitterbot|Slackbot|Discordbot|LinkedInBot|WhatsApp|TelegramBot|redditbot|Pinterest|vkShare|SkypeUriPreview|iframely|Embedly/i;

const SITE_URL = "https://harshitsharmaa.com";
const DEFAULT_DESCRIPTION = "Web3 for six years. AI lately. Still not in a lane.";

const escapeHtml = (str) =>
  String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const renderBotHtml = ({ title, description, url, image, schema }) => {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${safeTitle}</title>
<meta name="description" content="${safeDesc}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="website" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${safeTitle}" />
<meta property="og:description" content="${safeDesc}" />
<meta property="og:image" content="${image}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${safeTitle}" />
<meta name="twitter:description" content="${safeDesc}" />
<meta name="twitter:image" content="${image}" />
<script type="application/ld+json">${JSON.stringify(schema)}</script>
</head>
<body>
<h1>${safeTitle}</h1>
<p>${safeDesc}</p>
<a href="${url}">${url}</a>
</body>
</html>`;
};

export default function middleware(request) {
  const userAgent = request.headers.get("user-agent") || "";
  if (!BOT_UA_RE.test(userAgent)) return next();

  const url = new URL(request.url);
  const match = url.pathname.match(/^\/products\/([^/]+)\/?$/);
  if (!match) return next();

  const slug = match[1];
  // A hidden or unknown slug gets no special treatment — same "don't leak
  // it, don't dead-end it" rule ProductDetail applies for real visitors.
  // `next()` lets it fall through to the SPA, whose own redirect handles it.
  const product = products.find((p) => p.slug === slug && !p.hidden);
  if (!product) return next();

  const pageUrl = `${SITE_URL}/products/${slug}`;
  const image = product.image
    ? product.image.startsWith("http")
      ? product.image
      : `${SITE_URL}${product.image}`
    : `${SITE_URL}/og-image.png`;

  const html = renderBotHtml({
    title: `${product.name} — Harshit Sharmaa`,
    description: product.tagline || DEFAULT_DESCRIPTION,
    url: pageUrl,
    image,
    schema: buildProductSchema(product, pageUrl),
  });

  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
}

export const config = {
  matcher: ["/products/:slug"],
};
