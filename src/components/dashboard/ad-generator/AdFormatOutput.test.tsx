import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AdFormatOutput, type FormattedAdVariant } from "./AdFormatOutput";

const baseDspVariant: Extract<FormattedAdVariant, { format: "dsp_display" }> = {
  id: "v1",
  format: "dsp_display",
  score: 92,
  analysis: "ok",
  checks: [],
  title: "Spin Smart Tonight",            // 19 chars ≤ 30
  description:
    "Join responsibly. 18+. T&Cs apply. Play within your limits — set deposit caps anytime.", // ≤ 90
  advertiser_name: "Acme Casino",
  cta_text: "Play Now",
  cta_url_placeholder: "https://example.com/offer",
};

describe("AdFormatOutput — DSP Display", () => {
  it("renders title and description with character counters", () => {
    render(<AdFormatOutput variant={baseDspVariant} index={0} />);

    // Title block
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText(baseDspVariant.title)).toBeInTheDocument();
    expect(
      screen.getByText(`${baseDspVariant.title.length}/30`)
    ).toBeInTheDocument();

    // Description block
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getByText(baseDspVariant.description)).toBeInTheDocument();
    expect(
      screen.getByText(`${baseDspVariant.description.length}/90`)
    ).toBeInTheDocument();
  });

  it("renders advertiser name, CTA, and landing URL when present", () => {
    render(<AdFormatOutput variant={baseDspVariant} index={0} />);
    expect(screen.getByText("Acme Casino")).toBeInTheDocument();
    expect(screen.getByText("Play Now")).toBeInTheDocument();
    expect(
      screen.getByText("https://example.com/offer")
    ).toBeInTheDocument();
  });

  it("flags over-limit title and description in destructive style", () => {
    const overLimit: typeof baseDspVariant = {
      ...baseDspVariant,
      title: "This DSP headline is intentionally far too long to fit",
      description:
        "x".repeat(120),
    };
    render(<AdFormatOutput variant={overLimit} index={0} />);
    const titleCount = screen.getByText(`${overLimit.title.length}/30`);
    const descCount = screen.getByText(`${overLimit.description.length}/90`);
    expect(titleCount.className).toMatch(/text-destructive/);
    expect(descCount.className).toMatch(/text-destructive/);
  });
});
