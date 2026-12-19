import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { RouteStructuredData } from "./StructuredData";
import { countJsonLdByType, removeManagedSeoJsonLd } from "@/lib/seo-jsonld";

vi.mock("@/lib/app-origin", () => ({
  getAppOrigin: () => "https://www.sarakt.com",
}));

afterEach(() => {
  cleanup();
  removeManagedSeoJsonLd();
});

describe("RouteStructuredData", () => {
  it("renders exactly one JSON-LD set for / after hydration simulation", () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={["/"]}>
        <RouteStructuredData />
      </MemoryRouter>,
    );
    rerender(
      <MemoryRouter initialEntries={["/"]}>
        <RouteStructuredData />
      </MemoryRouter>,
    );

    expect(document.querySelectorAll("script[type='application/ld+json']")).toHaveLength(4);
  });

  it("does not duplicate FAQPage on /faq after rerender", () => {
    const { rerender } = render(
      <MemoryRouter initialEntries={["/faq"]}>
        <RouteStructuredData />
      </MemoryRouter>,
    );
    rerender(
      <MemoryRouter initialEntries={["/faq"]}>
        <RouteStructuredData />
      </MemoryRouter>,
    );

    expect(countJsonLdByType(document, "FAQPage")).toBe(1);
    expect(document.querySelectorAll("script[type='application/ld+json']")).toHaveLength(5);
  });
});