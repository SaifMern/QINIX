import { describe, expect, it } from "vitest";
import { FOOTER_COLUMNS, PUBLIC_NAV_ITEMS } from "./publicNavigation";

describe("public navigation", () => {
  it("gives every footer item its own explicit route", () => {
    const links = FOOTER_COLUMNS.flatMap((column) => column.links);
    const hrefs = links.map((link) => link.href);

    expect(links).toHaveLength(17);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).not.toContain("#");
  });

  it("maps the main navigation to relevant top-level pages", () => {
    expect(PUBLIC_NAV_ITEMS).toEqual([
      { key: "product", href: "/product" },
      { key: "useCases", href: "/use-cases" },
      { key: "pricing", href: "/pricing" },
      { key: "resources", href: "/docs" },
      { key: "company", href: "/about" },
    ]);
  });
});
