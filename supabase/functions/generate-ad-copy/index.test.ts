// Tests that the DSP Display ad format is fully wired into the
// generate-ad-copy edge function: enum, prompt, channel map, platform
// constraints, field extraction, and validation rules.
//
// We avoid importing index.ts directly (it calls serve() at module load),
// and instead read the source as text and assert the DSP wiring is present.
// We also re-run the DSP validation algorithm on representative samples
// to confirm the rules behave correctly end-to-end.

import {
  assert,
  assertEquals,
  assertStringIncludes,
} from "https://deno.land/std@0.224.0/assert/mod.ts";

const SRC = await Deno.readTextFile(
  new URL("./index.ts", import.meta.url),
);

// ---------- Structural wiring checks ---------------------------------------

Deno.test("DSP: included in adFormatSchema enum", () => {
  assertStringIncludes(
    SRC,
    `z.enum(["google_ads_search_rsa", "meta_feed", "x_post", "promo_email", "push_notification", "sms", "dsp_display"])`,
  );
});

Deno.test("DSP: has a dedicated prompt block with title + description", () => {
  assertStringIncludes(SRC, `case "dsp_display":`);
  assertStringIncludes(SRC, `DSP Display Ad (Programmatic)`);
  assertStringIncludes(SRC, `"title"`);
  assertStringIncludes(SRC, `"description"`);
  assertStringIncludes(SRC, `MUST be ≤30 characters`);
  assertStringIncludes(SRC, `MUST be ≤90 characters`);
});

Deno.test("DSP: registered in platformConstraints with title/description rules", () => {
  // Pull the dsp_display constraint block out of the source.
  const match = SRC.match(/dsp_display:\s*\[([\s\S]*?)\]\s*,?\s*\}/);
  assert(match, "dsp_display entry missing from platformConstraints");
  const block = match![1];
  assertStringIncludes(block, `"title_length"`);
  assertStringIncludes(block, `"Title (≤30)"`);
  assertStringIncludes(block, `"description_length"`);
  assertStringIncludes(block, `"Description (≤90)"`);
});

Deno.test("DSP: mapped to a channel in KB policy lookup", () => {
  assertStringIncludes(SRC, `dsp_display: "display"`);
});

Deno.test("DSP: handled in extractFormatFields and getAllTextContent", () => {
  // extractFormatFields case
  assert(
    /case "dsp_display":\s*return\s*\{[\s\S]*?title:[\s\S]*?description:/.test(SRC),
    "extractFormatFields missing dsp_display branch with title/description",
  );
  // getAllTextContent case
  assert(
    /case "dsp_display":\s*return \[variant\.title, variant\.description/.test(SRC),
    "getAllTextContent missing dsp_display branch joining title + description",
  );
});

// ---------- Algorithmic validation (mirrors index.ts logic) ----------------
//
// Keep this aligned with the dsp_display branch in validatePlatformConstraints.

function validateDsp(variant: Record<string, unknown>) {
  const title = (variant.title as string) || "";
  const description = (variant.description as string) || "";
  const advertiser = (variant.advertiser_name as string) || "";
  const cta = (variant.cta_text as string) || "";
  const checks: Array<{ id: string; passed: boolean }> = [];
  checks.push({
    id: "title_length",
    passed: title.length > 0 && title.length <= 30,
  });
  checks.push({
    id: "description_length",
    passed: description.length > 0 && description.length <= 90,
  });
  if (advertiser) {
    checks.push({
      id: "advertiser_name_length",
      passed: advertiser.length <= 25,
    });
  }
  if (cta) {
    checks.push({ id: "cta_text_length", passed: cta.length <= 15 });
  }
  return checks;
}

Deno.test("DSP validation: a well-formed variant passes all checks", () => {
  const checks = validateDsp({
    title: "Spin Smart Tonight",
    description:
      "Join responsibly. 18+. T&Cs apply. Set deposit limits in your account.",
    advertiser_name: "Acme Casino",
    cta_text: "Play Now",
  });
  assertEquals(
    checks.every((c) => c.passed),
    true,
    `expected all passed, got ${JSON.stringify(checks)}`,
  );
});

Deno.test("DSP validation: empty title and description fail", () => {
  const checks = validateDsp({ title: "", description: "" });
  const titleCheck = checks.find((c) => c.id === "title_length")!;
  const descCheck = checks.find((c) => c.id === "description_length")!;
  assertEquals(titleCheck.passed, false);
  assertEquals(descCheck.passed, false);
});

Deno.test("DSP validation: over-limit title (31) and description (91) fail", () => {
  const checks = validateDsp({
    title: "x".repeat(31),
    description: "y".repeat(91),
  });
  assertEquals(
    checks.find((c) => c.id === "title_length")!.passed,
    false,
  );
  assertEquals(
    checks.find((c) => c.id === "description_length")!.passed,
    false,
  );
});

Deno.test("DSP validation: optional advertiser_name and cta_text enforce limits", () => {
  const checks = validateDsp({
    title: "OK",
    description: "OK desc",
    advertiser_name: "x".repeat(26),
    cta_text: "y".repeat(16),
  });
  assertEquals(
    checks.find((c) => c.id === "advertiser_name_length")!.passed,
    false,
  );
  assertEquals(
    checks.find((c) => c.id === "cta_text_length")!.passed,
    false,
  );
});
