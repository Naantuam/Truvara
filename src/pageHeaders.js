// Single source of truth for each page's title -- shown as a small PageTag
// (Reusable/PageTag.jsx) in the Topbar on desktop and above the page content
// on phones (see Layout.jsx). Titles only: the subtitle lines were removed to
// keep pages calm (Emily, 2026-11-30). Add a new page's route here and both automatically
// pick it up; individual pages no longer render their own heading.
export const PAGE_HEADERS = {
  "/dashboard": { title: "Dashboard" },
  "/decisions": { title: "Decisions" },
  "/approvals": { title: "Approvals" },
  "/responsibilities": { title: "Responsibilities" },
  "/actions": { title: "Actions" },
  "/expenses": { title: "Transactions" },
  "/reports": { title: "Reports" },
  "/settings": { title: "Settings" },
  "/security": { title: "Security" },
};

export function getPageHeader(pathname) {
  return PAGE_HEADERS[pathname] || null;
}
