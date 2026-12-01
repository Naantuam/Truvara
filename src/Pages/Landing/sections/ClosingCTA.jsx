import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Section } from "../components/LandingPrimitives";
import GoldVinePattern from "../components/GoldVinePattern";

export default function ClosingCTA() {
  return (
    <Section className="text-center overflow-hidden">
      <div className="relative">
        <GoldVinePattern
          className="hidden lg:block absolute left-1/2 -translate-x-[13.75rem] top-1/2 -translate-y-1/2 w-40 h-auto text-gold-500/35 pointer-events-none"
        />
        <GoldVinePattern
          flip
          className="hidden lg:block absolute left-1/2 translate-x-[11.25rem] top-1/2 -translate-y-1/2 w-40 h-auto text-gold-500/35 pointer-events-none"
        />
        {/* One sentence per line, given the full width, instead of one
            paragraph squeezed into a narrow column. */}
        <h2 className="relative text-3xl sm:text-5xl lg:text-6xl font-extrabold text-black mb-8 max-w-5xl mx-auto leading-tight tracking-tight">
          <span className="block text-balance">Truvara shouldn't only help a business run.</span>
          <span className="block text-balance mt-3 sm:mt-4 text-brand-500">It should help a business get ready to run well.</span>
        </h2>
        <p className="relative text-sm sm:text-base font-semibold uppercase tracking-wider text-gold-700">
          Are you a business owner?
        </p>
        <Link
          to="/register"
          className="relative group inline-flex items-center gap-2 mt-2 min-h-11 py-2 text-lg sm:text-xl font-bold text-brand-600 underline decoration-2 underline-offset-4 decoration-gold-400/80 hover:decoration-gold-400 transition-colors"
        >
          Set up your business on Truvara
          <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </Section>
  );
}
