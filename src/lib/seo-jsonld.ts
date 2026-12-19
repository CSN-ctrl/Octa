import { OFFICIAL_COMPANY_NAME } from "@/lib/company-branding";
import { PUBLIC_FAQ_ITEMS } from "@/lib/faq-content";
import { ORGANIZATION_SAME_AS } from "@/lib/organization-same-as";

/** Attribute marking SEO-managed JSON-LD scripts (prerender + client). */
export const SEO_JSONLD_ATTR = "data-seo-jsonld";

const LEGACY_JSONLD_ID_PREFIX = "structured-data-";

export type SeoJsonLdBlock = {
  key: string;
  payload: Record<string, unknown>;
};

type RouteSchemaConfig = {
  path: string;
  name: string;
  description: string;
  indexable: boolean;
  schemaType?: "WebPage" | "Article";
  includeFaqEntity?: boolean;
};

const ROUTE_SCHEMA_CONFIG: RouteSchemaConfig[] = [
  {
    path: "/",
    name: "Sarakt",
    description:
      "Enter Sarakt, the Genesis world of Chaos Star Universe. Wave 1 Plot, Permit and Building collectibles on Base.",
    indexable: true,
  },
  {
    path: "/universe",
    name: "Unified Universe",
    description: "Navigate planets, cities, and systems in the interactive Chaos Star universe map.",
    indexable: true,
  },
  {
    path: "/business",
    name: "Business",
    description: "Review business opportunities and governance mechanics in the Chaos Star universe.",
    indexable: true,
  },
  { path: "/ilo", name: "Sarakt Genesis Wave 1", description: "Sarakt Genesis Wave 1 participation on Base.", indexable: true },
  { path: "/nanofiber-research", name: "Nanofiber Research", description: "Nanofiber research pathways in Chaos Star Universe.", indexable: true },
  { path: "/docs", name: "Documentation", description: "Chaos Star Universe and Sarakt Genesis guides.", indexable: true, schemaType: "Article" },
  {
    path: "/docs/getting-started",
    name: "Getting Started",
    description: "Start in Sarakt with step-by-step onboarding.",
    indexable: true,
    schemaType: "Article",
  },
  {
    path: "/docs/features",
    name: "Features",
    description: "Explore core platform features across Chaos Star Universe and Sarakt Genesis systems.",
    indexable: true,
    schemaType: "Article",
  },
  {
    path: "/docs/economy",
    name: "Economy",
    description: "Understand token flows, sinks, and interdependent economy systems in Sarakt Genesis.",
    indexable: true,
    schemaType: "Article",
  },
  { path: "/lore", name: "Lore", description: "Worldbuilding and narrative foundations of Chaos Star Universe.", indexable: true },
  { path: "/support", name: "Support Center", description: "Support for account and platform usage questions.", indexable: true, schemaType: "WebPage" },
  {
    path: "/faq",
    name: "FAQ",
    description: "Quick answers about platform access, deposits, and legal navigation.",
    indexable: true,
    schemaType: "WebPage",
    includeFaqEntity: true,
  },
  { path: "/terms", name: "Terms of Service", description: `Terms for Chaos Star Universe, operated by ${OFFICIAL_COMPANY_NAME}.`, indexable: true, schemaType: "WebPage" },
  { path: "/privacy", name: "Privacy Policy", description: `Privacy controls for ${OFFICIAL_COMPANY_NAME}.`, indexable: true, schemaType: "WebPage" },
  { path: "/cookies", name: "Cookie Policy", description: "Cookies and local storage for service operations.", indexable: true, schemaType: "WebPage" },
  { path: "/compliance", name: "Compliance", description: "Operational safeguards and compliance commitments.", indexable: true, schemaType: "WebPage" },
  { path: "/financial-hub", name: "Financial Hub", description: "Manage assets, portfolio tools, and transactions from the Chaos Star hub.", indexable: false },
  { path: "/digital-id", name: "Digital ID", description: "Manage your account identity and verification controls.", indexable: false },
  { path: "/quick-actions", name: "Quick Actions", description: "Use shortcut operations for frequent account actions.", indexable: false },
];

export function getRouteSchemaConfig(pathname: string): RouteSchemaConfig {
  const exactMatch = ROUTE_SCHEMA_CONFIG.find((route) => route.path === pathname);
  if (exactMatch) {
    return exactMatch;
  }

  if (pathname.startsWith("/docs/")) {
    const segment = pathname.split("/").pop() ?? "Documentation";
    const label = segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      path: pathname,
      name: label || "Documentation",
      description: "Chaos Star Universe and Sarakt Genesis documentation.",
      indexable: true,
      schemaType: "Article",
    };
  }

  return {
    path: pathname,
    name: "Chaos Star Universe",
    description: "Explore Chaos Star Universe features and Sarakt Genesis world tools.",
    indexable: false,
  };
}

