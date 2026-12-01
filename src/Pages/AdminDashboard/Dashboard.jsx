import DashboardStats from "./DashboardStats";
import RecentDecisions from "./RecentDecisions";
import PendingApprovals from "./PendingApprovals";
import TeamActivity from "./TeamActivity";
import OnboardingBanner from "../Onboarding/OnboardingBanner";

export default function Dashboard() {
  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      <OnboardingBanner />
      <DashboardStats />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <RecentDecisions />
        <PendingApprovals />
      </div>

      <TeamActivity />
    </div>
  );
}
