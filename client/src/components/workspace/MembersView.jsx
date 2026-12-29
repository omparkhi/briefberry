const ROLE_OPTIONS = ["OWNER", "ADMIN", "MANAGER", "MEMBER"];

export function MembersView({
  members,
  currentUserId,
  role,
  canManageMembers,
  onRoleChange,
  onRemoveMember,
}) {
  return (
    <section className="border border-default bg-surface p-6 font-body">
      <h2 className="font-heading text-[20px] font-semibold text-heading">
        Members &amp; roles
      </h2>
      <p className="mt-1 text-caption text-muted">
        All role and access checks are enforced server-side.
      </p>

      <div className="mt-5 overflow-x-auto border border-default">
        <table className="w-full border-collapse text-left text-caption">
          <thead>
            <tr className="border-b border-default bg-[#faf9fe] text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-default">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3">
                  <div className="font-medium text-heading">{m.user.name || "—"}</div>
                  <div className="text-[12px] text-muted">{m.user.email}</div>
                </td>
                <td className="px-4 py-3">
                  {canManageMembers && m.user.id !== currentUserId && (role === "OWNER" || m.role !== "OWNER") ? (
                    <select
                      value={m.role}
                      onChange={(e) => onRoleChange(m.id, e.target.value)}
                      className="max-w-[140px] border border-default bg-surface px-2.5 py-1.5 text-[12.5px]"
                    >
                      {ROLE_OPTIONS.filter((r) => role === "OWNER" || r !== "OWNER").map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="inline-block bg-brand-soft px-2 py-0.5 text-badge font-semibold text-brand-strong">
                      {m.role}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {canManageMembers && m.user.id !== currentUserId && m.role !== "OWNER" ? (
                    <button
                      type="button"
                      onClick={() => onRemoveMember(m.id)}
                      className="cursor-pointer border border-[#f8cbd1] bg-[#fdecef] px-2.5 py-1 text-[12px] font-medium text-[#9c1f2e] hover:bg-[#f9dce1]"
                    >
                      Remove
                    </button>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-muted">
                  No members found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default MembersView;
