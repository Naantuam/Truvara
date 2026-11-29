import { Section } from "../components/LandingPrimitives";
import GoldVinePattern from "../components/GoldVinePattern";

// Each of these is a real, verified mechanism already built into Truvara
// (not marketing copy) -- maker-checker approval, server-side permission
// enforcement, an immutable audit trail and per-company tenant isolation
// are all things reviewed directly in the codebase, not claims invented for
// this page. Plain text, no icon/box per item (Emily, 2026-10-29: "remove
// this boxes and arrange the text") -- the Bujeti reference wasn't meant to
// be copied directly, just the idea of plain text stacked on its own.
const TRUST_POINTS = [
  {
    title: "No one approves their own entry",
    desc: "Whoever records a decision or a transaction can't be the one who approves it enforced by the system, not a house rule.",
  },
  {
    title: "Nothing is hidden, only restricted",
    desc: "Permissions are checked on the server for every action, not just hidden buttons in the interface. What a role can't do, it genuinely can't do.",
  },
  {
    title: "A full history of every change",
    desc: "Every decision, approval, edit and transaction is logged with who did it and when nothing is silently overwritten.",
  },
  {
    title: "Your company's data stays yours",
    desc: "Each business's records live in their own isolated space. Managing more than one company never mixes their data together.",
  },
];

// Real photo (Emily's own, a silhouetted sunset -- not AI-generated), used as
// a full-width hero band roughly half the viewport tall (Emily, 2026-10-30:
// "the heading takes about half the full screen view", matching the Bujeti
// reference's proportions) with the trust points sitting below it, outside
// the image entirely (the reference's second screenshot: "items are under
// the heading with the globe image above").
//
// This isn't dropped in as a plain photo with a dark scrim -- it's blended
// with a brand-green gradient overlay (Emily: "blend the image into the
// background with an overlay") so the warm sunset tones read as part of
// Truvara's own palette rather than a generic stock photo.
//
// Always the dark design now (Emily, 2026-11-22: the landing page is light
// only, but this section keeps its dark look), with the green lifted from
// brand-900 to brand-500/600 so it sits with the rest of the page rather
// than reading near-black. One screen tall: photo band on top, trust points
// below.
export default function TrustSecurity() {
  return (
    <div className="relative md:min-h-svh flex flex-col bg-gradient-to-b from-brand-500 to-brand-600 text-white">
      {/* Top padding keeps the heading clear of the section above and of the
          sticky nav, which floats over this photo while scrolling. */}
      <div className="relative w-full min-h-[50svh] pt-28 sm:pt-36 flex items-end overflow-hidden">
        <img
          src="/assets/trust-hero-sunset.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-brand-500/50 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-500 via-brand-500/15 to-transparent" />

        <div className="relative w-full max-w-6xl mx-auto px-4 sm:px-6 pb-8 sm:pb-12">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-300 mb-3">Built to earn your trust</p>
          <h2 className="text-4xl sm:text-6xl font-bold max-w-2xl text-balance">
            Not just promises things the system actually enforces.
          </h2>
        </div>
      </div>

      {/* Two columns, two rows with a divider between them (Bujeti stats
          reference). */}
      <Section className="min-h-0! flex-1 pt-0 pb-12 sm:pb-16 overflow-hidden">
        <div className="relative border-t border-white/20">
          <GoldVinePattern
            className="hidden lg:block absolute -right-6 top-6 w-36 h-auto text-gold-300/30 pointer-events-none"
          />
          {[TRUST_POINTS.slice(0, 2), TRUST_POINTS.slice(2, 4)].map((row, r) => (
            <div
              key={r}
              className={`grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-8 py-8 sm:py-10 ${r === 0 ? "border-b border-white/20" : ""}`}
            >
              {row.map((t) => (
                <div key={t.title}>
                  <h3 className="font-extrabold mb-2 text-xl sm:text-2xl text-balance">{t.title}</h3>
                  <p className="text-base font-medium text-white/85 leading-relaxed">{t.desc}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
