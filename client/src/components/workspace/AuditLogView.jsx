export function AuditLogView({ auditLogs }) {
  return (
    <section className="border border-default bg-surface p-6 font-body">
      <h2 className="font-heading text-[20px] font-semibold text-heading">
        Audit log
      </h2>
      <p className="mt-1 text-caption text-muted">
        Security-sensitive events for this workspace.
      </p>

      <div className="mt-5 overflow-x-auto border border-default">
        <table className="w-full border-collapse text-left text-caption">
          <thead>
            <tr className="border-b border-default bg-[#faf9fe] text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Resource</th>
              <th className="px-4 py-3">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-default">
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3">
                  <code className="bg-[#f4f3f7] px-1.5 py-0.5 text-[12px] text-heading">
                    {log.action}
                  </code>
                </td>
                <td className="px-4 py-3 text-secondary">
                  {log.actor?.email || log.actorUserId || "System"}
                </td>
                <td className="px-4 py-3 text-secondary">{log.resourceType}</td>
                <td className="px-4 py-3 text-[12px] text-muted">
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {auditLogs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted">
                  No audit events recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AuditLogView;
