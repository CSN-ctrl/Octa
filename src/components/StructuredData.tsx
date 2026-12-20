/**
 * Structured Data Component
 * Adds JSON-LD structured data for SEO
 */
import { useEffect } from "react";
import { getAppOrigin } from "@/lib/app-origin";
import { syncSeoJsonLdForRoute } from "@/lib/seo-jsonld";
import { useLocation } from "react-router-dom";

/** Route-aware JSON-LD with deduplication for prerender shells and client hydration. */
export function RouteStructuredData() {
  const location = useLocation();
  const origin = getAppOrigin();

  useEffect(() => {
    syncSeoJsonLdForRoute(location.pathname, origin);
  }, [location.pathname, origin]);

  return null;
}