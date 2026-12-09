import { useState, useEffect } from "react";
import { useOutletContext, useLocation } from "react-router-dom";
import { User, Building2, Users, Loader2, LogOut } from "lucide-react";
import api from "../../api";
import SettingsRow from "./SettingsRow";
import MemberRow from "./MemberRow";
import AddMemberModal from "./AddMemberModal";
import RemoveMemberModal from "./RemoveMemberModal";
import CategoriesSettings from "./CategoriesSettings";
import { CURRENCY_OPTIONS } from "../../currencyHelpers";
import { logout } from "../../authSession";

export default function SettingsPage() {
  const { user } = useOutletContext() || {};
  const [members, setMembers] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState(null);

  const canManageCompany = user?.permissions?.includes("admin:settings:manage");
  const canManageUsers = user?.permissions?.includes("admin:users:manage");

  const fetchMembers = () => {
    setLoadingMembers(true);
    // Owners also see pending invitations, so they can resend or withdraw them.
    api.get("/company/members/", { params: canManageUsers ? { include: "invited" } : {} })
      .then((res) => setMembers(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("Failed to fetch team members:", err))
      .finally(() => setLoadingMembers(false));
  };

  useEffect(fetchMembers, [canManageUsers]);

  const handleProfileSave = async (fullName) => {
    const res = await api.patch("/settings/profile/", { fullName });
    const updated = { ...user, full_name: res.data.fullName };
    try {
      localStorage.setItem("user", JSON.stringify(updated));
    } catch {
      // ignore storage failure (e.g. private browsing)
    }
    window.location.reload();
  };

  const handleCompanySave = async (name) => {
    const res = await api.patch("/settings/company/", { name });
    const updated = { ...user, company_name: res.data.name };
    try {
      localStorage.setItem("user", JSON.stringify(updated));
    } catch {
      // ignore
    }
    window.location.reload();
  };

  const handleCurrencySave = async (currency) => {
    const res = await api.patch("/settings/company/", { currency });
    const updated = { ...user, company_currency: res.data.currency };
    try {
      localStorage.setItem("user", JSON.stringify(updated));
    } catch {
      // ignore
    }
    window.location.reload();
  };

  const handleEmployeeCountSave = async (employeeCount) => {
    const res = await api.patch("/settings/company/", { employeeCount: Number(employeeCount) });
    const updated = { ...user, company_employee_count: res.data.employeeCount };
    try {
      localStorage.setItem("user", JSON.stringify(updated));
    } catch {
      // ignore
    }
    window.location.reload();
  };

  const handleAddMember = async (payload) => {
    const res = await api.post("/company/members/", payload);
    fetchMembers();
    return res.data;
  };

  const handleUpdateMember = async (userId, payload) => {
    await api.patch(`/company/members/${userId}/`, payload);
    fetchMembers();
  };

  const handleRemoveMember = async (userId, reason) => {
    await api.delete(`/company/members/${userId}/`, { data: { reason } });
    fetchMembers();
  };

  const handleResendInvite = async (userId) => {
    await api.post(`/company/members/${userId}/resend-invite`);
    fetchMembers();
  };

  const handleRevokeInvite = async (userId) => {
    await api.delete(`/company/members/${userId}/invite`);
    fetchMembers();
  };

  const handleLogout = logout;

  // The Topbar profile menu links to #profile, #company and #team: scroll
  // that section into view once the page (and its sections) are rendered.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, loadingMembers]);

  return (
    <div className="w-full h-full overflow-auto overscroll-contain bg-gray-50 dark:bg-gray-950 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6">
      <div id="profile" className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5 scroll-mt-4">
        <div className="flex items-center gap-2 mb-2">
          <User className="w-4 h-4 sm:w-5 sm:h-5 text-brand-500 dark:text-gold-400" />
          <h2 className="text-sm sm:text-lg font-bold text-brand-600 dark:text-gold-300">Profile</h2>
        </div>
        <SettingsRow label="Full Name" value={user?.full_name} onSave={handleProfileSave} />
        <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800">
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Email</p>
            <p className="text-sm text-gray-900 dark:text-gray-200">{user?.email}</p>
          </div>
        </div>
        <SettingsRow label="Password" value="••••••••" linkTo="/security" />
      </div>

      <div id="company" className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5 scroll-mt-4">
        <div className="flex items-center gap-2 mb-2">
          <Building2 className="w-4 h-4 sm:w-5 sm:h-5 text-brand-500 dark:text-gold-400" />
          <h2 className="text-sm sm:text-lg font-bold text-brand-600 dark:text-gold-300">Company</h2>
        </div>
        {canManageCompany ? (
          <>
            <SettingsRow label="Company Name" value={user?.company_name} onSave={handleCompanySave} accent />
            <SettingsRow
              label="Reporting Currency"
              value={user?.company_currency || "NGN"}
              options={CURRENCY_OPTIONS}
              accent
              onSave={handleCurrencySave}
            />
            {/* Owner-only, not shown to Manager/Team Member at all -- the API
                itself never sends this field to anyone without
                admin:settings:manage, this isn't just a hidden UI row. */}
            <SettingsRow
              label="Number of Employees"
              type="number"
              accent
              value={user?.company_employee_count ?? ""}
              onSave={handleEmployeeCountSave}
            />
          </>
        ) : (
          <>
            <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Company Name</p>
              <p className="text-sm font-semibold text-brand-400 dark:text-gold-300">{user?.company_name}</p>
            </div>
            <div className="flex items-center justify-between py-3">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">Reporting Currency</p>
              <p className="text-sm font-semibold text-brand-400 dark:text-gold-300">{user?.company_currency || "NGN"}</p>
            </div>
          </>
        )}
      </div>

      {canManageCompany && <CategoriesSettings />}

      <div id="team" className="bg-white dark:bg-gray-900 -mx-4 sm:mx-0 rounded-none sm:rounded-xl border-y sm:border border-gray-200 dark:border-gray-800 sm:shadow-sm p-4 sm:p-5 scroll-mt-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 sm:w-5 sm:h-5 text-brand-500 dark:text-gold-400" />
            <h2 className="text-sm sm:text-lg font-bold text-brand-600 dark:text-gold-300">Team Members</h2>
          </div>
          {canManageUsers && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="bg-brand-500 text-white dark:text-gold-200 text-sm font-semibold rounded-lg px-4 py-2 shadow-sm hover:bg-brand-600 active:scale-95 transition"
            >
              Add Member
            </button>
          )}
        </div>

        {loadingMembers ? (
          <div className="flex items-center justify-center gap-2 py-6 text-gray-900 dark:text-gray-200">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading team...
          </div>
        ) : members.length === 0 ? (
          <p className="text-sm text-gray-900 dark:text-gray-200 py-6 text-center">No team members found.</p>
        ) : canManageUsers ? (
          <div>
            {members.map((m) => (
              <MemberRow
                key={m.id}
                member={m}
                onUpdate={handleUpdateMember}
                onRemove={setRemovingMember}
                onResendInvite={handleResendInvite}
                onRevokeInvite={handleRevokeInvite}
                isSelf={m.id === user?.id}
              />
            ))}
          </div>
        ) : (
          <div>
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{m.fullName}</p>
                  <p className="text-xs text-gray-900 dark:text-gray-200">{m.email}</p>
                </div>
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-brand-50 text-brand-600 dark:bg-gold-500/10 dark:text-gold-300">{m.role}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {canManageUsers && (
        <>
          <AddMemberModal open={addOpen} onClose={() => setAddOpen(false)} onAdded={handleAddMember} />
          <RemoveMemberModal member={removingMember} onClose={() => setRemovingMember(null)} onRemoved={handleRemoveMember} />
        </>
      )}

      <button
        onClick={handleLogout}
        className="flex items-center justify-center gap-2 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-sm font-medium rounded-lg py-2.5 hover:bg-red-50 dark:hover:bg-red-950 transition-colors"
      >
        <LogOut className="w-4 h-4" /> Log Out
      </button>
    </div>
  );
}
