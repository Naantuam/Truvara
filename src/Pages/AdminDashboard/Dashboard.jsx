import DashboardStats from "./DashboardStats";
import RecentDecisions from "./RecentDecisions";
import TeamActivity from "./TeamActivity";
import OnboardingBanner from "../Onboarding/OnboardingBanner";

export default function Dashboard() {
  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      <OnboardingBanner />
      <DashboardStats />

      {/* Pending approvals now live inside Recent Decisions (its "Needs
          approval" filter), so it takes the full width on its own. */}
      <RecentDecisions />

      <TeamActivity />
    </div>
  );
}
