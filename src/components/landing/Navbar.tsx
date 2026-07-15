import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useI18n } from "@/lib/i18n";
import { PUBLIC_NAV_ITEMS } from "@/constants/publicNavigation";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useI18n();

  return (
    <nav className="fixed left-0 right-0 top-0 z-50 border-b border-white/10 bg-[#0A0A0A]/95 text-white backdrop-blur-xl">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-9">
            <Link to="/" className="flex items-center" aria-label="QINIX home">
              <img src="/brand/qinix-logo-horizontal.png" alt="QINIX" className="h-10 w-[132px] object-contain object-center" />
            </Link>
            <div className="hidden items-center gap-6 lg:flex">
              {PUBLIC_NAV_ITEMS.map((item) => (
                <Link
                  key={item.key}
                  to={item.href}
                  className="text-sm font-medium text-white/70 transition-colors hover:text-[#FBBF24]"
                >
                  {t(`nav.${item.key}`)}
                </Link>
              ))}
            </div>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <LanguageSwitcher />
            <Button variant="ghost" className="h-11 text-white hover:text-[#FBBF24]" asChild>
              <Link to="/auth">{t("nav.login")}</Link>
            </Button>
            <Button variant="outline" className="h-11 border-[#FBBF24]/55 bg-white/[0.04] text-white hover:border-[#FBBF24] hover:bg-white/[0.08]" asChild>
              <Link to="/contact">{t("nav.demo")}</Link>
            </Button>
          </div>

          <button
            type="button"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            aria-expanded={isOpen}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/[0.04] transition-[background-color,border-color,box-shadow,transform] duration-200 hover:-translate-y-px hover:border-[#FBBF24]/70 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#FBBF24]/45 md:hidden"
            onClick={() => setIsOpen((current) => !current)}
          >
            {isOpen ? <X className="h-5 w-5 text-white" /> : <Menu className="h-5 w-5 text-white" />}
          </button>
        </div>

        <AnimatePresence>
          {isOpen ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden border-t border-white/10 md:hidden"
            >
              <div className="space-y-1 py-4">
                {PUBLIC_NAV_ITEMS.map((item) => (
                  <Link
                    key={item.key}
                    to={item.href}
                    onClick={() => setIsOpen(false)}
                    className="block rounded-lg px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/[0.06] hover:text-[#FBBF24]"
                  >
                    {t(`nav.${item.key}`)}
                  </Link>
                ))}
                <div className="flex items-center justify-between px-3 py-2">
                  <LanguageSwitcher />
                </div>
                <div className="grid gap-2 px-3 pt-2">
                  <Button variant="outline" className="w-full border-white/20 bg-transparent text-white" asChild>
                    <Link to="/auth" onClick={() => setIsOpen(false)}>{t("nav.login")}</Link>
                  </Button>
                  <Button variant="outline" className="w-full border-[#FBBF24]/55 bg-white/[0.04] text-white hover:border-[#FBBF24] hover:bg-white/[0.08]" asChild>
                    <Link to="/contact" onClick={() => setIsOpen(false)}>{t("nav.demo")}</Link>
                  </Button>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </nav>
  );
};

export default Navbar;
