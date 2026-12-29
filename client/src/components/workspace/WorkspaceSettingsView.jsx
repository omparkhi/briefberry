export function WorkspaceSettingsView({
  organization,
  role,
  canEditOrg,
  orgName,
  orgTimezone,
  orgLocale,
  onChangeField,
  onSave,
  saving,
}) {
  return (
    <section className="border border-default bg-surface p-6 font-body">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-[20px] font-semibold text-heading">
            Workspace settings
          </h2>
          <p className="mt-1 text-caption text-muted">
            Slug: <code className="bg-[#f4f3f7] px-1.5 py-0.5 text-[12px] text-heading">{organization.slug}</code> · Your role:{" "}
            <span className="inline-block bg-brand-soft px-2 py-0.5 text-badge font-semibold text-brand-strong">
              {role}
            </span>
          </p>
        </div>
      </div>

      <form onSubmit={onSave} className="mt-5 max-w-md space-y-4">
        <div>
          <label htmlFor="ws-name" className="mb-1 block text-[13px] font-medium text-primary">
            Workspace name
          </label>
          <input
            id="ws-name"
            type="text"
            value={orgName}
            onChange={(e) => onChangeField("name", e.target.value)}
            disabled={!canEditOrg}
            required
            className="w-full border border-default bg-surface px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
          />
        </div>
        <div>
          <label htmlFor="ws-timezone" className="mb-1 block text-[13px] font-medium text-primary">
            Timezone
          </label>
          <input
            id="ws-timezone"
            type="text"
            value={orgTimezone}
            onChange={(e) => onChangeField("timezone", e.target.value)}
            disabled={!canEditOrg}
            className="w-full border border-default bg-surface px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
          />
        </div>
        <div>
          <label htmlFor="ws-locale" className="mb-1 block text-[13px] font-medium text-primary">
            Locale
          </label>
          <input
            id="ws-locale"
            type="text"
            value={orgLocale}
            onChange={(e) => onChangeField("locale", e.target.value)}
            disabled={!canEditOrg}
            className="w-full border border-default bg-surface px-3.5 py-2 text-caption disabled:bg-[#f4f3f7]"
          />
        </div>
        {canEditOrg && (
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer bg-surface-dark px-5 py-2.5 text-caption font-medium text-on-dark transition-colors hover:bg-ink-hover disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save changes"}
          </button>
        )}
      </form>
    </section>
  );
}

export default WorkspaceSettingsView;
