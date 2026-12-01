import React, { useState } from "react";
import { AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sparkles,
  Smartphone,
  Monitor,
} from "lucide-react";
import { MotionDiv } from "./LandingPrimitives";

// Company colours: the band is brand green, darkest in the middle where the
// images' own dark backgrounds sit, so their faded edges meet a matching
// dark green, and brighter toward the outside to sit with the rest of the
// page. A gold glow per view echoes the gold in the logo.
const BRAND_BASE =
  "radial-gradient(ellipse 60% 70% at 50% 50%, var(--color-brand-700) 35%, var(--color-brand-600) 65%, var(--color-brand-500) 100%)";

const MOCKUP_IMAGES = {
  both: {
    src: "/assets/hero-product-mockup.jpg",
    alt: "Truvara Enterprise Management System - Desktop and Mobile App Mockup Preview",
    title: "Desktop & Mobile Suite",
    subtitle: "Unified governance, financial control, and maker-checker workflows across web and mobile",
    mobileWidth: "w-[150%]",
    // Gold glow placed where each image has its own warm light.
    backdrop: `radial-gradient(ellipse 45% 60% at 10% 12%, rgba(208,172,105,0.45), transparent 70%), ${BRAND_BASE}`,
  },
  desktop: {
    src: "/assets/hero-desktop-mockup.jpg",
    alt: "Truvara Enterprise Management System - Desktop Dashboard Showcase",
    title: "Executive Web Dashboard",
    subtitle: "High-level KPI oversight, board resolutions, and real-time statutory compliance ledger",
    mobileWidth: "w-[140%]",
    backdrop: `radial-gradient(ellipse 45% 60% at 8% 88%, rgba(208,172,105,0.45), transparent 70%), ${BRAND_BASE}`,
  },
  mobile: {
    src: "/assets/hero-mobile-mockup.jpg",
    alt: "Truvara Enterprise Management System - Mobile App Showcase",
    title: "Executive Mobile Companion",
    subtitle: "Instant maker-checker sign-offs, disbursement authorizations, and real-time operational alerts",
    mobileWidth: "w-[175%]",
    backdrop: `radial-gradient(ellipse 40% 55% at 88% 15%, rgba(208,172,105,0.3), transparent 70%), ${BRAND_BASE}`,
  },
};

// Fades all four edges of the image to transparent so it melts into the band.
const EDGE_FADE = {
  maskImage:
    "linear-gradient(to right, transparent, #000 16%, #000 84%, transparent), linear-gradient(to bottom, transparent, #000 16%, #000 84%, transparent)",
  maskComposite: "intersect",
  WebkitMaskImage:
    "linear-gradient(to right, transparent, #000 16%, #000 84%, transparent), linear-gradient(to bottom, transparent, #000 16%, #000 84%, transparent)",
  WebkitMaskComposite: "source-in",
};

export default function HeroProductPreview() {
  const [viewMode, setViewMode] = useState("both"); // "both", "desktop", "mobile"
  const prefersReducedMotion = useReducedMotion();
  const switchTransition = {
    duration: prefersReducedMotion ? 0 : 0.45,
    ease: [0.4, 0, 0.2, 1],
  };

  const activeMockup = MOCKUP_IMAGES[viewMode] || MOCKUP_IMAGES.both;

  // Its own full-screen band, directly under the hero (Emily, 2026-11-22:
  // "the image beneath should also take full screen on mobile"). The view
  // switcher and caption sit on the band itself, over the image, instead of
  // floating separately above it on the white page.
  return (
    <section className="relative w-full h-svh min-h-[30rem] flex flex-col overflow-hidden bg-brand-600 text-white">
      <style>{`
        @keyframes hero-float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-0.75rem) rotate(-0.6deg); }
        }
        @keyframes hero-glow {
          0%, 100% { opacity: 0.85; }
          50% { opacity: 1; }
        }
        .hero-float { animation: hero-float 6s ease-in-out infinite; }
        .hero-glow { animation: hero-glow 5s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .hero-float, .hero-glow { animation: none; }
        }
      `}</style>
      {Object.entries(MOCKUP_IMAGES).map(([mode, m]) => (
        <div
          key={mode}
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ${viewMode === mode ? "opacity-100 hero-glow" : "opacity-0"}`}
          style={{ background: m.backdrop }}
        />
      ))}

      <div className="relative z-10 flex justify-center px-4 pt-24 sm:pt-20 pb-1 flex-shrink-0">
        <div className="flex w-full sm:w-auto sm:inline-flex items-center p-1 rounded-xl bg-black/30 backdrop-blur-md border border-white/20 shadow-lg text-xs font-medium">
          <button
            type="button"
            onClick={() => setViewMode("both")}
            aria-pressed={viewMode === "both"}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 min-h-11 sm:min-h-0 text-sm sm:text-xs px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg whitespace-nowrap transition-all ${
              viewMode === "both"
                ? "bg-gold-400 text-brand-800 shadow-sm font-semibold"
                : "text-white/80 hover:text-white"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> <span className="sm:hidden">Both</span><span className="hidden sm:inline">Desktop + Mobile</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("desktop")}
            aria-pressed={viewMode === "desktop"}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 min-h-11 sm:min-h-0 text-sm sm:text-xs px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg whitespace-nowrap transition-all ${
              viewMode === "desktop"
                ? "bg-gold-400 text-brand-800 shadow-sm font-semibold"
                : "text-white/80 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewMode("mobile")}
            aria-pressed={viewMode === "mobile"}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 min-h-11 sm:min-h-0 text-sm sm:text-xs px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg whitespace-nowrap transition-all ${
              viewMode === "mobile"
                ? "bg-gold-400 text-brand-800 shadow-sm font-semibold"
                : "text-white/80 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile
          </button>
        </div>
      </div>

      {/* Image area takes whatever height is left between the switcher and
          the caption, so all three always fit in one screen.
          Phones: the image is drawn wider than the screen (mobileWidth) and
          centred, so the devices are big enough to read while staying whole
          -- only empty background is trimmed off the sides.
          Wider screens: drawn a little taller than the area (122%); the
          image's top and bottom are empty background that fades out under
          the switcher and caption, so the devices themselves come out larger.
          The devices float gently (hero-float) for a sense of motion. */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center sm:px-6">
        <AnimatePresence mode="wait">
          <MotionDiv
            key={viewMode}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.97 }}
            transition={switchTransition}
            className="h-full w-full flex items-center justify-center"
          >
            <img
              src={activeMockup.src}
              alt={activeMockup.alt}
              loading="eager"
              className={`hero-float block flex-shrink-0 max-w-none h-auto ${activeMockup.mobileWidth} sm:w-auto sm:max-w-none sm:h-[122%]`}
              style={EDGE_FADE}
            />
          </MotionDiv>
        </AnimatePresence>
      </div>

      <p className="relative z-10 flex-shrink-0 px-6 pt-1 pb-4 sm:pb-8 text-xs sm:text-sm text-white/85 text-center max-w-lg mx-auto">
        {activeMockup.subtitle}
      </p>
    </section>
  );
}
