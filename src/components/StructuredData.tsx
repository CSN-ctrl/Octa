/**
 * Structured Data Component
 * Adds JSON-LD structured data for SEO
 */
import { useEffect, useMemo } from "react";
import { getAppOrigin } from "@/lib/app-origin";
import { OFFICIAL_COMPANY_NAME } from "@/lib/company-branding";
import { PUBLIC_FAQ_ITEMS } from "@/lib/faq-content";
import { ORGANIZATION_SAME_AS } from "@/lib/organization-same-as";
import { useLocation } from "react-router-dom";

interface StructuredDataProps {
  type?: "Organization" | "WebSite" | "WebPage" | "Product" | "BreadcrumbList" | "FAQPage" | "Article";
  data: Record<string, unknown>;
  id?: string;
}

export function StructuredData({ type = "WebSite", data, id }: StructuredDataProps) {
  useEffect(() => {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = id ?? `structured-data-${type.toLowerCase()}`;

    const structuredData = {
      "@context": "https://schema.org",
      "@type": type,
      ...data,
    };

    script.text = JSON.stringify(structuredData);
    document.head.appendChild(script);

    return () => {
      const existing = document.getElementById(script.id);
      if (existing) {
        existing.remove();
      }
    };
  }, [type, data, id]);

  return null;
}

/**
 * Default structured data for the site
 */
export function DefaultStructuredData() {
  const origin = getAppOrigin();

  return (
    <>
      <StructuredData
        type="Organization"
        id="structured-data-organization"
        data={{
          name: "Chaos Star Universe",
          alternateName: "Sarakt",
          url: origin,
          logo: `${origin}/chaos-star-logo.png`,
          description: `${OFFICIAL_COMPANY_NAME} operates Chaos Star Universe. Sarakt is its Genesis world with Wave 1 digital collectibles on Base and holder benefits to activate matching in-world plots, permits, and builds.`,
          sameAs: [...ORGANIZATION_SAME_AS],
        }}
      />
      <StructuredData
        type="WebSite"
        id="structured-data-website"
        data={{
          name: "Chaos Star Universe",
          url: origin,
          description:
            "Enter Sarakt, the Genesis world of Chaos Star Universe, and participate in a persistent World-as-a-Service platform.",
        }}
      />
    </>
  );
}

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
    description: "Enter Sarakt, the Genesis world of Chaos Star Universe. Wave 1 Plot, Permit and Building collectibles on Base.",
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
  { path: "/how-it-works", name: "How It Works", description: "How Wave 1 collectibles on Base activate in Sarakt.", indexable: true },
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

function getRouteSchemaConfig(pathname: string): RouteSchemaConfig {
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

export function RouteStructuredData() {
  const location = useLocation();
  const origin = getAppOrigin();

  const routeConfig = useMemo(() => getRouteSchemaConfig(location.pathname), [location.pathname]);
  const pageUrl = `${origin}${location.pathname === "/" ? "" : location.pathname}`;

  if (!routeConfig.indexable) {
    return <DefaultStructuredData />;
  }

  const pageType = routeConfig.schemaType ?? "WebPage";
  const breadcrumbName = routeConfig.name.trim() || "Page";
  const breadcrumbItems = [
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
  ];

  const faqMainEntity = PUBLIC_FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  }));

  return (
    <>
      <DefaultStructuredData />
      <StructuredData
        type={pageType}
        id="structured-data-route-page"
        data={{
          name: routeConfig.name,
          description: routeConfig.description,
          url: pageUrl,
          isPartOf: {
            "@type": "WebSite",
            name: "Chaos Star Universe",
            url: origin,
          },
          inLanguage: "en",
        }}
      />
      <StructuredData
        type="BreadcrumbList"
        id="structured-data-route-breadcrumb"
        data={{
          itemListElement: breadcrumbItems,
        }}
      />
      {routeConfig.includeFaqEntity ? (
        <StructuredData
          type="FAQPage"
          id="structured-data-route-faq"
          data={{
            mainEntity: faqMainEntity,
          }}
        />
      ) : null}
    </>
  );
}