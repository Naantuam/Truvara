import React from "react";
import AuthBrandPanel from "./AuthBrandPanel";

const AuthLayout = ({ children, brandMessage }) => {
  return (
    <div className="min-h-dvh w-full flex font-sans">
      <AuthBrandPanel message={brandMessage} />

      <div className="w-full md:w-1/2 lg:w-3/5 min-h-dvh flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-gold-400 via-gold-500 to-gold-700 px-4 py-3 sm:p-8">
        {/* Decorative depth -- soft accent blobs, not literal shapes */}
        <div className="absolute -top-16 -right-16 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-brand-900/20 rounded-full blur-3xl" />

        {/* Phones: the logo as a large, faint watermark behind the form,
            instead of a small logo above the heading that was hard to make
            out. Wider screens show it in the brand panel on the left. */}
        <img
          src="/assets/truvara-logo-vertical-light.png"
          alt=""
          aria-hidden="true"
          className="md:hidden absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] max-w-sm h-auto opacity-[0.12] mix-blend-multiply pointer-events-none select-none"
        />

        <div className="relative z-10 w-full flex items-center justify-center">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
