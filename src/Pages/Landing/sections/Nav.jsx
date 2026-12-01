import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { HORIZONTAL_LOGO_LIGHT, BRAND_ICON } from "../constants";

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
    // At the top of the page the bar is transparent and lets clicks through
    // its empty space (pointer-events-none), so nothing visible underneath is
    // blocked. Once scrolled it becomes frosted white, so the dark green logo
    // and buttons stay readable over the green sections; what's under it is
    // then hidden anyway, so the whole bar catches clicks.
    <header
      className={`w-full sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? "bg-white/80 backdrop-blur-md border-b border-white/60 shadow-sm"
          : "pointer-events-none"
      }`}
    >
      <div className={`max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between transition-all duration-300 ${scrolled ? "pt-3 pb-2" : "pt-7 pb-3"}`}>
        {/* Phones: the tree icon alone, so both buttons fit at a proper
            tap size (at least 2.75rem tall) beside it. From sm up: the full
            TRUVARA wordmark. */}
        <img
          src={BRAND_ICON}
          alt="Truvara"
          className={`sm:hidden pointer-events-auto w-auto transition-all duration-300 ${scrolled ? "h-9" : "h-11"}`}
        />
        <img
          src={HORIZONTAL_LOGO_LIGHT}
          alt="Truvara"
          className={`hidden sm:block pointer-events-auto w-auto transition-all duration-300 ${scrolled ? "h-9" : "h-12"}`}
        />
        <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
          <Link
            to="/login"
            className="flex items-center min-h-11 sm:min-h-0 text-sm font-semibold text-brand-700 bg-white/90 backdrop-blur border-2 border-brand-600 shadow-sm hover:bg-brand-50 hover:-translate-y-0.5 transition-all px-3.5 sm:px-4 py-1.5 rounded-lg whitespace-nowrap"
          >
            Sign In
          </Link>
          {/* Same text size as on desktop; on phones the arrow is dropped
              to keep the row within the screen. */}
          <Link
            to="/register"
            className="group flex items-center gap-1.5 min-h-11 sm:min-h-0 whitespace-nowrap text-sm font-semibold bg-brand-600 text-white px-3.5 sm:px-4 py-2 rounded-lg ring-1 ring-gold-400/60 shadow-md shadow-brand-900/20 hover:bg-brand-500 hover:ring-gold-300 hover:-translate-y-0.5 transition-all"
          >
            Set up your business
            <ArrowRight className="hidden sm:block w-4 h-4 text-gold-300 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
