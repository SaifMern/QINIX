import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock,
  ShieldAlert,
  ShieldCheck,
  FileSearch,
  Layers,
  BarChart3,
  Sparkles,
  ChevronDown,
  CircleDot,
  Globe2,
  MessageSquare,
  Menu,
  X,
  Zap,
  Database,
  Search,
  Send,
  CheckCircle2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import heroRouletteVideo from "@/assets/hero-roulette.mp4.asset.json";
import heroRouletteWebm from "@/assets/hero-roulette.webm.asset.json";
import heroRoulettePoster from "@/assets/hero-roulette.png.asset.json";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n";
import { FOOTER_COLUMNS, PUBLIC_NAV_ROUTES } from "@/constants/publicNavigation";

function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -10% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}




/* ---------- Brand ---------- */

function Wordmark({
  className = "",
}: {
  className?: string;
  tone?: "ink" | "white";
}) {
  return (
    <img
      src="/brand/qinix-logo-horizontal.png"
      alt="QINIX"
      className={`h-10 w-[132px] object-contain ${className}`}
    />
  );
}

/* ---------- Nav ---------- */

function Nav() {
  const { t } = useI18n();
  const links: { key: string; label: string }[] = [
    { key: "product", label: t("nav.product") },
    { key: "useCases", label: t("nav.useCases") },
    { key: "pricing", label: t("nav.pricing") },
    { key: "resources", label: t("nav.resources") },
    { key: "company", label: t("nav.company") },
  ];
  const [open, setOpen] = useState(false);
  return (
    <header
      className="sticky top-0 z-40 border-b"
      style={{
        borderColor: "rgba(255,255,255,0.10)",
        background: "color-mix(in oklab, #0A0A0A 94%, transparent)",
        backdropFilter: "saturate(140%) blur(10px)",
      }}
    >
      <div className="container-qx flex h-16 items-center justify-between">
        <div className="flex items-center gap-10">
          <a href="/" className="flex items-center gap-2">
            <Wordmark />
          </a>
          <nav className="hidden items-center gap-7 md:flex">
            {links.map((l) => (
              <a
                key={l.key}
                href={PUBLIC_NAV_ROUTES[l.key]}
                className="text-[13.5px] font-medium transition-colors"
                style={{ color: "rgba(255,255,255,0.72)" }}
              >
                {l.label}
              </a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          <a
            href="/auth"
            className="hidden text-[13.5px] font-medium md:inline"
            style={{ color: "rgba(255,255,255,0.72)" }}
          >
            {t("nav.login")}
          </a>
          <LanguageSwitcher />
          <a href="/contact" className="hidden md:inline-flex btn-demo-nav text-[13.5px]">
            {t("nav.demo")}
          </a>
          <button
            aria-label="Menu"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border bg-white/[0.04] transition-[background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-px hover:border-[#FBBF24]/70 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#FBBF24]/45 md:hidden"
            style={{ borderColor: "rgba(255,255,255,0.16)", color: "#FFFFFF" }}
            onClick={() => setOpen((s) => !s)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t md:hidden" style={{ borderColor: "rgba(255,255,255,0.10)" }}>
          <div className="container-qx flex flex-col gap-1 py-3">
            <a
              href="/auth"
              className="rounded-md px-2 py-2 text-[14px] font-medium"
              style={{ color: "#FFFFFF" }}
            >
              {t("nav.login")}
            </a>
            {links.map((l) => (
              <a
                key={l.key}
                href={PUBLIC_NAV_ROUTES[l.key]}
                className="rounded-md px-2 py-2 text-[14px] font-medium"
                style={{ color: "#FFFFFF" }}
              >
                {l.label}
              </a>
            ))}
            <a href="/contact" className="mt-2 btn-demo-nav text-[13.5px] justify-center">
              {t("nav.demo")}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

/* ---------- Shared bits ---------- */

function StatusPill({
  tone,
  label,
}: {
  tone: "approved" | "review" | "progress" | "rejected";
  label: string;
}) {
  const map = {
    approved: { bg: "rgba(32,148,110,0.14)", fg: "#20946E", dot: "#20946E" },
    review: { bg: "rgba(251,191,36,0.16)", fg: "#FBBF24", dot: "#FBBF24" },
    progress: { bg: "rgba(32,148,110,0.10)", fg: "#20946E", dot: "#20946E" },
    rejected: { bg: "rgba(185,74,72,0.18)", fg: "#B94A48", dot: "#B94A48" },
  }[tone];

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-tight"
      style={{ background: map.bg, color: map.fg }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: map.dot }} />
      {label}
    </span>
  );
}

/* ---------- Dark product panel (used inside Hero, on white canvas) ---------- */

function ProductPanel() {
  const rows = [
    {
      id: "AD-4821",
      title: "Weekend Boost — Search RSA",
      market: "UK · UKGC",
      tone: "approved" as const,
      status: "Approved",
    },
    {
      id: "AD-4820",
      title: "New Player Bonus — Meta Feed",
      market: "DE · GGL",
      tone: "review" as const,
      status: "Needs review",
    },
    {
      id: "AD-4819",
      title: "Free Spins Autumn — X Promoted",
      market: "MT · MGA",
      tone: "progress" as const,
      status: "In progress",
    },
    {
      id: "AD-4818",
      title: "Live Casino Launch — YouTube",
      market: "SE · SGA",
      tone: "approved" as const,
      status: "Approved",
    },
    {
      id: "AD-4817",
      title: "Risk-free spins — Meta Story",
      market: "UK · UKGC",
      tone: "rejected" as const,
      status: "Rejected",
    },
  ];

  return (
    <div className="relative">
      {/* halo behind panel */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 -z-10 rounded-[28px]"
        style={{
          background:
            "radial-gradient(60% 60% at 90% 90%, rgba(32,148,110,0.22), transparent 70%)",
          filter: "blur(30px)",
        }}
      />
      <div
        className="relative overflow-hidden rounded-2xl"
        style={{
          background: "linear-gradient(180deg, #202020 0%, #141414 100%)",
          boxShadow:
            "0 40px 80px -30px rgba(11,15,16,0.35), 0 1px 0 rgba(255,255,255,0.04) inset",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        {/* Chrome */}
        <div
          className="flex items-center gap-2 px-4 py-2.5"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.1)" }} />
          </div>
          <div className="ml-3 flex-1">
            <div
              className="mx-auto w-fit rounded-md px-3 py-1 text-[11px]"
              style={{
                background: "rgba(0,0,0,0.25)",
                color: "rgba(255,255,255,0.55)",
                border: "1px solid rgba(255,255,255,0.05)",
              }}
            >
              app.qinix.io / review-queue
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em]" style={{ color: "rgba(255,255,255,0.45)" }}>
                Review queue
              </p>
              <h4 className="mt-1 font-display text-[17px] font-semibold text-white">
                Today · 12 pending
              </h4>
            </div>
            <StatusPill tone="review" label="4 need decision" />
          </div>

          {/* KPI row — uses full color system */}
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { k: "Pending", v: "12", color: "#FBBF24" },
              { k: "Approved", v: "47", color: "#20946E" },
              { k: "Avg. review", v: "2m 14s", color: "#fff" },
              { k: "Markets", v: "8", color: "#fff" },
            ].map((s) => (
              <div
                key={s.k}
                className="rounded-lg p-3"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <div className="text-[9.5px] font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>
                  {s.k}
                </div>
                <div className="mt-1 font-display text-[18px] font-bold sm:text-[20px]" style={{ color: s.color }}>
                  {s.v}
                </div>
              </div>
            ))}
          </div>

          {/* Table */}
          <div className="mt-5 overflow-hidden rounded-lg" style={{ border: "1px solid rgba(255,255,255,0.06)" }}>
            {rows.map((r, i) => (
              <div
                key={r.id}
                className="grid items-center gap-3 px-3 py-2.5 text-[12px] sm:grid-cols-[70px_minmax(0,1fr)_100px_120px] sm:px-4"
                style={{
                  gridTemplateColumns: "60px minmax(0,1fr) 110px",
                  borderTop: i === 0 ? "none" : "1px solid rgba(255,255,255,0.05)",
                  background: r.tone === "review" ? "rgba(251,191,36,0.04)" : r.tone === "rejected" ? "rgba(185,74,72,0.04)" : "transparent",
                }}
              >
                <div className="font-mono text-[10.5px]" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {r.id}
                </div>
                <div className="truncate font-medium text-white">{r.title}</div>
                <div className="hidden sm:block" style={{ color: "rgba(255,255,255,0.55)" }}>
                  {r.market}
                </div>
                <div>
                  <StatusPill tone={r.tone} label={r.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating attention chip — yellow, deliberate */}
      <div
        className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl px-3 py-2 md:flex"
        style={{
          background: "#FBBF24",
          color: "#202020",
          boxShadow: "0 20px 40px -20px rgba(251,191,36,0.6)",
        }}
      >
        <ShieldAlert size={16} />
        <div className="text-[11.5px] font-semibold leading-tight">
          Missing disclaimer
          <div className="text-[10.5px] font-medium opacity-70">DE · GGL — 5.1.6</div>
        </div>
      </div>

      {/* Floating approved chip — green */}
      <div
        className="absolute -right-3 -top-4 hidden items-center gap-2 rounded-xl px-3 py-2 md:flex"
        style={{
          background: "#014330",
          color: "#fff",
          boxShadow: "0 20px 40px -20px rgba(1,67,48,0.6)",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div className="grid h-6 w-6 place-items-center rounded-md" style={{ background: "rgba(32,148,110,0.2)" }}>
          <Check size={13} color="#20946E" />
        </div>
        <div className="text-[11.5px] font-semibold leading-tight">
          Approved · 2m 14s
          <div className="text-[10.5px] font-medium" style={{ color: "rgba(255,255,255,0.55)" }}>
            UK · UKGC
          </div>
        </div>
      </div>
    </div>
  );
}





/* ---------- 1. HERO — CINEMATIC ROULETTE ---------- */

function Hero() {
  const { t } = useI18n();
  return (
    <section
      className="relative isolate overflow-hidden"
      style={{ background: "#0A0A0A" }}
    >
      {/* Full-bleed cinematic background — video only */}
      <video
        aria-hidden
        className="absolute inset-0 z-0 hero-bg-video"
        autoPlay
        loop
        muted
        playsInline
        // @ts-ignore — iOS Safari attribute
        webkit-playsinline="true"
        // @ts-ignore — legacy iOS
        x5-playsinline="true"
        preload="auto"
        poster={heroRoulettePoster.url}
        disablePictureInPicture
        controls={false}
        ref={(el) => {
          if (!el) return;
          el.muted = true;
          el.defaultMuted = true;
          const tryPlay = () => {
            const p = el.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
          };
          tryPlay();
          ["loadedmetadata", "loadeddata", "canplay", "canplaythrough"].forEach((ev) =>
            el.addEventListener(ev, tryPlay)
          );
          // iOS sometimes pauses on visibility change / touch
          document.addEventListener("visibilitychange", () => {
            if (!document.hidden) tryPlay();
          });
          window.addEventListener("touchstart", tryPlay, { once: true, passive: true });
        }}
      >
        <source src={heroRouletteVideo.url} type="video/mp4" />
        <source src={heroRouletteWebm.url} type="video/webm" />
      </video>


      {/* Photographic readability gradient — strong on the left, invisible toward the wheel */}
      <div
        aria-hidden
        className="absolute inset-0 z-[1] hero-bg-gradient"
      />

      <div className="container-qx relative z-10 pt-8 pb-24 sm:pt-24 sm:pb-32 lg:pt-32 lg:pb-40">
        <div className="max-w-[36ch] sm:max-w-2xl">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3 py-1.5"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.14)",
              backdropFilter: "blur(6px)",
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#20946E" }} />
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: "rgba(255,255,255,0.88)" }}
            >
              {t("hero.badge")}
            </span>
          </div>

          <h1
            className="mt-6 font-display font-bold tracking-[-0.035em] text-[34px] leading-[1.04] sm:mt-6 sm:text-[54px] sm:leading-[1.02] sm:tracking-[-0.03em] lg:text-[70px]"
            style={{ color: "#ffffff", textShadow: "0 2px 10px rgba(0,0,0,0.45)" }}
          >
            Ad compliance,
            <br className="sm:hidden" />
            <br className="hidden sm:block" />{" "}
            <span style={{ color: "#20946E" }}>engineered</span>
            {" "}for
            <br className="sm:hidden" />
            <span className="whitespace-nowrap"> iGaming speed.</span>
          </h1>

          <p
            className="mt-8 max-w-[28ch] text-[15.5px] font-medium leading-[1.46] tracking-normal sm:mt-8 sm:max-w-xl sm:font-normal sm:text-[17px] sm:leading-relaxed"
            style={{ color: "rgba(255,255,255,0.89)", textShadow: "0 2px 10px rgba(0,0,0,0.45)" }}
          >
            QINIX is the compliance review workflow platform for iGaming operators.
            Standardize approvals across every territory, keep a full audit trail,
            and give your team back the 70+ hours a month lost to manual review.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-9">
            <a href="/contact" className="qx-hero-primary">
              {t("hero.cta.primary")} <ArrowRight size={16} />
            </a>
            <a href="#how" className="qx-hero-ghost">
              {t("hero.cta.secondary")} <ArrowRight size={16} />
            </a>
          </div>

          <div
            className="mt-14 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.16em] sm:mt-16"
            style={{ color: "rgba(255,255,255,0.6)" }}
          >
            <span>Trusted stack for regulated marketing</span>
            <span className="hidden h-3 w-px sm:inline-block" style={{ background: "rgba(255,255,255,0.25)" }} />
            <span style={{ color: "rgba(255,255,255,0.82)" }}>UKGC · MGA · GGL · SGA · +7</span>
          </div>
        </div>
      </div>
    </section>
  );
}






/* ---------- 2. BLUE INTELLIGENCE MOMENT ---------- */

function IntelligenceBand() {
  const stats = [
    { k: "hours saved / team / month", v: "70+" },
    { k: "average review time", v: "2m 14s" },
    { k: "jurisdictions supported", v: "11" },
    { k: "audit trail coverage", v: "100%" },
  ];
  const head = useInView<HTMLDivElement>();
  const grid = useInView<HTMLDivElement>(0.25);
  const caps = useInView<HTMLDivElement>(0.3);

  return (
    <section
      id="product"
      className="relative overflow-hidden"
      style={{
        background:
          "linear-gradient(180deg, #141414 0%, #202020 42%, #202020 100%)",
      }}
    >
      {/* atmospheric emerald + yellow glows */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(48% 55% at 18% 22%, rgba(32,148,110,0.16), transparent 72%), radial-gradient(38% 55% at 82% 78%, rgba(251,191,36,0.055), transparent 72%)",
        }}
      />
      {/* darker vignette corners */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 50% 120%, rgba(0,0,0,0.45), transparent 55%), radial-gradient(80% 60% at 0% 0%, rgba(0,0,0,0.25), transparent 60%), radial-gradient(80% 60% at 100% 0%, rgba(0,0,0,0.22), transparent 60%)",
        }}
      />
      {/* very subtle grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-overlay"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "3px 3px",
        }}
      />

      <div className="container-qx relative py-20 sm:py-28 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-16">
          <div
            ref={head.ref}
            className={"lg:col-span-5 qx-reveal " + (head.inView ? "is-in" : "")}
          >
            <div className="eyebrow-on-dark">Intelligence layer</div>
            <h2 className="mt-4 font-display text-[30px] font-semibold leading-[1.05] text-white sm:text-[40px]">
              Every ad, every territory, every disclaimer —{" "}
              <span className={"qx-emerald-sweep " + (head.inView ? "is-in" : "")} style={{ color: "#20946E" }}>
                machine-read
              </span>{" "}
              before a human reviews.
            </h2>
            <p className="mt-6 max-w-lg text-[15.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.78)" }}>
              QINIX reads creative against your territory-scoped knowledge base in
              milliseconds. Reviewers open a triage score with citations, not a blank
              document.
            </p>
          </div>

          <div className="lg:col-span-7">
            {/* 2x2 intelligence matrix */}
            <div
              ref={grid.ref}
              className="qx-matrix relative grid grid-cols-2 grid-rows-2"
            >
              {stats.map((s, i) => (
                <div
                  key={s.k}
                  className={
                    "qx-stat-cell group relative px-5 py-8 sm:px-8 sm:py-10 qx-reveal qx-reveal-delay-" +
                    ((i % 4) + 1) +
                    " " +
                    (grid.inView ? "is-in" : "")
                  }
                >
                  <div className="font-display text-[36px] font-bold leading-none tracking-tight text-white transition-colors duration-300 group-hover:text-white sm:text-[48px]">
                    {s.v}
                  </div>
                  <div
                    className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: "rgba(255,255,255,0.68)" }}
                  >
                    {s.k}
                  </div>
                </div>
              ))}

              {/* Yellow matrix dividers — visible on mobile & desktop */}
              <div
                aria-hidden
                className={"qx-line qx-line-v " + (grid.inView ? "is-in" : "")}
                style={{ transitionDelay: "0.15s" }}
              />
              <div
                aria-hidden
                className={"qx-line qx-line-h " + (grid.inView ? "is-in" : "")}
                style={{ transitionDelay: "0.25s" }}
              />
              {/* refined accent tick at the intersection */}
              <div
                aria-hidden
                className={"qx-line-tick " + (grid.inView ? "is-in" : "")}
                style={{ transitionDelay: "0.5s" }}
              />
            </div>

            {/* Capability row */}
            <div
              ref={caps.ref}
              className="mt-10 grid gap-4 sm:mt-12 sm:grid-cols-3"
            >
              {[
                { Icon: Database, label: "Territory knowledge bases" },
                { Icon: Search, label: "Regulation citations" },
                { Icon: Zap, label: "Sub-second triage" },
              ].map(({ Icon, label }, i) => (
                <div
                  key={label}
                  className={
                    "qx-cap group flex items-center gap-3 py-3 sm:py-4 qx-reveal qx-reveal-delay-" +
                    (i + 1) +
                    " " +
                    (caps.inView ? "is-in" : "")
                  }
                  style={{
                    borderTop: "1px solid rgba(255,255,255,0.09)",
                  }}
                >
                  <span
                    className="grid h-8 w-8 place-items-center rounded-md transition-colors duration-300"
                    style={{
                      background: "rgba(32,148,110,0.10)",
                      border: "1px solid rgba(32,148,110,0.28)",
                    }}
                  >
                    <Icon size={14} color="#20946E" strokeWidth={1.75} />
                  </span>
                  <span
                    className="text-[13px] font-medium"
                    style={{ color: "rgba(255,255,255,0.86)" }}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


/* ---------- 3. WHITE PROBLEM ---------- */

function ProblemCard({
  icon: Icon,
  title,
  copy,
  index,
}: {
  icon: typeof Clock;
  title: string;
  copy: string;
  index: number;
}) {
  const reveal = useInView<HTMLDivElement>(0.2);
  // subtle mobile alternating offset (disabled on sm+)
  const mobileOffset = index % 2 === 0 ? "ml-0 mr-2" : "ml-2 mr-0";
  return (
    <div
      ref={reveal.ref}
      className={
        "qx-problem-card qx-reveal qx-reveal-delay-" +
        ((index % 4) + 1) +
        " " +
        (reveal.inView ? "is-in " : "") +
        mobileOffset +
        " sm:mx-0"
      }
      style={{
        background: index % 2 === 0 ? "#202020" : "#141414",
      }}
    >
      <div className="relative z-[1] flex items-start gap-4">
        <div className="qx-problem-icon shrink-0">
          <Icon size={18} color="#FBBF24" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h3
            className="font-display text-[16.5px] font-semibold leading-snug sm:text-[17.5px]"
            style={{ color: "#fff" }}
          >
            {title}
          </h3>
          <p
            className="mt-1.5 text-[13.75px] leading-relaxed sm:text-[14px]"
            style={{ color: "rgba(255,255,255,0.68)" }}
          >
            {copy}
          </p>
        </div>
      </div>
    </div>
  );
}

function ProblemSection() {
  const items = [
    { icon: Clock, title: "15–20 hours a week on manual review", copy: "Compliance officers reading every ad variant, line by line, across every territory." },
    { icon: MessageSquare, title: "Days of email back-and-forth", copy: "Marketers ship copy, compliance flags it, marketers rewrite, compliance re-reviews. Repeat." },
    { icon: ShieldAlert, title: "Violations still slip through", copy: "Manual review can't catch every missing disclaimer, prohibited phrase, or jurisdiction quirk." },
    { icon: FileSearch, title: "Audits with no documentation", copy: "When the regulator asks who approved what, when, and why — there's no auditable trail." },
  ];
  return (
    <section className="relative" style={{ background: "#fff" }}>
      <div className="container-qx py-20 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <div className="eyebrow">The problem</div>
            <h2 className="mt-3 font-display text-[30px] font-semibold leading-[1.05] sm:text-[44px]" style={{ color: "var(--ink)" }}>
              Manual ad review is quietly draining your team.
            </h2>
            <p className="mt-5 max-w-md text-[15.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
              Every iGaming marketing team we speak to lives the same story.
              QINIX turns it into a controlled, measurable workflow.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              {items.map((it, i) => (
                <ProblemCard key={it.title} index={i} {...it} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 4. DARK PRODUCT EXPERIENCE ---------- */

function ProductExperienceSection() {
  const { ref, inView } = useInView<HTMLDivElement>(0.2);
  const [stage, setStage] = useState(0); // 0..4 processing, 5 = decision
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setStage(4);
      setRevealed(true);
      return;
    }
    const timers: number[] = [];
    [700, 1250, 1900, 2600].forEach((t, i) => {
      timers.push(window.setTimeout(() => setStage(i + 1), t));
    });
    timers.push(window.setTimeout(() => setRevealed(true), 3200));
    return () => timers.forEach(clearTimeout);
  }, [inView]);

  const processSteps = [
    { label: "Detecting territory", value: "UK · UKGC" },
    { label: "Searching knowledge base", value: "LCCP · CAP Code" },
    { label: "Verifying sources", value: "3 primary sources found" },
    { label: "Building grounded decision", value: "Ready" },
  ];

  const capabilities = [
    { Icon: Globe2, label: "Territory knowledge" },
    { Icon: FileSearch, label: "Regulatory citations" },
    { Icon: Layers, label: "Structured triage" },
    { Icon: ShieldCheck, label: "Audit trail" },
  ];

  const nodes = ["UKGC", "MGA", "GGL", "SGA", "LCCP", "CAP CODE"];
  const nodePos = [
    { top: "8%", left: "6%" },
    { top: "18%", right: "9%" },
    { top: "46%", left: "3%" },
    { top: "62%", right: "5%" },
    { top: "82%", left: "12%" },
    { top: "88%", right: "18%" },
  ];

  const suggestions = [
    "Is 'risk-free' allowed under MGA?",
    "Which markets mandate an 18+ age gate?",
    "GGL creative rules for sports?",
  ];

  return (
    <section className="qx-lab relative overflow-hidden" style={{ background: "#202020", color: "#fff" }}>
      {/* Layered atmosphere */}
      <div aria-hidden className="pointer-events-none absolute inset-0 qx-lab-atmos" />
      <div aria-hidden className="pointer-events-none absolute inset-0 qx-lab-vignette" />
      {/* Floating knowledge nodes */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        {nodes.map((n, i) => (
          <span
            key={n}
            className="qx-node"
            style={{
              ...nodePos[i],
              animationDelay: `${i * 0.7}s`,
            }}
          >
            {n}
          </span>
        ))}
      </div>

      <div className="container-qx relative py-20 sm:py-28">
        {/* Intro */}
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7">
            <div className="eyebrow-on-dark">Inside QINIX</div>
            <h2 className="mt-3 font-display text-[30px] font-semibold leading-[1.05] text-white sm:text-[42px]">
              A single surface for<br className="hidden sm:block" /> compliance, marketing and legal.
            </h2>
            <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
              Every ad in one queue. Every territory scored. Every decision documented — grounded in the regulator's own words.
            </p>
          </div>

          {/* Capability matrix */}
          <div className="lg:col-span-5">
            <div className="qx-caps grid grid-cols-2 gap-px overflow-hidden rounded-xl">
              {capabilities.map(({ Icon, label }) => (
                <div key={label} className="qx-cap-cell">
                  <Icon size={15} color="#FBBF24" strokeWidth={1.75} />
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-white">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Intelligence console */}
        <div
          ref={ref}
          className={"qx-console mt-14 sm:mt-16 " + (inView ? "qx-console-in" : "")}
        >
          {/* Console header */}
          <div className="flex items-center justify-between border-b px-5 py-3 sm:px-6" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-md" style={{ background: "rgba(32,148,110,0.14)", border: "1px solid rgba(32,148,110,0.28)" }}>
                <Sparkles size={13} color="#20946E" />
              </div>
              <span className="truncate text-[12px] font-semibold uppercase tracking-[0.16em] text-white">
                QINIX Regulatory Intelligence
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-full px-2.5 py-1" style={{ background: "rgba(32,148,110,0.10)", border: "1px solid rgba(32,148,110,0.28)" }}>
              <span className="qx-live-dot" />
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: "#20946E" }}>
                Grounded · Live
              </span>
            </div>
          </div>

          {/* Console body */}
          <div className="grid gap-0 lg:grid-cols-[1.05fr_1fr]">
            {/* Left: query + processing */}
            <div className="p-5 sm:p-6 lg:border-r" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
              <div className="qx-step-label">Step 01 · Query</div>
              <div className="qx-query mt-2">
                <span className="qx-query-caret" />
                <span className="text-[14.5px] text-white">
                  What disclaimers does the UKGC require on Google Search ads?
                </span>
              </div>

              <div className="mt-6 qx-step-label">Step 02 · Processing</div>
              <ul className="mt-3 space-y-2.5">
                {processSteps.map((s, i) => {
                  const active = stage > i;
                  const running = stage === i;
                  return (
                    <li key={s.label} className={"qx-proc " + (active ? "qx-proc-done " : "") + (running ? "qx-proc-run" : "")}>
                      <span className="qx-proc-tick">
                        {active ? <Check size={11} color="#20946E" strokeWidth={3} /> : <span className="qx-proc-dot" />}
                      </span>
                      <span className="qx-proc-label">{s.label}</span>
                      <span className="qx-proc-line" />
                      <span className="qx-proc-value">{active ? s.value : running ? "…" : ""}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right: decision */}
            <div className="p-5 sm:p-6">
              <div className="qx-step-label">Step 03 · Grounded decision</div>
              <div className={"qx-decision mt-2 " + (revealed ? "qx-decision-in" : "")}>
                <p className="text-[14.5px] leading-relaxed text-white">
                  Under the UKGC LCCP and CAP Code, gambling ads on Google Search must include the{" "}
                  <mark className="qx-mark">BeGambleAware</mark> reference, must not enable{" "}
                  <mark className="qx-mark">under-18 targeting</mark>, and must surface{" "}
                  <mark className="qx-mark">significant terms</mark> for any bonus offer.
                </p>

                <div className="mt-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: "rgba(255,255,255,0.5)" }}>
                      3 verified sources
                    </span>
                    <ShieldCheck size={13} color="#20946E" />
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {["UKGC · LCCP 5.1.6", "CAP Code · 16.3.1", "ASA · 2024"].map((c) => (
                      <span key={c} className="qx-source-chip">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <a href="/contact" className="btn-primary">
                    Request a demo <ArrowRight size={16} />
                  </a>
                  <a href="#product" className="btn-on-dark">
                    Explore the product <ArrowUpRight size={16} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Suggested questions rail */}
        <div className="mt-8">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em]" style={{ color: "rgba(255,255,255,0.45)" }}>
            Try another question
          </div>
          <div className="qx-suggest-rail mt-3">
            {suggestions.map((q) => (
              <button key={q} className="qx-suggest">
                <MessageSquare size={12} color="#FBBF24" />
                <span>{q}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 5. WHITE WORKFLOW ---------- */

function WorkflowSection() {
  const { ref, inView } = useInView<HTMLDivElement>(0.2);
  const steps = [
    { role: "Marketer", title: "Submit", copy: "Draft ad copy from your brief and submit to your team's review workflow — two clicks.", Icon: Send },
    { role: "System", title: "Triage", copy: "Every variant is triaged against your territory-specific knowledge base.", Icon: Layers },
    { role: "Compliance", title: "Decide", copy: "Reviewer opens the triage score and citations. Your team decides — QINIX documents.", Icon: ShieldCheck, decision: true },
    { role: "Workflow", title: "Approve", copy: "Approve, reject, or request changes with structured feedback attached to every version.", Icon: CheckCircle2 },
    { role: "Operations", title: "Report", copy: "Track performance, risk, decisions and productivity across every market.", Icon: BarChart3 },
  ];
  return (
    <section id="how" className="relative qx-flow-section" style={{ background: "#fff" }}>
      <div className="qx-flow-glow" aria-hidden />
      <div className="container-qx py-20 sm:py-28 relative">
        <div className="grid gap-8 sm:flex sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="eyebrow">How QINIX works</div>
            <h2 className="mt-3 font-display text-[30px] font-semibold leading-[1.05] sm:text-[44px]" style={{ color: "var(--ink)" }}>
              From brief to approved ad — as a single, auditable workflow.
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
            Five stages, one system of record. Compliance stays in control,
            marketing keeps its velocity, operators get the audit trail regulators
            expect.
          </p>
        </div>

        <div
          ref={ref}
          className={`qx-flow mt-14 ${inView ? "is-live" : ""}`}
          aria-label="QINIX workflow"
        >
          {/* ----- Desktop horizontal workflow ----- */}
          <div className="qx-flow-desktop hidden lg:block">
            <div className="qx-flow-rail" aria-hidden>
              <div className="qx-flow-rail-base" />
              <div className="qx-flow-rail-fill" />
              {steps.map((s, i) => (
                <span
                  key={s.title}
                  className={`qx-flow-node ${s.decision ? "is-decision" : ""}`}
                  style={{ left: `calc(${(i / (steps.length - 1)) * 100}% )`, ["--i" as any]: i }}
                />
              ))}
            </div>

            <div className="qx-flow-grid">
              {steps.map((s, i) => (
                <article
                  key={s.title}
                  className={`qx-flow-step ${s.decision ? "is-decision" : ""}`}
                  style={{ ["--i" as any]: i }}
                >
                  <div className="qx-flow-step-head">
                    <span className="qx-flow-num">{String(i + 1).padStart(2, "0")}</span>
                    <span className="qx-flow-icon">
                      <s.Icon size={16} strokeWidth={2.2} />
                    </span>
                  </div>
                  <div className="qx-flow-role">
                    {s.role}
                    {s.decision && <em className="qx-flow-signal" aria-hidden />}
                  </div>
                  <h3 className="qx-flow-title">{s.title}</h3>
                  <p className="qx-flow-copy">{s.copy}</p>
                  <div className="qx-flow-underline" aria-hidden />
                </article>
              ))}
            </div>
          </div>

          {/* ----- Mobile vertical workflow ----- */}
          <ol className="qx-flow-mobile flex flex-col lg:hidden" role="list">
            <div className="qx-flow-vline" aria-hidden>
              <div className="qx-flow-vline-base" />
              <div className="qx-flow-vline-fill" />
            </div>
            {steps.map((s, i) => (
              <li
                key={s.title}
                className={`qx-flow-mstep ${s.decision ? "is-decision" : ""}`}
                style={{ ["--i" as any]: i }}
              >
                <span className="qx-flow-mnum">
                  <span>{i + 1}</span>
                  {s.decision && <em className="qx-flow-signal" aria-hidden />}
                </span>
                <div className="qx-flow-mbody">
                  <div className="qx-flow-mmeta">
                    <span className="qx-flow-icon qx-flow-icon-sm">
                      <s.Icon size={13} strokeWidth={2.2} />
                    </span>
                    <span className="qx-flow-role">{s.role}</span>
                  </div>
                  <h3 className="qx-flow-title">{s.title}</h3>
                  <p className="qx-flow-copy">{s.copy}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------- 6. YELLOW ATTENTION MOMENT ---------- */

function AttentionSection() {
  const { ref, inView } = useInView<HTMLDivElement>(0.22);
  return (
    <section className="relative overflow-hidden" style={{ background: "#fff" }}>
      <div className="container-qx py-20 sm:py-28">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="qx-attention-badge">
              <ShieldAlert size={14} />
              <span>Attention</span>
            </div>
            <h2
              className="mt-5 font-display font-bold leading-[1.02] tracking-[-0.03em] text-[30px] sm:text-[48px] lg:text-[58px]"
              style={{ color: "var(--ink)" }}
            >
              When the regulator asks{" "}
              <span style={{ color: "var(--green-deep)" }}>
                who approved what, when, and why
              </span>
              {" "}<span className="whitespace-nowrap">— you already know.</span>
            </h2>

            <p className="mt-6 max-w-2xl text-[16px] leading-relaxed" style={{ color: "rgba(255,255,255,0.72)" }}>
              Every submission, comment, decision and version — timestamped,
              attributed, immutable. The audit trail is the product, not an afterthought.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div ref={ref} className={"qx-audit-card" + (inView ? " is-in" : "")}>
              <div className="flex items-center justify-between">
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.16em]" style={{ color: "rgba(255,255,255,0.75)" }}>
                  Audit log · AD-4820
                </div>
                <div className="qx-audit-status qx-status-breathe">
                  <StatusPill tone="review" label="Under review" />
                </div>
              </div>
              <div className="qx-audit-rows">
                {[
                  { t: "Submitted", who: "M. Rossi · Marketing", when: "09:12" },
                  { t: "Triaged", who: "QINIX · 3 KB hits", when: "09:12" },
                  { t: "Flagged: missing disclaimer §5.1.6", who: "System", when: "09:12", warn: true },
                  { t: "Comment", who: "A. Kaur · Compliance", when: "09:18" },
                  { t: "Awaiting decision", who: "—", when: "now" },
                ].map((e, i) => (
                  <div
                    key={i}
                    className={"qx-audit-row" + (i === 4 ? " qx-audit-row-last" : "")}
                    style={{ ["--i" as string]: i }}
                  >
                    <div
                      className={"qx-audit-dot" + (e.warn ? " qx-audit-dot-yellow" : " qx-audit-dot-green")}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="qx-audit-event">{e.t}</div>
                      <div className="qx-audit-meta">{e.who}</div>
                    </div>
                    <div className={"qx-audit-time" + (e.when === "now" ? " qx-audit-time-now" : "")}>{e.when}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 7. BENEFITS on white ---------- */

function CountUp({ target, suffix = "", duration = 1400, start }: { target: number; suffix?: string; duration?: number; start: boolean }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [start, target, duration]);
  return <>{val}{suffix}</>;
}

function BenefitsSection() {
  type Item = {
    icon: typeof Clock;
    title: string;
    copy: string;
    num?: number;
    prefix?: string;
    suffix?: string;
    text?: string;
    tone?: "ink" | "yellow" | "green";
  };
  const items: Item[] = [
    { icon: Clock,       num: 70,  suffix: "+ hrs",    title: "Save time",         copy: "Collapse days of email review into minutes with a structured, single-surface workflow.", tone: "ink" },
    { icon: ShieldAlert, num: 0,   suffix: " gaps",    title: "Reduce risk",       copy: "Every disclaimer, prohibited phrase and jurisdiction quirk checked before a reviewer opens the ticket.", tone: "yellow" },
    { icon: Layers,      num: 1,   suffix: " workflow",title: "Standardize",       copy: "One review process across markets, brands, channels and reviewers.", tone: "ink" },
    { icon: BarChart3,   num: 100, suffix: "% trail",  title: "Audit-ready",       copy: "Every decision, comment and version logged. Show regulators exactly who approved what.", tone: "green" },
    { icon: Globe2,      num: 11,  suffix: " markets", title: "Scale confidently", copy: "Ship more campaigns without scaling headcount. Territory-aware KB built in.", tone: "ink" },
    { icon: Sparkles,    text: "Grounded",              title: "Ask Regulatory",   copy: "Ask real regulator questions in natural language with citations to policy and section.", tone: "ink" },
  ];

  const { ref, inView } = useInView<HTMLDivElement>(0.18);

  const onTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--tx", `${(-y * 3).toFixed(2)}deg`);
    el.style.setProperty("--ty", `${(x * 3).toFixed(2)}deg`);
  };
  const onTiltReset = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--tx", "0deg");
    e.currentTarget.style.setProperty("--ty", "0deg");
  };

  const toneColor = (t?: Item["tone"]) =>
    t === "yellow" ? "#202020" /* placeholder replaced below */ : t === "green" ? "var(--green-deep)" : "var(--ink)";
  // Yellow tone now uses the signature #FBBF24
  const kpiColor = (t?: Item["tone"]) =>
    t === "yellow" ? "#FBBF24" : t === "green" ? "var(--green-deep)" : "var(--ink)";
  void toneColor; void kpiColor;

  return (
    <section className="qx-outcomes qx-outcomes-dark relative">
      <div className="qx-outcomes-bg" aria-hidden />
      <div className="qx-outcomes-glow" aria-hidden />
      <div className="container-qx relative py-20 sm:py-28">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <div className="eyebrow qx-outcomes-eyebrow">Outcomes</div>
            <h2 className="qx-outcomes-title mt-3 font-display text-[30px] font-semibold leading-[1.05] sm:text-[44px]">
              Measurable results, not marketing promises.
            </h2>
          </div>
          <a href="/contact" className="qx-cta-yellow self-start sm:self-end">
            Talk to us <ArrowUpRight size={16} />
          </a>
        </div>

        <div
          ref={ref}
          className={"qx-outcomes-grid mt-10" + (inView ? " is-in" : "")}
        >
          {items.map((it, i) => {
            const Icon = it.icon;
            const kpiTone =
              it.tone === "yellow" ? "#FBBF24" :
              it.tone === "green"  ? "#20946E" :
              "#F7F7F7";
            return (
              <div
                key={it.title}
                className="qx-outcome-card"
                style={{ ["--i" as string]: i }}
                onMouseMove={onTilt}
                onMouseLeave={onTiltReset}
              >
                <div className="flex items-start justify-between">
                  <div className="qx-outcome-icon">
                    <Icon size={18} color="#20946E" strokeWidth={1.75} />
                  </div>
                  <div
                    className="qx-outcome-kpi font-display"
                    style={{ color: kpiTone }}
                  >
                    {it.text ? (
                      <span>{it.text}</span>
                    ) : (
                      <>
                        <CountUp target={it.num ?? 0} suffix={it.suffix ?? ""} start={inView} />
                      </>
                    )}
                  </div>
                </div>
                <h3 className="qx-outcome-title mt-6 font-display text-[19px] font-semibold">
                  {it.title}
                </h3>
                <p className="qx-outcome-copy mt-2 text-[14px] leading-relaxed">
                  {it.copy}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- 8. TESTIMONIALS + coverage on white ---------- */

function TestimonialsSection() {
  const quotes = [
    {
      q: "Reviews that used to eat half my Monday now take a coffee break. This saves us hours every week.",
      role: "Compliance Manager",
      org: "Licensed iGaming operator",
    },
    {
      q: "We finally have proof of our process. Every approval logged, every change tracked — exactly what auditors ask for.",
      role: "Marketing Operations Manager",
      org: "Multi-jurisdiction casino brand",
    },
  ];
  const cards = useInView<HTMLDivElement>(0.2);
  const chips = useInView<HTMLDivElement>(0.2);
  return (
    <section className="qx-testi-section" style={{ background: "#fff" }}>
      <div className="qx-testi-bg" aria-hidden="true" />
      <div className="container-qx py-20 sm:py-28" style={{ position: "relative" }}>
        <div className="max-w-2xl">
          <div className="eyebrow">What teams say</div>
          <h2 className="mt-3 font-display text-[30px] font-semibold leading-[1.05] sm:text-[42px]" style={{ color: "var(--ink)" }}>
            Trusted by compliance and marketing leads.
          </h2>
        </div>

        <div
          ref={cards.ref}
          className={`qx-testi-grid mt-12 grid gap-6 md:grid-cols-2 ${cards.inView ? "is-in" : ""}`}
        >
          {quotes.map((t, i) => (
            <figure
              key={t.role}
              className="qx-testi-card rounded-[22px] p-8"
              style={{ ["--i" as string]: i }}
            >
              <span className="qx-testi-quote" aria-hidden="true">“</span>
              <blockquote
                className="relative font-display text-[20px] font-medium leading-snug"
                style={{ color: "var(--ink)" }}
              >
                {t.q}
              </blockquote>
              <figcaption className="qx-testi-foot mt-7 flex items-center gap-3 pt-5">
                <div className="qx-testi-avatar">
                  <span>{t.role.split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>
                  <span className="qx-testi-status" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-[13.5px] font-semibold" style={{ color: "var(--ink)" }}>{t.role}</div>
                  <div className="text-[12.5px]" style={{ color: "var(--ink-3)" }}>{t.org}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-16">
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: "var(--ink-3)" }}>
            Regulatory coverage
          </div>
          <div
            ref={chips.ref}
            className={`qx-chip-grid mt-5 pt-6 ${chips.inView ? "is-in" : ""}`}
            style={{ borderTop: "1px solid var(--rule)" }}
          >
            {["UKGC", "MGA", "GGL", "SGA", "ARJEL", "AAMS", "KSA", "DGA", "ONJN", "ANJ", "SRIJ"].map((r, i) => (
              <span key={r} className="qx-chip" style={{ ["--i" as string]: i }}>{r}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 9. FAQ on white ---------- */

function FaqSection() {
  const faqs = [
    { q: "Does QINIX guarantee my ads are compliant?", a: "No tool can guarantee compliance — regulation is interpretive. QINIX standardizes review, surfaces every relevant knowledge-base signal, and documents every decision. Your team decides; QINIX creates the auditable trail." },
    { q: "What if there's a bug in the automated scoring?", a: "The triage layer is advisory. A human reviewer always makes the final decision, and the workflow requires an explicit approval step before an ad can move forward." },
    { q: "Where does my data go? Is it secure?", a: "Data stays inside your workspace. Access is scoped by role, encrypted in transit and at rest, and every action is written to an append-only audit log." },
    { q: "Which jurisdictions do you support?", a: "11 jurisdictions today, including UKGC, MGA, GGL, SGA and others. Territory-specific knowledge bases can be extended for your active markets." },
    { q: "How long does setup take?", a: "Most teams are live within a week. We import your existing policies into the knowledge base and configure territories, roles, and channels with you." },
  ];
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section style={{ background: "#fff", borderTop: "1px solid var(--rule)" }}>
      <div className="container-qx grid gap-12 py-20 sm:py-28 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="eyebrow">FAQ</div>
          <h2 className="mt-3 font-display text-[30px] font-semibold leading-[1.05] sm:text-[42px]" style={{ color: "var(--ink)" }}>
            Questions compliance teams ask first.
          </h2>
        </div>
        <div className="lg:col-span-8">
          <div className="qx-faq-list">
            {faqs.map((f, i) => {
              const isOpen = open === i;
              return (
                <div key={f.q} className={"qx-faq-item" + (isOpen ? " is-open" : "")}>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="qx-faq-btn"
                    aria-expanded={isOpen}
                  >
                    <span className="qx-faq-q font-display">{f.q}</span>
                    <ChevronDown size={18} className={"qx-faq-chev" + (isOpen ? " is-open" : "")} />
                  </button>
                  <div className="qx-faq-panel" style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}>
                    <div className="qx-faq-panel-inner">
                      <span className="qx-faq-accent" aria-hidden />
                      <p className="qx-faq-a">{f.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 10. DEEP GREEN CONVERSION ---------- */

function CtaSection() {
  const { ref, inView } = useInView<HTMLDivElement>(0.25);
  const [parallax, setParallax] = useState(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const el = ref.current;
        if (el) {
          const r = el.getBoundingClientRect();
          const vh = window.innerHeight || 1;
          const p = 1 - (r.top + r.height / 2) / (vh + r.height / 2);
          setParallax(Math.max(-1, Math.min(1, p)) * 22);
        }
        raf = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref]);

  const stats: Array<{ k: string; v: string; num?: number; prefix?: string; suffix?: string }> = [
    { k: "Setup", v: "< 1 week", prefix: "< ", num: 1, suffix: " week" },
    { k: "Markets", v: "11 jurisdictions", num: 11, suffix: " jurisdictions" },
    { k: "Formats", v: "Google · Meta · X" },
    { k: "Audit log", v: "Append-only" },
  ];
  return (
    <section
      id="demo"
      ref={ref}
      className={"qx-cta-cinema relative overflow-hidden" + (inView ? " is-in" : "")}
    >
      {/* Cinematic logo background */}
      <div
        aria-hidden
        className="qx-cta-bg pointer-events-none absolute inset-0"
        style={{
          backgroundImage: "url(/brand/qinix-logo-hero.webp)",
          transform: `translate3d(0, ${parallax * 0.4}px, 0) scale(1.04)`,
        }}
      />
      {/* Readability gradient — strong on the left, fading toward the logo */}
      <div aria-hidden className="qx-cta-scrim pointer-events-none absolute inset-0" />
      {/* Ambient reflected light shimmer */}
      <div
        aria-hidden
        className="qx-cta-shimmer pointer-events-none absolute inset-x-0 bottom-0"
        style={{ transform: `translate3d(0, ${parallax * -0.2}px, 0)` }}
      />

      <div className="relative py-24 sm:py-32 lg:py-40 px-6 sm:px-10 lg:pl-[max(56px,6vw)] lg:pr-10 mx-auto max-w-[1400px]">
        <div className="qx-cta-content max-w-[560px] lg:max-w-[50%]">

          <div className="qx-cta-eyebrow text-[11px] font-semibold uppercase tracking-[0.22em]">
            Book a working session
          </div>
          <h2 className="mt-4 font-display text-[34px] font-semibold leading-[1.04] text-white sm:text-[52px] lg:text-[58px]">
            See it work on your ad&nbsp;copy in 15&nbsp;minutes.
          </h2>
          <p className="mt-6 max-w-xl text-[15.5px] leading-relaxed sm:text-[17px]" style={{ color: "rgba(255,255,255,0.78)" }}>
            Bring a real ad. We'll show you the review collapse from days to
            minutes, live, on a 15-minute call with your team.
          </p>

          <div className="qx-cta-actions mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <a href="/contact" className="btn-primary qx-cta-primary">
              Request a demo <ArrowRight size={16} />
            </a>
            <a href="/contact" className="qx-cta-sales qx-cta-sales--dark">
              <span className="qx-cta-orb" aria-hidden />
              <span className="qx-cta-sheen" aria-hidden />
              <span className="relative">Talk to sales</span>
            </a>
          </div>

          <div
            className={"qx-cta-stats mt-12 grid grid-cols-2 gap-x-6 gap-y-6 pt-8 sm:grid-cols-4" + (inView ? " is-in" : "")}
            style={{ borderTop: "1px solid rgba(255,255,255,0.10)" }}
          >
            {stats.map((s, i) => (
              <div key={s.k} className="qx-cta-stat" style={{ ["--i" as never]: i }}>
                <div className="qx-cta-stat-k text-[10.5px] font-semibold uppercase tracking-[0.18em]">
                  {s.k}
                </div>
                <div className="qx-cta-stat-v mt-1.5 font-display text-[16px] font-semibold text-white sm:text-[18px]">
                  {typeof s.num === "number" ? (
                    <>
                      {s.prefix ?? ""}
                      <CountUp target={s.num} duration={1400} start={inView} />
                      {s.suffix ?? ""}
                    </>
                  ) : (
                    s.v
                  )}
                  <span className="qx-cta-stat-underline" aria-hidden />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 11. DARK FOOTER ---------- */

function Footer() {
  return (
    <footer
      style={{
        background: "linear-gradient(180deg, #202020 0%, #0A0A0A 100%)",
        color: "#fff",
      }}
    >
      <div className="container-qx pt-20">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2.6fr]">
          <div>
            <Wordmark className="text-[24px]" tone="white" />
            <p className="mt-4 max-w-sm text-[14px]" style={{ color: "rgba(255,255,255,0.65)" }}>
              Compliance review workflow platform for iGaming marketing teams.
              Serious technology for regulated operators.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER_COLUMNS.map((c) => (
              <div key={c.title}>
                <div
                  className="text-[10.5px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "#FBBF24" }}
                >
                  {c.title}
                </div>
                <ul className="mt-4 space-y-2.5">
                  {c.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className="text-[13.5px] transition-colors duration-200 hover:text-[#FBBF24]"
                        style={{ color: "#fff" }}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div
          className="mt-14 flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center"
          style={{ borderTop: "1px solid rgba(251,191,36,0.28)" }}
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px]" style={{ color: "rgba(255,255,255,0.55)" }}>
            <span>© {new Date().getFullYear()} QINIX. All rights reserved.</span>
            <a href="/privacy" className="transition-colors duration-200 hover:text-[#FBBF24]">Privacy</a>
            <a href="/terms" className="transition-colors duration-200 hover:text-[#FBBF24]">Terms</a>
            <a href="/privacy#data-processors" className="transition-colors duration-200 hover:text-[#FBBF24]">DPA</a>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-[0.18em]" style={{ color: "rgba(255,255,255,0.45)" }}>
              PART OF THE
            </div>
            <div
              className="mt-0.5 text-[13.5px] font-semibold uppercase tracking-[0.08em]"
              style={{ color: "#fff" }}
            >
              XINI<span style={{ color: "#20946E" }}>8</span> ECOSYSTEM
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}


/* ---------- Page ---------- */

function Home() {
  return (
    <div className="qinix-site min-h-screen" style={{ background: "#fff", color: "var(--ink)" }}>
      <Nav />
      <main>
        <Hero />
        <IntelligenceBand />
        <ProblemSection />

        <ProductExperienceSection />
        <WorkflowSection />
        <AttentionSection />
        <BenefitsSection />
        <TestimonialsSection />
        <FaqSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}

export default Home;
