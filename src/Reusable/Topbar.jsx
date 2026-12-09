import React, { useState, useEffect, useRef, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { Bell, Loader2, PanelLeftOpen } from "lucide-react";
import api from "../api";
import useCachedResource from "../useCachedResource";
import { DASHBOARD_ACTIVITY_CACHE_KEY, fetchRecentActivity, getRelativeTime } from "../dashboardHelpers";
import { getPageHeader } from "../pageHeaders";
import NotificationDetailsModal from "./NotificationDetailsModal";
import FeedbackWidget from "./FeedbackWidget";
import PageTag from "./PageTag";
import ProfileMenu from "./ProfileMenu";
import SunMoonToggle from "./SunMoonToggle";
import useTheme from "./useTheme";

export default function TopBar({ sidebarOpen = true, setSidebarOpen = () => { }, user = null, loadingAuth = true }) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const header = getPageHeader(location.pathname);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState(null);
  // Local, not synced back to Layout's `user` -- a fresh `/auth/me` on the
  // next load will reflect the real persisted value either way, and the bell
  // only needs to clear its own badge for the rest of this session.
  const [readAt, setReadAt] = useState(user?.notifications_read_at || null);
  const dropdownRef = useRef(null);
  const { data: activity, loading: loadingActivity } = useCachedResource(DASHBOARD_ACTIVITY_CACHE_KEY, fetchRecentActivity);

  const hasUnread = useMemo(() => {
    if (!activity || activity.length === 0) return false;
    if (!readAt) return true;
    return activity.some((item) => new Date(item.createdAt) > new Date(readAt));
  }, [activity, readAt]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpenNotifications = () => {
    setNotificationsOpen((open) => !open);
    if (!notificationsOpen && hasUnread) {
      api
        .post("/dashboard/notifications/read/")
        .then((res) => setReadAt(res.data.notifications_read_at))
        .catch((err) => console.error("Failed to mark notifications read:", err));
    }
  };


  return (
    <header className="relative w-full bg-white dark:bg-gray-900 shadow-sm border-b border-gray-100 dark:border-gray-800 px-4 sm:px-6 py-2 sm:py-3 flex items-center justify-between sticky top-0 z-40 gap-3 sm:gap-4">
      {/* Left section: just the sidebar toggle. The title is centered on the
          full header width below, not placed here -- the sidebar is `fixed`
          with a higher z-index than this header, so it visually covers
          anything in this left column; centering keeps the title clear of it. */}
      <div className={`flex items-center flex-shrink-0 ${!sidebarOpen ? "md:pl-16" : ""}`}>
        {/* Tablet/desktop with the menu collapsed: the logo sits here, just
            right of the icon rail; it disappears whenever the menu is open
            (the menu shows its own logo). */}
        {!sidebarOpen && (
          <>
            <img src="/assets/truvara-logo-horizontal-compact.png" alt="Truvara" className="hidden md:block dark:md:hidden h-8 w-auto" />
            <img src="/assets/truvara-logo-horizontal-compact-dark.png" alt="Truvara" className="hidden dark:md:block h-8 w-auto" />
          </>
        )}
        {/* Phones only: from md up the collapsed icon rail has its own button.
            (Notifications open as a full-width panel under the bar on phones,
            since a 20rem dropdown from the bell ran off the left edge.) */}
        {!sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Show menu"
            title="Show menu"
            className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg border border-transparent text-black hover:bg-brand-50 hover:text-brand-700 dark:border-gold-500/40 dark:bg-gold-500/10 dark:text-gold-200 dark:shadow-sm dark:hover:bg-brand-500 dark:hover:border-brand-500 dark:hover:text-gold-300 active:scale-95 transition"
          >
            <PanelLeftOpen className="h-5 w-5" />
          </button>
        )}
        {/* Phones: the tree logo beside the menu button. */}
        <img src="/assets/truvara-icon.png" alt="Truvara" className="md:hidden ml-1 h-8 w-auto" />
      </div>

      {/* Page title/subtitle, desktop only -- mobile keeps its own centered
          header block above the page content, see Layout.jsx. True center of
          the header, not just "between the two side sections", so the fixed
          sidebar never overlaps it. */}
      {header && (
        <div className="hidden md:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
          <PageTag title={header.title} />
        </div>
      )}

      {/* Right section (Notifications & User Info) */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0 min-w-0">
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={handleOpenNotifications}
            aria-label="Notifications"
            className="relative w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full border border-gold-300 dark:border-gold-500/40 bg-gold-50 dark:bg-gold-500/10 text-black dark:text-gold-200 shadow-sm hover:bg-brand-500 hover:border-brand-500 hover:text-gold-300 dark:hover:bg-brand-500 dark:hover:text-gold-300 active:scale-95 transition"
            title="Notifications"
          >
            <Bell className="h-4 w-4 sm:h-[1.125rem] sm:w-[1.125rem]" />
            {hasUnread && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-gray-900" />
            )}
          </button>

          {notificationsOpen && (
            <div className="fixed left-2 right-2 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl z-50 flex flex-col max-h-[70svh] sm:max-h-[80vh] overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Notifications</h3>
              </div>

              <div className="flex-1 overflow-y-auto p-2 bg-white dark:bg-gray-800 min-h-[100px] max-h-[300px]">
                {loadingActivity ? (
                  <div className="flex justify-center items-center h-full text-brand-600 py-6">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : !activity || activity.length === 0 ? (
                  <div className="text-center text-gray-500 dark:text-gray-400 text-sm mt-8 mb-8">No recent activity.</div>
                ) : (
                  <ul className="space-y-1">
                    {activity.slice(0, 10).map((item) => (
                      <li
                        key={item.id}
                        onClick={() => {
                          setSelectedNotification(item);
                          setNotificationsOpen(false);
                        }}
                        className="p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900 cursor-pointer"
                      >
                        <p className="text-sm text-gray-800 dark:text-gray-100">
                          <span className="font-semibold">{item.actor}</span> {item.action}
                          {item.target ? ` "${item.target}"` : ""}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{getRelativeTime(item.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Light/dark switch, moved here from the sidebar. */}
        <div className="hidden md:block">
          <SunMoonToggle theme={theme} onToggle={toggleTheme} />
        </div>

        {/* On phones its button is hidden; the profile menu opens it. */}
        <FeedbackWidget open={feedbackOpen} onOpenChange={setFeedbackOpen} />

        {/* Account: avatar with initials, opening a menu with who is
            signed in, Settings shortcuts and Log out. */}
        <ProfileMenu
          user={user}
          loadingAuth={loadingAuth}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenFeedback={() => setFeedbackOpen(true)}
        />
      </div>

      <NotificationDetailsModal notification={selectedNotification} onClose={() => setSelectedNotification(null)} />
    </header>
  );
}
