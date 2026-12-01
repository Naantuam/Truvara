import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

const AUDIENCES = [
  {
    stage: "Stage 01 • Early Stage & Pre-Seed",
    label: "Founders",
    desc: "Starting out and need decisions, finances, and operational milestones organised from day one not retrofitted when investors or auditors ask.",
    highlights: [
      "Clean day-one inception ledger",
      "Documented founder resolutions",
      "CAC & investor audit readiness",
    ],
    photo: "/assets/audiences/founders.jpg",
  },
  {
    stage: "Stage 02 • 10 to 50 Team Members",
    label: "Small & growing businesses",
    desc: "Outgrown chaotic spreadsheets and lost WhatsApp threads, but not ready for slow, bureaucratic, foreign enterprise software.",
    highlights: [
      "Replaces scattered WhatsApp approvals",
      "Clear ownership on every workflow",
      "Automatic statutory filing deadlines",
    ],
    photo: "/assets/audiences/growing-business.jpg",
  },
  {
    stage: "Stage 03 • Mature Corporate Operations",
    label: "Established companies",
    desc: "Already running well, but looking for an immutable record of who decided what, who approved it, and when.",
    highlights: [
      "Mandatory Maker-Checker signatories",
      "Cryptographic SHA-256 audit trails",
      "Full board governance compliance",
    ],
    photo: "/assets/audiences/established.jpg",
  },
  {
    stage: "Stage 04 • Multi-Entity Conglomerates",
    label: "Multi-business owners",
    desc: "Running more than one company, needing each company's ledgers, governance, and teams kept strictly isolated.",
    highlights: [
      "100% database tenant isolation",
      "Zero cross-company data leakage",
      "Unified group view for principals",
    ],
    photo: "/assets/audiences/multi-business.jpg",
  },
];

const COUNT = AUDIENCES.length;
const SLIDE_MS = 6500;

// One screen tall, always dark green (the landing page is otherwise light).
// A carousel that runs on its own instead of hijacking page scroll: each
// stage shows for SLIDE_MS, its bar at the bottom filling as it goes, then
// the next fades in. Swipe on phones, arrows or the bars anywhere. It pauses
// while hovered, while a finger is down, and while scrolled out of view, and
// does not auto-advance at all for people who ask for reduced motion.
//
// The illustrated characters are gone for now (Emily, 2026-11-22); the photo
// fills the slide and one green overlay runs across all of it, so the text
// sits on the photo rather than beside it.
export default function WhoItServes() {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [inView, setInView] = useState(false);
  const sectionRef = useRef(null);
  const touchStartX = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (i) => setIndex(((i % COUNT) + COUNT) % COUNT);
  const autoplay = !reduceMotion;
  const paused = hovered || touching || !inView;

  const onTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    setTouching(true);
  };
  const onTouchEnd = (e) => {
    setTouching(false);
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Who it serves"
      className="relative w-full md:min-h-svh flex flex-col overflow-hidden bg-brand-600 text-white select-none"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => setTouching(false)}
    >
      <style>{`
        @keyframes wis-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes wis-zoom { from { transform: scale(1.02); } to { transform: scale(1.12); } }
      `}</style>

      {/* Photos: every slide's photo is mounted and cross-faded, so switching
          never flashes an empty frame while an image loads. The active one
          drifts in slowly. */}
      {AUDIENCES.map((slide, i) => (
        <img
          key={slide.label}
          src={slide.photo}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
          style={
            i === index && !reduceMotion
              ? { animation: `wis-zoom ${SLIDE_MS + 1000}ms ease-out forwards` }
              : undefined
          }
        />
      ))}

      {/* One overlay over the whole slide: heavier where the text sits
          (left on wide screens, bottom on phones), lighter elsewhere, never
          clear -- text and photo read as one picture. */}
      <div className="absolute inset-0 bg-gradient-to-t from-brand-600 via-brand-600/80 to-brand-500/45 sm:bg-gradient-to-r sm:from-brand-600/95 sm:via-brand-500/75 sm:to-brand-500/35" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-brand-600/80 to-transparent" />

      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 flex flex-col pt-16 sm:pt-20 pb-8 sm:pb-10">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-300 mb-3">Who it serves</p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
            Built for businesses at every stage.
          </h2>
        </div>

        {/* Every slide sits in the same grid cell, so the area is always as
            tall as the longest slide: the height never jumps between slides
            and the bars below stay put. Only the active one is visible. */}
        <div className="flex-1 grid items-start md:items-center pt-8 pb-6 md:py-6" aria-live="polite">
          {AUDIENCES.map((a, i) => {
            const active = i === index;
            return (
              <div
                key={a.label}
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${COUNT}: ${a.label}`}
                aria-hidden={!active}
                className={`col-start-1 row-start-1 max-w-xl transition-all duration-500 ease-out ${
                  active
                    ? "opacity-100 translate-y-0"
                    : `opacity-0 pointer-events-none ${reduceMotion ? "" : "translate-y-6"}`
                }`}
              >
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-700/70 border border-gold-400/50 text-gold-300 text-xs font-bold tracking-wide uppercase mb-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-400" />
                  {a.stage}
                </div>
                <h3 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-4">{a.label}</h3>
                <p className="text-base sm:text-lg font-medium text-white/90 leading-relaxed mb-6">{a.desc}</p>
                <ul className="space-y-2">
                  {a.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm sm:text-base font-semibold">
                      <span className="w-5 h-5 rounded-full bg-gold-400/25 text-gold-300 flex items-center justify-center flex-shrink-0 text-[0.6875rem] font-black">
                        ✓
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Stage bars: each fills over SLIDE_MS and moves to the next stage
            when full. Tapping one jumps there. */}
        <div className="flex items-end gap-3 sm:gap-4">
          <div className="flex-1 grid grid-cols-4 gap-2 sm:gap-4">
            {AUDIENCES.map((slide, i) => (
              <button
                key={slide.label}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show ${slide.label}`}
                aria-current={i === index}
                className="group text-left min-h-11 flex flex-col justify-center py-2"
              >
                <span className="block h-1 rounded-full bg-white/25 overflow-hidden">
                  <span
                    key={i === index ? `active-${index}` : slide.label}
                    className="block h-full bg-gold-400 origin-left"
                    style={
                      i === index && autoplay
                        ? {
                            animation: `wis-progress ${SLIDE_MS}ms linear forwards`,
                            animationPlayState: paused ? "paused" : "running",
                          }
                        : { transform: `scaleX(${i < index || (i === index && !autoplay) ? 1 : 0})` }
                    }
                    onAnimationEnd={i === index ? () => go(index + 1) : undefined}
                  />
                </span>
                <span
                  className={`hidden sm:block mt-2 text-xs font-semibold truncate transition-colors ${
                    i === index ? "text-white" : "text-white/55 group-hover:text-white/85"
                  }`}
                >
                  {slide.label}
                </span>
              </button>
            ))}
          </div>
          <div className="hidden sm:flex items-center gap-2 pb-1">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous"
              className="w-9 h-9 rounded-full border border-white/30 hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next"
              className="w-9 h-9 rounded-full border border-white/30 hover:bg-white/15 flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
