import { HOMEPAGE_SEO } from "@/lib/genesis-product-copy";
import { NODE_APPROVE_COPY } from "@/lib/node-approve-copy";

export type RouteSeoConfig = {
  title: string;
  description: string;
  canonicalPath: string;
  indexable: boolean;
};

export const DEFAULT_SEO_CONFIG: RouteSeoConfig = {
  title: HOMEPAGE_SEO.title,
  description: HOMEPAGE_SEO.description,
  canonicalPath: "/",
  indexable: true,
};

/** Canonical Open Graph / Twitter card image for public marketing routes. */
export const PUBLIC_OG_IMAGE_URL = "https://www.sarakt.com/og-sarakt-1200x630.png";
export const PUBLIC_OG_IMAGE_WIDTH = "1200";
export const PUBLIC_OG_IMAGE_HEIGHT = "630";
export const PUBLIC_OG_IMAGE_ALT = "Sarakt — Chaos Star Universe Genesis World";
export const PUBLIC_TWITTER_CARD = "summary_large_image";

const PRIVATE_OR_DEV_PREFIXES = [
  "/admin",
  "/dashboard",
  "/deposit",
  "/affiliate",
  "/account-security",
  "/oauth-test-client",
  "/oauth",
  "/auth",
];

export const ROUTE_SEO_CONFIG: Record<string, RouteSeoConfig> = {
  "/": DEFAULT_SEO_CONFIG,
  "/universe": {
    title: "Universe Map | Sarakt & Chaos Star Universe",
    description:
      "Browse the Chaos Star Universe map: Sarakt Prime, Zythera, and linked systems in the Genesis sandbox operated by Octa Investment Group.",
    canonicalPath: "/universe",
    indexable: true,
  },
  "/world": {
    title: "Sarakt Prime 3D Preview | Chaos Star Universe",
    description:
      "Grey-box browser preview of Sarakt Prime: displaced globe, sample plot pins, and Wave 1 structure placement in local preview mode.",
    canonicalPath: "/world",
    indexable: true,
  },
  "/business": {
    title: "Chaos Star Business | Economy, Governance, and Strategy",
    description:
      "Explore Chaos Star business systems, governance mechanics, and strategic opportunities across the Sarakt Genesis economy.",
    canonicalPath: "/business",
    indexable: true,
  },
  "/ilo": {
    title: "Sarakt Genesis Wave 1 | Chaos Star Universe",
    description:
      "Join Sarakt Genesis Wave 1 in Chaos Star Universe: digital collectibles on Base (USDC) with holder benefits to activate your plot, permit, or build in-game.",
    canonicalPath: "/ilo",
    indexable: true,
  },
  "/invest": {
    title: "Chaos Star Universe | Account Programs",
    description: "Learn about phased participation programs inside Chaos Star Universe and Sarakt Genesis.",
    canonicalPath: "/invest",
    indexable: false,
  },
  "/apply-expert": {
    title: "Apply as Expert | Chaos Star Universe",
    description: "Apply to become a verified expert contributor and help shape systems inside Chaos Star Universe.",
    canonicalPath: "/apply-expert",
    indexable: false,
  },
  "/nanofiber-research": {
    title: "Nanofiber Research | Chaos Star Universe",
    description:
      "Review nanofiber research pathways, strategic utility, and ecosystem implications in Chaos Star Universe.",
    canonicalPath: "/nanofiber-research",
    indexable: true,
  },
  "/how-it-works": {
    title: "How Sarakt Works | Genesis World Overview",
    description:
      "Learn how Sarakt, the Genesis world of Chaos Star Universe, connects digital collectibles, governance, and progression.",
    canonicalPath: "/docs",
    indexable: false,
  },
  "/docs": {
    title: "Documentation | Chaos Star Universe & Sarakt Genesis",
    description:
      "Official docs for Chaos Star Universe and Sarakt Genesis: onboarding, sovereignty, structures, economy, and paths.",
    canonicalPath: "/docs",
    indexable: true,
  },
  "/lore": {
    title: "Lore | Sarakt & Chaos Star Universe",
    description:
      "Read the narrative foundations behind Sarakt and Chaos Star Universe — worldbuilding, factions, and Genesis-era story.",
    canonicalPath: "/lore",
    indexable: true,
  },
  "/support": {
    title: "Support Center | Chaos Star Universe",
    description:
      "Get help with Chaos Star Universe accounts, access, deposits, and operational questions for Sarakt Genesis.",
    canonicalPath: "/support",
    indexable: true,
  },
  "/faq": {
    title: "FAQ | Chaos Star Universe & Sarakt Genesis",
    description:
      "Answers about Early Access reservations, route protection, deposits, and legal policies for Chaos Star Universe.",
    canonicalPath: "/faq",
    indexable: true,
  },
  "/terms": {
    title: "Terms of Service | Chaos Star Universe",
    description: "Review the terms that govern access and use of Chaos Star Universe services.",
    canonicalPath: "/terms",
    indexable: true,
  },
  "/privacy": {
    title: "Privacy Policy | Chaos Star Universe",
    description: "Learn how Chaos Star handles data privacy, account information, and transaction metadata.",
    canonicalPath: "/privacy",
    indexable: true,
  },
  "/cookies": {
    title: "Cookie Policy | Chaos Star Universe",
    description: "Understand how cookies and local storage are used for sessions, security, and product continuity.",
    canonicalPath: "/cookies",
    indexable: true,
  },
  "/compliance": {
    title: "Compliance | Chaos Star Universe",
    description: "Review operational controls, auditability safeguards, and compliance commitments for Chaos Star.",
    canonicalPath: "/compliance",
    indexable: true,
  },
  "/run-a-node/approve": {
    title: NODE_APPROVE_COPY.seoTitle,
    description: NODE_APPROVE_COPY.seoDescription,
    canonicalPath: "/run-a-node/approve",
    indexable: false,
  },
  "/login": {
    title: "Login | Chaos Star Universe",
    description: "Sign in to access your Chaos Star Universe account.",
    canonicalPath: "/login",
    indexable: false,
  },
  "/signup": {
    title: "Sign Up | Chaos Star Universe",
    description: "Create your Chaos Star Universe account.",
    canonicalPath: "/signup",
    indexable: false,
  },
  "/register": {
    title: "Sign Up | Chaos Star Universe",
    description: "Create your Chaos Star Universe account.",
    canonicalPath: "/signup",
    indexable: false,
  },
  "/reset-password": {
    title: "Reset Password | Chaos Star Universe",
    description: "Reset your Chaos Star account password.",
    canonicalPath: "/reset-password",
    indexable: false,
  },
  "/email-verified": {
    title: "Email Verified | Chaos Star Universe",
    description: "Your email has been verified for Chaos Star Universe.",
    canonicalPath: "/email-verified",
    indexable: false,
  },
  "/financial-hub": {
    title: "Financial Hub | Chaos Star Universe",
    description: "Manage balances, assets, and transactions in your Chaos Star account.",
    canonicalPath: "/financial-hub",
    indexable: false,
  },
  "/digital-id": {
    title: "Digital ID | Chaos Star Universe",
    description: "Manage your digital identity and account profile.",
    canonicalPath: "/digital-id",
    indexable: false,
  },
  "/quick-actions": {
    title: "Quick Actions | Chaos Star Universe",
    description: "Perform fast account actions across Chaos Star workflows.",
    canonicalPath: "/quick-actions",
    indexable: false,
  },
  "/purchase-confirmation": {
    title: "Purchase Confirmation | Chaos Star Universe",
    description: "Review your latest purchase confirmation in Chaos Star Universe.",
    canonicalPath: "/purchase-confirmation",
    indexable: false,
  },
  "/land-title": {
    title: "Certificate View | Chaos Star Universe",
    description: "View and verify your Chaos Star certificate records.",
    canonicalPath: "/land-title",
    indexable: false,
  },
};

