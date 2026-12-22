// Pure data/string helpers, no React/JSX — this file is imported from two
// very different runtimes: the client bundle (via useSEO, for real
// visitors) and the root `middleware.js` (plain Node ESM on Vercel, for
// link-preview bots). Keep it that way, and keep imports elsewhere in this
// file explicit ("../constants/index.js", not "../constants") for the same
// reason api/chat.js needed that fix — Node's ESM resolver doesn't do
// directory imports.

const SITE_URL = "https://harshitsharmaa.com";

const PERSON_ID = `${SITE_URL}/#person`;

// schema.org SoftwareApplication for one product page. Deliberately only
// uses fields the product data actually has — no invented ratings,
// pricing, or version numbers for the entries that don't carry them.
export const buildProductSchema = (product, pageUrl) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.name,
    url: pageUrl,
    description: product.tagline || undefined,
    image: product.image
      ? product.image.startsWith("http")
        ? product.image
        : `${SITE_URL}${product.image}`
      : undefined,
    author: { "@id": PERSON_ID },
    applicationCategory: "DeveloperApplication",
  };

  if (product.techStack?.length) {
    schema.softwareRequirements = product.techStack.join(", ");
  }

  const websiteOrRepo = product.links?.website || product.links?.github;
  if (websiteOrRepo) schema.sameAs = websiteOrRepo;

  const downloadUrl = product.links?.download || product.downloads?.[0]?.url;
  if (downloadUrl) schema.downloadUrl = downloadUrl;

  // Free unless proven otherwise — every product on this site is free to
  // use, and nothing in the data models a paid tier yet.
  schema.offers = { "@type": "Offer", price: "0", priceCurrency: "USD" };

  // JSON.stringify drops `undefined` values on its own, so this stays
  // clean without a manual filter pass.
  return schema;
};
