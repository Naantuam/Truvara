import { createElement } from "react";
import { Link } from "react-router-dom";

// Phones: no box -- just the small icon, the amount and its label, so two
// sit side by side cleanly. From sm up: the boxed card.
export default function StatCard({ icon, iconColor, iconBg, value, label, href }) {
  const content = (
    <div className="flex items-start gap-2.5 sm:flex-col sm:gap-4 w-full h-full sm:bg-white sm:dark:bg-gray-900 sm:rounded-xl sm:border sm:border-gray-200 sm:dark:border-gray-800 sm:shadow-sm py-1 sm:p-4">
      <div className={`w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 rounded-full flex items-center justify-center ${iconBg}`}>
        {createElement(icon, { className: `w-4 h-4 sm:w-5 sm:h-5 ${iconColor}` })}
      </div>
      <div className="min-w-0">
        <p className="text-base sm:text-2xl font-bold text-gray-900 dark:text-gray-100 leading-tight break-words">{value}</p>
        {/* Label as a small gold italic caption under the amount. */}
        <p className="text-[0.6875rem] sm:text-xs italic font-medium tracking-wide text-gold-700 dark:text-gold-400 mt-0.5 sm:mt-1">{label}</p>
      </div>
    </div>
  );

  if (!href) return content;

  return (
    <Link to={href} className="block sm:hover:shadow-md transition-shadow rounded-xl">
      {content}
    </Link>
  );
}
