import { useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Squares2X2Icon } from '@heroicons/react/24/solid';
import { FileText, CheckSquare, Users, ListChecks, DollarSign, BarChart3, Settings as SettingsIcon, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { hasModuleAccess } from '../moduleAccess';
import { getCurrencyIcon } from '../currencyHelpers';
import useCachedResource from '../useCachedResource';
import { PENDING_COUNTS_CACHE_KEY, fetchPendingCounts } from '../dashboardHelpers';

function classNames(...classes) {
    return classes.filter(Boolean).join(' ')
}

const NAV_GROUPS = [
    {
        section: null,
        items: [
            { name: 'Dashboard', href: '/dashboard', icon: Squares2X2Icon, app: 'dashboard' },
        ],
    },
    {
        section: 'Governance',
        items: [
            { name: 'Decisions', href: '/decisions', icon: FileText, app: 'decisions' },
            // countKey pulls from /dashboard/pending-counts -- "something was
            // created but isn't approved yet" lives on Approvals/Transactions
            // specifically, since those are the only two modules with an
            // actual approval step (Decisions/Actions/Responsibilities don't).
            { name: 'Approvals', href: '/approvals', icon: CheckSquare, app: 'approvals', countKey: 'decisionsPendingApproval' },
        ],
    },
    {
        section: 'Operations',
        items: [
            { name: 'Responsibilities', href: '/responsibilities', icon: Users, app: 'responsibilities' },
            { name: 'Actions', href: '/actions', icon: ListChecks, app: 'actions' },
        ],
    },
    {
        section: 'Finance',
        items: [
            { name: 'Transactions', href: '/expenses', icon: DollarSign, app: 'expenses', countKey: 'transactionsPendingApproval' },
        ],
    },
    {
        section: null,
        items: [
            { name: 'Reports', href: '/reports', icon: BarChart3, app: 'reports' },
            { name: 'Settings', href: '/settings', icon: SettingsIcon, app: 'settings' },
        ],
    },
];

export default function Sidebar({ sidebarOpen, setSidebarOpen, user }) {
    const location = useLocation();
    const { data: pendingCounts, refresh: refreshPendingCounts } = useCachedResource(PENDING_COUNTS_CACHE_KEY, fetchPendingCounts);

    // Cheap COUNT(*) query, so refreshing on every navigation (not just once
    // per session) is fine -- keeps badges reasonably current after
    // approving/rejecting something on whatever page you were just on.
    useEffect(() => {
        refreshPendingCounts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.pathname]);

    // Superuser fallback kept only for the AUTH_DISABLED test-user path
    // (see Layout.jsx TEST_USER); real users are gated purely by
    // hasModuleAccess, since the Owner role's seed already grants every
    // permission -- no separate admin bypass is needed for it.
    const isTestSuperuser = Boolean(user && !user.permissions && (user.superuser || user.is_superuser || user.is_staff));

    const allowedGroups = NAV_GROUPS
        .map(group => ({
            ...group,
            items: group.items.filter(item => isTestSuperuser || hasModuleAccess(user, item.app)),
        }))
        .filter(group => group.items.length > 0);

    return (
        <div className="flex relative font-sans">
            <div
                className={`fixed top-0 left-0 h-dvh w-60 lg:w-64 bg-white dark:bg-gray-900 transform transition-transform duration-300 ease-in-out shadow-md z-50 flex flex-col ${sidebarOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                {/* Container for content with internal padding */}
                {/* The links stack from the top with a fixed gap between
                    groups; a short screen scrolls. (They used to spread out
                    to fill the height, which left big gaps when someone only
                    has access to a few pages.) Desktop rows are a little tighter
                    so the whole menu fits a laptop window; if a window is
                    shorter still, it scrolls without showing a scrollbar. */}
                <div className="px-4 pt-4 sm:pt-5 pb-4 sm:pb-5 h-full overflow-y-auto overscroll-contain relative flex flex-col [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

                    {/* Header: the compact horizontal logo with the collapse button
                        beside it on the same row (the light/dark switch now
                        lives in the Topbar). */}
                    <div className="flex items-center justify-between gap-2 pb-8 md:pb-7 flex-shrink-0">
                        {/* Light and dark versions swap with the page's dark mode
                            itself, so the Topbar's switch updates them instantly. */}
                        <img src="/assets/truvara-logo-horizontal-compact.png" alt="Truvara" className="h-8 w-auto dark:hidden" />
                        <img src="/assets/truvara-logo-horizontal-compact-dark.png" alt="Truvara" className="h-8 w-auto hidden dark:block" />
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="w-9 h-9 flex items-center justify-center rounded-lg border border-transparent text-black hover:bg-brand-50 hover:text-brand-700 dark:border-gold-500/40 dark:bg-gold-500/10 dark:text-gold-200 dark:shadow-sm dark:hover:bg-brand-500 dark:hover:border-brand-500 dark:hover:text-gold-300 active:scale-95 transition"
                            title="Hide menu"
                            aria-label="Hide menu"
                        >
                            <PanelLeftClose className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Navigation links */}
                    <nav className="flex flex-col gap-5 md:gap-3">
                        {allowedGroups.map((group, index) => (
                            <div key={group.section || `root-${index}`} className="space-y-2">
                                {group.section && (
                                    <p className="px-3 text-[0.6875rem] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                                        {group.section}
                                    </p>
                                )}
                                {group.items.map((item) => {
                                    const isActive = location.pathname.startsWith(item.href);
                                    const Icon = item.app === 'expenses' ? getCurrencyIcon(user?.company_currency) : item.icon;
                                    const count = item.countKey ? pendingCounts?.[item.countKey] : null;
                                    return (
                                        <Link
                                            key={item.name}
                                            to={item.href}
                                            className={classNames(
                                                isActive
                                                    ? "bg-brand-600 text-white shadow-sm"
                                                    : "text-gray-800 hover:bg-gold-50 hover:text-brand-700 dark:text-gray-200 dark:hover:bg-gold-500/10 dark:hover:text-gold-200",
                                                "group flex items-center gap-3 px-3 py-2.5 md:py-2 text-sm sm:text-[0.9375rem] font-bold rounded-lg transition-all duration-200"
                                            )}
                                        >
                                            <Icon
                                                className={classNames(
                                                    // Coloured icons: green, turning gold with a soft glow (and a
                                                    // touch bigger) on hover. Dark mode: gold, brightening.
                                                    isActive ? "text-white" : "text-brand-400 group-hover:text-gold-600 dark:text-gold-400 dark:group-hover:text-gold-200 group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(195,156,85,0.6)] dark:group-hover:drop-shadow-[0_0_8px_rgba(234,211,159,0.7)] transition-all duration-200",
                                                    "h-5 w-5 sm:h-[1.375rem] sm:w-[1.375rem] flex-shrink-0"
                                                )}
                                            />
                                            <span className="flex-1">{item.name}</span>
                                            {!!count && (
                                                <span
                                                    className={classNames(
                                                        isActive ? "bg-white/20 text-white" : "bg-gold-500 text-gray-900",
                                                        "text-[11px] font-bold leading-none px-1.5 py-1 rounded-full min-w-[1.25rem] text-center"
                                                    )}
                                                >
                                                    {count > 99 ? "99+" : count}
                                                </span>
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>
                </div>
            </div>

            {/* Collapsed rail (tablet and desktop): when the menu is hidden,
                a narrow strip keeps every page reachable as an icon, with
                its name on hover, the same pending-count dots, and the button
                to bring the full menu back at the top (the logo moves to the
                Topbar while the menu is collapsed). Phones hide the
                menu completely instead and reopen it from the Topbar. */}
            {!sidebarOpen && (
                <div className="hidden md:flex fixed top-0 left-0 z-40 h-dvh w-16 flex-col items-center bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 shadow-sm py-4">
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="mb-4 w-10 h-10 flex items-center justify-center rounded-lg border border-transparent text-black hover:bg-brand-50 hover:text-brand-700 dark:border-gold-500/40 dark:bg-gold-500/10 dark:text-gold-200 dark:shadow-sm dark:hover:bg-brand-500 dark:hover:border-brand-500 dark:hover:text-gold-300 transition"
                        title="Show menu"
                        aria-label="Show menu"
                    >
                        <PanelLeftOpen className="h-5 w-5" />
                    </button>
                    <nav className="flex-1 w-full flex flex-col items-center overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {allowedGroups.map((group, index) => (
                            <div key={group.section || `rail-${index}`} className="w-full flex flex-col items-center gap-1">
                                {index > 0 && <span className="w-6 h-px bg-gray-200 dark:bg-gray-700 my-2" aria-hidden="true" />}
                                {group.items.map((item) => {
                                    const isActive = location.pathname.startsWith(item.href);
                                    const Icon = item.app === 'expenses' ? getCurrencyIcon(user?.company_currency) : item.icon;
                                    const count = item.countKey ? pendingCounts?.[item.countKey] : null;
                                    return (
                                        <Link
                                            key={item.name}
                                            to={item.href}
                                            title={item.name}
                                            aria-label={item.name}
                                            className={classNames(
                                                isActive
                                                    ? "bg-brand-600 text-white shadow-sm"
                                                    : "text-brand-400 dark:text-gold-400 hover:bg-gold-50 hover:text-gold-600 dark:hover:bg-gold-500/10 dark:hover:text-gold-200",
                                                "group relative w-10 h-10 flex items-center justify-center rounded-lg transition-colors"
                                            )}
                                        >
                                            <Icon className={classNames("h-5 w-5", !isActive && "group-hover:scale-110 group-hover:drop-shadow-[0_0_6px_rgba(195,156,85,0.6)] dark:group-hover:drop-shadow-[0_0_8px_rgba(234,211,159,0.7)] transition-all duration-200")} />
                                            {!!count && (
                                                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-gold-500 ring-2 ring-white dark:ring-gray-900" aria-hidden="true" />
                                            )}
                                        </Link>
                                    );
                                })}
                            </div>
                        ))}
                    </nav>
                </div>
            )}
        </div>
    )
}
