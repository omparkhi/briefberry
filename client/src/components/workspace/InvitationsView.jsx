export function InvitationsView({
  role,
  inviteEmail,
  inviteRole,
  onChangeEmail,
  onChangeRole,
  onCreateInvitation,
  lastInviteUrl,
  invitations,
  canRevokeInvites,
  onRevokeInvitation,
}) {
  const assignableRoles =
    role === "OWNER" || role === "ADMIN" ? ["ADMIN", "MANAGER", "MEMBER"] : ["MEMBER"];

  return (
    <section className="border border-default bg-surface p-6 font-body">
      <h2 className="font-heading text-[20px] font-semibold text-heading">
        Invitations
      </h2>
      <p className="mt-1 text-caption text-muted">
        Invite teammates with scoped roles and expiring links.
      </p>

      <form onSubmit={onCreateInvitation} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <input
          type="email"
          placeholder="teammate@company.com"
          value={inviteEmail}
          onChange={(e) => onChangeEmail(e.target.value)}
          required
          className="flex-1 border border-default bg-surface px-3.5 py-2 text-caption"
        />
        <select
          value={inviteRole}
          onChange={(e) => onChangeRole(e.target.value)}
          className="border border-default bg-surface px-3 py-2 text-caption sm:w-[140px]"
        >
          {assignableRoles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="cursor-pointer whitespace-nowrap bg-surface-dark px-5 py-2 text-caption font-medium text-on-dark transition-colors hover:bg-ink-hover"
        >
          Send invite
        </button>
      </form>

      {lastInviteUrl && (
        <div className="mt-4 border border-default bg-[#faf9fe] px-4 py-3 text-caption">
          <div className="font-semibold text-heading">Share this single-use invite link:</div>
          <code className="mt-1 block break-all text-[12px] text-brand">{lastInviteUrl}</code>
        </div>
      )}

      <div className="mt-5 overflow-x-auto border border-default">
        <table className="w-full border-collapse text-left text-caption">
          <thead>
            <tr className="border-b border-default bg-[#faf9fe] text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-default">
            {invitations.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-3 text-heading">{inv.email}</td>
                <td className="px-4 py-3">
                  <span className="inline-block bg-brand-soft px-2 py-0.5 text-badge font-semibold text-brand-strong">
                    {inv.role}
                  </span>
                </td>
                <td className="px-4 py-3 text-secondary">{inv.status}</td>
                <td className="px-4 py-3">
                  {canRevokeInvites && inv.status === "PENDING" ? (
                    <button
                      type="button"
                      onClick={() => onRevokeInvitation(inv.id)}
                      className="cursor-pointer border border-[#f8cbd1] bg-[#fdecef] px-2.5 py-1 text-[12px] font-medium text-[#9c1f2e] hover:bg-[#f9dce1]"
                    >
                      Revoke
                    </button>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
              </tr>
            ))}
            {invitations.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted">
                  No invitations yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default InvitationsView;
