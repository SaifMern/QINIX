import { describe, it, expect } from "vitest";
import { plans } from "./pricing";

describe("Pricing constants", () => {
  it("exports pricing plans array", () => {
    expect(Array.isArray(plans)).toBe(true);
    expect(plans.length).toBeGreaterThan(0);
  });

  it("each plan has required fields", () => {
    plans.forEach((plan) => {
      expect(plan).toHaveProperty("name");
      expect(plan).toHaveProperty("price");
    });
  });
});
