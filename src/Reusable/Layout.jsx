import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import TopBar from "./Topbar";
import api from "../api";
import { AUTH_DISABLED } from "../config";
import { getPageHeader } from "../pageHeaders";
import PageTag from "./PageTag";

const TEST_USER = { username: "Test User", email: "test@example.com", is_superuser: true };

export default function Layout() {
    const location = useLocation();
    const header = getPageHeader(location.pathname);
    // Open on tablets and desktops; closed on phones, where the menu covers
    // the page -- it opens from the Topbar button when needed.
    const [sidebarOpen, setSidebarOpen] = useState(() =>
        typeof window === "undefined" || !window.matchMedia ? true : window.matchMedia("(min-width: 768px)").matches
    );
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem("user");
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });
    const [loadingAuth, setLoadingAuth] = useState(true);

    useEffect(() => {
        if (AUTH_DISABLED) {
            setUser(TEST_USER);
            setLoadingAuth(false);
            return;
        }

        const fetchAuthData = async () => {
            setLoadingAuth(true);
            try {
                const meRes = await api.get("/auth/me/");
                setUser((prev) => {
                    const merged = { ...prev, ...meRes.data };
                    try {
                        localStorage.setItem("user", JSON.stringify(merged));
                    } catch {
                        // ignore storage failure (e.g. private browsing)
                    }
                    return merged;
                });
            } catch (err) {
                console.error("Failed to fetch current user:", err);
                setUser(null);
            } finally {
                setLoadingAuth(false);
            }
        };

        fetchAuthData();
    }, []);

    return (
        <div className="h-dvh font-sans flex flex-col relative bg-gray-50 dark:bg-gray-950">
            {/* Fixed TopBar */}
            <TopBar
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                user={user}
                loadingAuth={loadingAuth}
            />

            {/* Main Layout Container */}
            <div className="flex flex-1 overflow-hidden transition-all duration-300 ease-in-out relative">

                {/* MOBILE OVERLAY (Backdrop)
            - Visible only on mobile (md:hidden)
            - Visible only when sidebar is OPEN
            - Click to close sidebar
        */}
                {sidebarOpen && (
                    <div
                        className="fixed inset-0 z-30 bg-black/50 transition-opacity md:hidden"
                        onClick={() => setSidebarOpen(false)}
                    ></div>
                )}

                {/* Sidebar
            - We wrap it in a div to ensure it sits above the backdrop (z-30)
            - On desktop, z-index resets (md:z-auto)
        */}
                <div className="">
                    <Sidebar
                        sidebarOpen={sidebarOpen}
                        setSidebarOpen={setSidebarOpen}
                        user={user}
                    />
                </div>

                {/* Main Content
            - Removed direct 'ml-60' on mobile.
            - Added 'md:ml-60 lg:ml-64' (matches the sidebar's w-60 lg:w-64): This ensures the "push" only happens on Desktop.
            - On Mobile, it stays 'ml-0' so the content remains full width behind the sidebar.
        */}
                <main
                    className={`flex-1 min-w-0 flex flex-col overflow-hidden transition-all duration-300 ease-in-out ${sidebarOpen ? "md:ml-60 lg:ml-64" : "md:ml-16"
                        }`}
                >
                    {/* Desktop shows the page title/subtitle in the Topbar instead (see
                        pageHeaders.js) -- kept here, centered, for mobile only so the
                        same information still has a place at small screen widths. */}
                    {header && (
                        <div className="md:hidden flex-shrink-0 px-4 pt-4">
                            <PageTag title={header.title} />
                        </div>
                    )}
                    {/* Pages are their own scroll area (h-full + overflow-auto).
                        This wrapper gives them exactly the height left under the
                        mobile title, so there is one scroll area per page -- before,
                        the title pushed each page past the screen and the page
                        scrolled inside a second scrolling area. */}
                    <div className="flex-1 min-h-0">
                        <Outlet context={{ user, loadingAuth }} />
                    </div>
                </main>
            </div>
        </div>
    );
}
