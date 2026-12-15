// PLACEHOLDER(domain): production domain pending owner confirmation. Set NEXT_PUBLIC_APP_URL when ready.

const DEFAULT_PRODUCTION_URL = "https://www.cgv.ng";

function normalizeUrl(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export const SITE_NAME = "K&P";
export const SITE_LEGAL_NAME = "Current Grace Ventures";
export const SITE_TAGLINE = "Homemade meals & pantry goods in Lagos";
export const SITE_DESCRIPTION =
  "K&P by Current Grace Ventures is a Lagos household food service. Order homemade cooked bowls from the Kitchen and curated pantry goods, delivered on scheduled delivery days.";
export const SITE_LOCALE = "en_NG";
export const SITE_COUNTRY = "NG";
export const SITE_CITY = "Lagos";

export const PRODUCTION_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_APP_URL || DEFAULT_PRODUCTION_URL,
);

export const SITE_URL = new URL(PRODUCTION_URL);

export const SITE_KEYWORDS = [
  "K&P",
  "K&P Lagos",
  "Kitchen and Pantry",
  "Current Grace Ventures",
  "food delivery Lagos",
  "homemade meals Lagos",
  "cooked food Lagos",
  "pantry goods Lagos",
  "household pantry Nigeria",
  "Nigerian meals delivery",
  "dry pantry goods Lagos",
];

export const SITE_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "K&P - Homemade meals and pantry goods for Lagos households",
} as const;

export const SITE_DISALLOW_PATHS = [
  "/account/",
  "/addresses/",
  "/admin/",
  "/admin-login/",
  "/dashboard/",
  "/kitchen/",
  "/onboarding/",
  "/orders/",
  "/pantry/",
  "/verify-phone/",
  "/api/",
] as const;

export const MARKETING_NAV_ITEMS = [
  { label: "About", href: "#about" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Delivery", href: "#delivery" },
  { label: "FAQ", href: "#faq" },
] as const;

export const MARKETING_CTA = {
  primary: { label: "Create account", href: "/sign-up" },
  secondary: { label: "Sign in", href: "/sign-in" },
} as const;