const DOCS_ROUTE_SEO: Record<string, RouteSeoConfig> = {
  "/docs/getting-started": {
    title: "Getting Started | Sarakt Genesis Docs | Chaos Star Universe",
    description:
      "Step-by-step onboarding for Sarakt Genesis: wallets, USDC on Base, eligibility tasks, and activating your in-world plot or build.",
    canonicalPath: "/docs/getting-started",
    indexable: true,
  },
  "/docs/features": {
    title: "Platform Features | Sarakt Genesis Docs",
    description: "Core Chaos Star Universe and Sarakt Genesis features: worlds, governance tools, and sandbox systems.",
    canonicalPath: "/docs/features",
    indexable: true,
  },
  "/docs/phases": {
    title: "Release Phases | Sarakt Genesis Docs",
    description: "Phased rollout for Sarakt Genesis and Chaos Star Universe, including Wave 1 collectibles on Base.",
    canonicalPath: "/docs/phases",
    indexable: true,
  },
  "/docs/economy": {
    title: "Economy Overview | Sarakt Genesis Docs",
    description: "Token flows, sinks, and interdependent economy systems across Sarakt Genesis.",
    canonicalPath: "/docs/economy",
    indexable: true,
  },
  "/docs/paths": {
    title: "Participation Paths | Sarakt Genesis Docs",
    description: "Compare participation paths in Sarakt Genesis and Chaos Star Universe.",
    canonicalPath: "/docs/paths",
    indexable: true,
  },
  "/docs/paths/landowner": {
    title: "Plot Holder Path | Sarakt Genesis Docs",
    description: "Documentation for the plot-holder participation path in Sarakt Genesis.",
    canonicalPath: "/docs/paths/landowner",
    indexable: true,
  },
  "/docs/paths/worker": {
    title: "Worker Path | Sarakt Genesis Docs",
    description: "Documentation for the worker participation path in Sarakt Genesis.",
    canonicalPath: "/docs/paths/worker",
    indexable: true,
  },
  "/docs/structures": {
    title: "Structures | Sarakt Genesis Docs",
    description: "Structures, permits, and build rules for Sarakt Genesis.",
    canonicalPath: "/docs/structures",
    indexable: true,
  },
  "/docs/jobs": {
    title: "Jobs & Roles | Sarakt Genesis Docs",
    description: "Jobs, roles, and work loops inside Sarakt Genesis.",
    canonicalPath: "/docs/jobs",
    indexable: true,
  },
  "/docs/sovereignty": {
    title: "Sovereignty Overview | Sarakt Genesis Docs",
    description: "Sovereignty layers across city, planet, and star-system scale in Chaos Star Universe.",
    canonicalPath: "/docs/sovereignty",
    indexable: true,
  },
  "/docs/sovereignty/city": {
    title: "City Sovereignty | Sarakt Genesis Docs",
    description: "City-level sovereignty mechanics in Sarakt Genesis.",
    canonicalPath: "/docs/sovereignty/city",
    indexable: true,
  },
  "/docs/sovereignty/planet": {
    title: "Planet Sovereignty | Sarakt Genesis Docs",
    description: "Planet-scale sovereignty in Chaos Star Universe.",
    canonicalPath: "/docs/sovereignty/planet",
    indexable: true,
  },
  "/docs/sovereignty/star-system": {
    title: "Star System Sovereignty | Sarakt Genesis Docs",
    description: "Star-system sovereignty and governance in Chaos Star Universe.",
    canonicalPath: "/docs/sovereignty/star-system",
    indexable: true,
  },
};

export function resolveSeoConfig(pathname: string): RouteSeoConfig {
  if (DOCS_ROUTE_SEO[pathname]) {
    return DOCS_ROUTE_SEO[pathname];
  }

  if (pathname.startsWith("/docs/")) {
    return {
      title: "Documentation | Chaos Star Universe & Sarakt Genesis",
      description:
        "Official documentation for Chaos Star Universe and Sarakt Genesis: paths, sovereignty, structures, economy, and onboarding.",
      canonicalPath: pathname,
      indexable: true,
    };
  }

  if (PRIVATE_OR_DEV_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return {
      title: "Chaos Star Universe",
      description: DEFAULT_SEO_CONFIG.description,
      canonicalPath: pathname,
      indexable: false,
    };
  }

  return ROUTE_SEO_CONFIG[pathname] ?? {
    title: "Chaos Star Universe",
    description: DEFAULT_SEO_CONFIG.description,
    canonicalPath: pathname,
    indexable: false,
  };
}

export function canonicalUrlForPath(origin: string, canonicalPath: string): string {
  if (canonicalPath === "/") {
    return `${origin}/`;
  }
  return `${origin}${canonicalPath}`;
}