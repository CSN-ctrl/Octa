import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AttachLandPlotSelect } from "@/components/plot-activation/AttachLandPlotSelect";
import { ATTACH_PLOT_NOT_HELD_NOTE } from "@/lib/plot-activation-attach";

vi.mock("@/components/ui/select", () => ({
  Select: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children: ReactNode }) => (
    <button type="button">{children}</button>
  ),
  SelectContent: ({ children }: { children: ReactNode }) => (
    <div role="listbox">{children}</div>
  ),
  SelectItem: ({
    children,
    disabled,
    value,
  }: {
    children: ReactNode;
    disabled?: boolean;
    value: string;
  }) => (
    <div role="option" data-disabled={disabled ? "" : undefined} data-value={value}>
      {children}
    </div>
  ),
  SelectValue: ({ placeholder }: { placeholder?: string }) => <span>{placeholder}</span>,
}));

describe("AttachLandPlotSelect", () => {
  const plots = [
    {
      plotId: 10,
      tokenId: 10,
      wallet: "0xabc",
      activatedAt: "2026-01-01T00:00:00.000Z",
      ownershipVerified: true,
    },
    {
      plotId: 11,
      tokenId: 11,
      wallet: "0xabc",
      activatedAt: "2026-01-01T00:00:00.000Z",
      ownershipVerified: false,
    },
    {
      plotId: 12,
      tokenId: 12,
      wallet: "0xabc",
      activatedAt: "2026-01-01T00:00:00.000Z",
    },
  ];

  it("greys out plots not held by the wallet and cannot select them", () => {
    const onChange = vi.fn();
    render(
      <AttachLandPlotSelect label="Attach to plot" plots={plots} value={null} onValueChange={onChange} />,
    );
    const disabled = screen.getByRole("option", {
      name: new RegExp(`Land plot #11.*${ATTACH_PLOT_NOT_HELD_NOTE}`, "i"),
    });
    expect(disabled).toHaveAttribute("data-disabled");
  });

  it("disables plots when ownershipVerified is omitted", () => {
    const onChange = vi.fn();
    render(
      <AttachLandPlotSelect label="Attach to plot" plots={plots} value={null} onValueChange={onChange} />,
    );
    const unverified = screen.getByRole("option", {
      name: new RegExp(`Land plot #12.*${ATTACH_PLOT_NOT_HELD_NOTE}`, "i"),
    });
    expect(unverified).toHaveAttribute("data-disabled");
  });

  it("enables only explicitly verified plots", () => {
    const onChange = vi.fn();
    render(
      <AttachLandPlotSelect label="Attach to plot" plots={plots} value={null} onValueChange={onChange} />,
    );
    expect(screen.getByRole("option", { name: /Land plot #10/i })).not.toHaveAttribute("data-disabled");
  });
});