import { useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { Squares2X2Icon } from '@heroicons/react/24/solid';
import { FileText, CheckSquare, Users, ListChecks, DollarSign, BarChart3, Settings as SettingsIcon } from 'lucide-react';
import BrandMark from './BrandMark';
import SunMoonToggle from './SunMoonToggle';
import useTheme from './useTheme';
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
    const { theme, toggleTheme } = useTheme();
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
                {/* The links spread out to fill the sidebar's height (the nav
                    below is flex-1 with evenly shared gaps), so a tall screen
                    gets roomier spacing instead of a block of links with empty
                    white space under it. On a short screen the gaps shrink to a
                    minimum first; scrolling only kicks in as a last resort. */}
                <div className="px-4 pt-4 sm:pt-6 pb-4 sm:pb-6 h-full overflow-y-auto overscroll-contain relative flex flex-col">

                    {/* Close button - Visible on Mobile AND Desktop now */}
                    {/* Same round, black button as the Topbar's icons. */}
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="absolute top-2 right-2 z-50 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full border border-gold-300 dark:border-gold-500/40 bg-gold-50 dark:bg-gold-500/10 text-black dark:text-gold-200 shadow-sm hover:bg-brand-500 hover:border-brand-500 hover:text-gold-300 dark:hover:bg-brand-500 dark:hover:text-gold-300 active:scale-95 transition"
                        title="Close Sidebar"
                        aria-label="Close menu"
                    >
                        <XMarkIcon className="h-4 w-4" />
                    </button>

                    {/* Header with brand mark */}
                    <div className="flex flex-col items-center gap-2 pt-1 pb-4 sm:pb-6 flex-shrink-0">
                        <SunMoonToggle theme={theme} onToggle={toggleTheme} />
                        <BrandMark variant={theme} className="w-24 sm:w-32 h-auto" />
                    </div>

                    {/* Navigation links */}
                    <nav className="flex-1 flex flex-col justify-evenly gap-3 min-h-fit">
                        {allowedGroups.map((group, index) => (
                            <div key={group.section || `root-${index}`} className="space-y-1">
                                {group.section && (
                                    <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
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
                                                    : "text-gray-600 hover:bg-brand-50 hover:text-brand-700 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-gold-400",
                                                "group flex items-center gap-2.5 sm:gap-3 px-3 py-2.5 sm:py-3 text-[0.8125rem] sm:text-sm font-medium rounded-lg transition-all duration-200"
                                            )}
                                        >
                                            <Icon
                                                className={classNames(
                                                    // Phones: black icons, like the Topbar; wider screens keep the softer grey.
                                                    isActive ? "text-white" : "text-black sm:text-gray-400 group-hover:text-brand-700 dark:text-gray-200 sm:dark:text-gray-500 dark:group-hover:text-gold-400",
                                                    "h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0"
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
        </div>
    )
}
