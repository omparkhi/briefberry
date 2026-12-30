import { ShieldCheck } from "lucide-react";
import { SectionHeader } from "./SectionHeader.jsx";
import { StatusBadge } from "./StatusBadge.jsx";

export function HelpSupportView({ onNavigateTab }) {
  return (
    <div className="space-y-5 font-body">
      <section className="rounded-[16px] border border-default bg-surface p-6">
        <SectionHeader
          title="Help & Support"
          description="Quick orientation for the Briefberry customer acquisition workspace."
        />

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-[12px] border border-default bg-[#faf9fe] p-4">
            <h3 className="font-heading text-[14px] font-medium text-heading">1. Approve Business Profile</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-secondary">
              Analyze your website and supporting PDFs/DOCX files, verify extracted claims, and
              approve your immutable context snapshot.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab("business-profile", "/business-profile")}
              className="mt-3 cursor-pointer text-[12.5px] font-semibold text-brand hover:underline"
            >
              Open Business Profile →
            </button>
          </div>

          <div className="rounded-[12px] border border-default bg-[#faf9fe] p-4">
            <h3 className="font-heading text-[14px] font-medium text-heading">2. Activate an ICP</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-secondary">
              Generate AI-suggested ICPs via Sarvam or create one manually, review evidence, and
              activate an immutable version.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab("icps", "/icps")}
              className="mt-3 cursor-pointer text-[12.5px] font-semibold text-brand hover:underline"
            >
              Open ICPs →
            </button>
          </div>

          <div className="rounded-[12px] border border-default bg-[#faf9fe] p-4">
            <h3 className="font-heading text-[14px] font-medium text-heading">3. Manage Access</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-secondary">
              Invite teammates with scoped roles (`OWNER`, `ADMIN`, `MANAGER`, `MEMBER`) and track
              security events in the Audit Log.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab("members", "/members")}
              className="mt-3 cursor-pointer text-[12.5px] font-semibold text-brand hover:underline"
            >
              Open Members →
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-[16px] border border-default bg-surface p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
          <h2 className="font-heading text-[15.5px] font-medium text-heading">
            Product invariants &amp; safety policy
          </h2>
        </div>
        <ul className="mt-3 grid gap-2 text-[13px] text-secondary sm:grid-cols-2">
          <li className="flex items-center gap-2"><StatusBadge variant="success">Active</StatusBadge> AI never fabricates `USER_CONFIRMED` claims.</li>
          <li className="flex items-center gap-2"><StatusBadge variant="success">Active</StatusBadge> Sources &amp; timestamps required for external data.</li>
          <li className="flex items-center gap-2"><StatusBadge variant="warning">MVP-B</StatusBadge> Suppression enforced prior to every send.</li>
          <li className="flex items-center gap-2"><StatusBadge variant="warning">MVP-B</StatusBadge> Auto-stop on reply, bounce, or unsubscribe.</li>
        </ul>
      </section>
    </div>
  );
}

export function AccountProfileView({ user, organizations = [], activeOrgId }) {
  const displayName = user?.name || user?.email || "Account";
  const initial = displayName.trim().charAt(0).toUpperCase();

  return (
    <section className="rounded-[16px] border border-default bg-surface p-6 font-body">
      <SectionHeader
        title="Account Profile"
        description="Authenticated session identity and active workspace memberships."
      />

      <div className="mt-5 flex items-center gap-4">
        <span className="flex h-12 w-12 items-center justify-center rounded-full border border-default bg-brand-soft font-heading text-[18px] font-semibold text-brand">
          {initial}
        </span>
        <div>
          <div className="font-heading text-[16px] font-medium text-heading">{displayName}</div>
          <div className="text-[13px] text-muted">{user?.email || "—"}</div>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">
          Workspace memberships
        </h3>
        <div className="mt-2.5 overflow-x-auto rounded-[12px] border border-default">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-default bg-[#faf9fe] text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                <th className="px-4 py-2.5">Workspace</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-default">
              {organizations.map((org) => (
                <tr key={org.id}>
                  <td className="px-4 py-2.5 font-medium text-heading">{org.name}</td>
                  <td className="px-4 py-2.5">
                    <StatusBadge variant="brand">{org.role}</StatusBadge>
                  </td>
                  <td className="px-4 py-2.5">
                    {org.id === activeOrgId ? (
                      <StatusBadge variant="success">Active</StatusBadge>
                    ) : (
                      <span className="text-[12px] text-muted">Member</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default HelpSupportView;
