import { useState } from "react";
import { Trash2, Send, X } from "lucide-react";

// Manager role limited/commented out from frontend per requirements (can be re-enabled later)
const ROLES = ["Owner", /* "Manager", */ "Team Member"];

export default function MemberRow({ member, onUpdate, onRemove, onResendInvite, onRevokeInvite, isSelf }) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  if (member.status === "invited") {
    return (
      <InvitedRow
        member={member}
        saving={saving}
        notice={notice}
        run={async (action, doneMessage) => {
          setSaving(true);
          setNotice(null);
          try {
            await action();
            if (doneMessage) setNotice(doneMessage);
          } catch (err) {
            setNotice(err.response?.data?.detail || "Something went wrong. Please try again.");
          } finally {
            setSaving(false);
          }
        }}
        onResend={() => onResendInvite(member.id)}
        onRevoke={() => onRevokeInvite(member.id)}
      />
    );
  }

  // Preserve Manager option for rendering if an existing user in DB currently has that role
  const roleOptions = member?.role === "Manager" && !ROLES.includes("Manager")
    ? [...ROLES, "Manager"]
    : ROLES;

  const handleRoleChange = async (e) => {
    setSaving(true);
    try {
      await onUpdate(member.id, { roleName: e.target.value });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    setSaving(true);
    try {
      await onUpdate(member.id, { isActive: !member.isActive });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0 gap-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">
          {member.fullName} {isSelf && <span className="text-xs font-semibold text-brand-600 dark:text-gold-300">(you)</span>}
        </p>
        <p className="text-xs text-gray-900 dark:text-gray-200 truncate">{member.email}</p>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <select
          value={member.role}
          onChange={handleRoleChange}
          disabled={saving || isSelf}
          title={isSelf ? "You can't change your own role" : undefined}
          className="h-8 border border-brand-500 bg-brand-50 text-brand-600 font-semibold dark:border-gold-500/40 dark:bg-gold-500/10 dark:text-gold-200 rounded-lg px-2 text-xs hover:bg-brand-100 dark:hover:bg-gold-500/20 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60 disabled:bg-transparent disabled:border-gray-300 disabled:text-gray-900 dark:disabled:border-gray-700 dark:disabled:text-gray-200 transition"
        >
          {roleOptions.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button
          onClick={handleToggleActive}
          disabled={saving || isSelf}
          title={isSelf ? "You can't deactivate yourself" : undefined}
          className={`text-xs font-medium px-2 py-1 rounded-full transition-colors disabled:opacity-50 ${
            member.isActive
              ? "bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-400 hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-950 dark:hover:text-red-400"
              : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-green-100 hover:text-green-700 dark:hover:bg-green-950 dark:hover:text-green-400"
          }`}
        >
          {member.isActive ? "Active" : "Inactive"}
        </button>
        <button
          onClick={() => onRemove(member)}
          disabled={saving || isSelf}
          title={isSelf ? "You can't remove yourself" : "Remove from company"}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// A pending invitation: no role/active controls yet (they aren't a member
// until they accept), just resend and withdraw.
function InvitedRow({ member, saving, notice, run, onResend, onRevoke }) {
  const expired = member.inviteExpiresAt && new Date(member.inviteExpiresAt) < new Date();

  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0 gap-3">
      <div className="min-w-0">
        <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">{member.fullName}</p>
        <p className="text-xs text-gray-900 dark:text-gray-200 truncate">{member.email}</p>
        {notice && <p className="text-xs text-gray-900 dark:text-gray-200 mt-1">{notice}</p>}
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-brand-50 text-brand-600 dark:bg-gold-500/10 dark:text-gold-300">{member.role}</span>
        <span
          className={`text-xs font-medium px-2 py-1 rounded-full ${
            expired
              ? "bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400"
              : "bg-gold-50 dark:bg-gold-950 text-gold-700 dark:text-gold-400"
          }`}
        >
          {expired ? "Invite expired" : "Invited"}
        </span>
        <button
          onClick={() => run(onResend, "Invitation re-sent.")}
          disabled={saving}
          title="Resend invitation"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-500 dark:text-gold-400 hover:bg-brand-50 dark:hover:bg-gold-500/10 disabled:opacity-40 transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
        <button
          onClick={() => run(onRevoke)}
          disabled={saving}
          title="Withdraw invitation"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 disabled:opacity-40 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
