import { Link } from "react-router-dom";
import { FOOTER_COLUMNS } from "@/constants/publicNavigation";


const Footer = () => (
  <footer className="bg-[linear-gradient(180deg,#202020_0%,#0A0A0A_100%)] text-white">
    <div className="container mx-auto px-4 pb-8 pt-16 sm:px-6 lg:px-8 lg:pt-20">
      <div className="grid gap-10 lg:grid-cols-[1.3fr_2.7fr]">
        <div>
          <Link to="/" className="inline-flex items-center" aria-label="QINIX home">
            <img src="/brand/qinix-logo-horizontal.png" alt="QINIX" className="h-14 w-[180px] object-contain" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            Compliance review workflow platform for iGaming marketing teams. Serious technology for regulated operators.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FBBF24]">
                {column.title}
              </h2>
              <ul className="mt-4 space-y-3">
                {column.links.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className="text-sm text-white transition-colors hover:text-[#FBBF24]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-[#FBBF24]/35 pt-8 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/55">
          <span>© {new Date().getFullYear()} QINIX. All rights reserved.</span>
          <Link to="/privacy" className="transition-colors hover:text-[#FBBF24]">Privacy</Link>
          <Link to="/terms" className="transition-colors hover:text-[#FBBF24]">Terms</Link>
          <Link to="/privacy#data-processors" className="transition-colors hover:text-[#FBBF24]">DPA</Link>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-[10px] uppercase tracking-[0.18em] text-white/45">PART OF THE</div>
          <div className="mt-0.5 text-sm font-semibold uppercase tracking-[0.08em] text-white">
            XINI<span className="text-[#20946E]">8</span> ECOSYSTEM
          </div>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
