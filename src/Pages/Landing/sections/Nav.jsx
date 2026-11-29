import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { HORIZONTAL_LOGO_LIGHT } from "../constants";

// Fully transparent (no bg/border) so it blends straight into whatever
// section is scrolled underneath it. Still sticky, and still shrinks a little
// once scrolled past the hero. The landing page is light only, so no theme
// toggle here.
export default function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    // The bar itself lets clicks through (pointer-events-none) so the empty
    // space between the logo and the buttons never blocks what is scrolled
    // underneath; only the logo and the two buttons catch clicks.
    <header className="w-full sticky top-0 z-40 pointer-events-none">
      <div className={`max-w-6xl mx-auto px-4 sm:px-6 flex items-end justify-between transition-all duration-300 ${scrolled ? "pt-3 pb-2" : "pt-7 pb-3"}`}>
        <img
          src={HORIZONTAL_LOGO_LIGHT}
          alt="Truvara"
          className={`pointer-events-auto w-auto transition-all duration-300 ${scrolled ? "h-7 sm:h-9" : "h-8 sm:h-12"}`}
        />
        <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
          <Link
            to="/login"
            className="text-xs sm:text-sm font-semibold text-brand-700 bg-white/90 backdrop-blur border-2 border-brand-600 shadow-sm hover:bg-brand-50 hover:-translate-y-0.5 transition-all px-2.5 sm:px-4 py-1.5 rounded-lg whitespace-nowrap"
          >
            Sign In
          </Link>
          {/* Shown on phones too, made compact (smaller text, padding and
              arrow) so it fits beside Sign In and the logo. */}
          <Link
            to="/register"
            className="group flex items-center gap-1 sm:gap-1.5 whitespace-nowrap text-xs sm:text-sm font-semibold bg-brand-600 text-white px-2.5 sm:px-4 py-2 rounded-lg ring-1 ring-gold-400/60 shadow-md shadow-brand-900/20 hover:bg-brand-500 hover:ring-gold-300 hover:-translate-y-0.5 transition-all"
          >
            Set up your business
            <ArrowRight className="hidden min-[25rem]:block w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-300 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