function organizationBlock(origin: string): SeoJsonLdBlock {
  return {
    key: "organization",
    payload: {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Chaos Star Universe",
      alternateName: "Sarakt",
      url: origin,
      logo: `${origin}/chaos-star-logo.png`,
      description: `${OFFICIAL_COMPANY_NAME} operates Chaos Star Universe. Sarakt is its Genesis world with Wave 1 digital collectibles on Base and holder benefits to activate matching in-world plots, permits, and builds.`,
      sameAs: [...ORGANIZATION_SAME_AS],
    },
  };
}

function websiteBlock(origin: string): SeoJsonLdBlock {
  return {
    key: "website",
    payload: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Chaos Star Universe",
      url: origin,
      description:
        "Enter Sarakt, the Genesis world of Chaos Star Universe, and participate in a persistent World-as-a-Service platform.",
    },
  };
}

/** Builds the canonical JSON-LD set for a route (no duplicates). */
export function buildSeoJsonLdBlocks(pathname: string, origin: string): SeoJsonLdBlock[] {
  const routeConfig = getRouteSchemaConfig(pathname);
  const blocks: SeoJsonLdBlock[] = [organizationBlock(origin), websiteBlock(origin)];

  if (!routeConfig.indexable) {
    return blocks;
  }

  const pageUrl = `${origin}${pathname === "/" ? "" : pathname}`;
  const pageType = routeConfig.schemaType ?? "WebPage";
  const breadcrumbName = routeConfig.name.trim() || "Page";

  blocks.push({
    key: "webpage",
    payload: {
      "@context": "https://schema.org",
      "@type": pageType,
      name: routeConfig.name,
      description: routeConfig.description,
      url: pageUrl,
      isPartOf: {
        "@type": "WebSite",
        name: "Chaos Star Universe",
        url: origin,
      },
      inLanguage: "en",
    },
  });

  blocks.push({
    key: "breadcrumb",
    payload: {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: `${origin}/`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: breadcrumbName,
          item: pageUrl,
        },
      ],
    },
  });

  if (routeConfig.includeFaqEntity) {
    blocks.push({
      key: "faq",
      payload: {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: PUBLIC_FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    });
  }

  return blocks;
}

/** Removes prerendered or previously injected SEO JSON-LD (managed keys + legacy ids). */
export function removeManagedSeoJsonLd(root: ParentNode = document): void {
  if (typeof root.querySelectorAll !== "function") return;

  root.querySelectorAll(`script[${SEO_JSONLD_ATTR}]`).forEach((node) => node.remove());
  root.querySelectorAll("script[type='application/ld+json']").forEach((node) => {
    const el = node as HTMLScriptElement;
    if (el.id?.startsWith(LEGACY_JSONLD_ID_PREFIX)) {
      el.remove();
    }
  });
}

export function injectSeoJsonLdBlocks(blocks: SeoJsonLdBlock[], root: ParentNode & { appendChild?: (node: Node) => Node } = document.head): void {
  removeManagedSeoJsonLd(root);
  const mount = root instanceof Document ? root.head : root;
  if (!mount?.appendChild) return;

  for (const block of blocks) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute(SEO_JSONLD_ATTR, block.key);
    script.id = `${LEGACY_JSONLD_ID_PREFIX}${block.key}`;
    script.text = JSON.stringify(block.payload);
    mount.appendChild(script);
  }
}

export function syncSeoJsonLdForRoute(pathname: string, origin: string): void {
  injectSeoJsonLdBlocks(buildSeoJsonLdBlocks(pathname, origin));
}

export function countJsonLdScripts(root: ParentNode = document): number {
  return root.querySelectorAll("script[type='application/ld+json']").length;
}

export function countJsonLdByType(root: ParentNode, type: string): number {
  let count = 0;
  root.querySelectorAll("script[type='application/ld+json']").forEach((node) => {
    try {
      const parsed = JSON.parse((node as HTMLScriptElement).textContent ?? "") as { "@type"?: string };
      if (parsed["@type"] === type) count += 1;
    } catch {
      // ignore malformed blocks in tests
    }
  });
  return count;
}

/** Test helper: parse static HTML and count JSON-LD blocks / FAQPage entries. */
export function analyzeJsonLdInHtml(html: string): { total: number; faqPage: number; homeWebPageDuplicates: number } {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const scripts = [...doc.querySelectorAll("script[type='application/ld+json']")];
  let faqPage = 0;
  let homeWebPageDuplicates = 0;

  for (const node of scripts) {
    try {
      const parsed = JSON.parse(node.textContent ?? "") as { "@type"?: string; url?: string; name?: string };
      if (parsed["@type"] === "FAQPage") faqPage += 1;
      if (parsed["@type"] === "WebPage" && parsed.url === "https://www.sarakt.com" && parsed.name === "Sarakt") {
        homeWebPageDuplicates += 1;
      }
    } catch {
      // skip
    }
  }

  return { total: scripts.length, faqPage, homeWebPageDuplicates };
}