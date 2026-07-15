export const PUBLIC_NAV_ITEMS = [
  { key: "product", href: "/product" },
  { key: "useCases", href: "/use-cases" },
  { key: "pricing", href: "/pricing" },
  { key: "resources", href: "/docs" },
  { key: "company", href: "/about" },
] as const;

export const PUBLIC_NAV_ROUTES: Record<(typeof PUBLIC_NAV_ITEMS)[number]["key"], string> =
  Object.fromEntries(PUBLIC_NAV_ITEMS.map(({ key, href }) => [key, href])) as Record<
    (typeof PUBLIC_NAV_ITEMS)[number]["key"],
    string
  >;

export const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Overview", href: "/product" },
      { label: "Review workflow", href: "/product/review-workflow" },
      { label: "Ask Regulatory", href: "/product/ask-regulatory" },
      { label: "Reporting", href: "/product/reporting" },
      { label: "Integrations", href: "/integrations" },
    ],
  },
  {
    title: "Use cases",
    links: [
      { label: "Compliance teams", href: "/use-cases/compliance-teams" },
      { label: "Marketing operations", href: "/use-cases/marketing-operations" },
      { label: "Enterprise operators", href: "/use-cases/enterprise-operators" },
      { label: "Multi-brand groups", href: "/use-cases/multi-brand-groups" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Contact", href: "/contact" },
      { label: "Press", href: "/press" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Docs", href: "/docs" },
      { label: "Regulatory library", href: "/regulatory-library" },
      { label: "Changelog", href: "/updates" },
      { label: "Security", href: "/security" },
    ],
  },
] as const;
