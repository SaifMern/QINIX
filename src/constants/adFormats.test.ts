import { describe, it, expect } from "vitest";
import { AD_FORMATS, getAdFormatById, type AdFormat } from "./adFormats";
import { ALL_FORMATS } from "./pricing";

describe("adFormats — DSP Display", () => {
  const dsp = getAdFormatById("dsp_display") as AdFormat;

  it("is registered in AD_FORMATS", () => {
    expect(dsp).toBeDefined();
    expect(dsp.id).toBe("dsp_display");
  });

  it("declares required title constraint of ≤30 chars", () => {
    const c = dsp.constraints.find((x) => x.field === "title");
    expect(c).toBeDefined();
    expect(c?.required).toBe(true);
    expect(c?.maxLength).toBe(30);
  });

  it("declares required description constraint of ≤90 chars", () => {
    const c = dsp.constraints.find((x) => x.field === "description");
    expect(c).toBeDefined();
    expect(c?.required).toBe(true);
    expect(c?.maxLength).toBe(90);
  });

  it("exposes title and description as output fields", () => {
    expect(dsp.outputFields).toContain("title");
    expect(dsp.outputFields).toContain("description");
  });

  it("is included in ALL_FORMATS pricing list", () => {
    expect(ALL_FORMATS).toContain("dsp_display");
  });
});
