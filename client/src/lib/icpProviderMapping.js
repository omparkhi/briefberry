/**
 * Reusable ICP -> discovery-provider filter mapping helper.
 *
 * No M04 discovery provider is integrated yet (Apollo / PDL remain "To Evaluate"
 * in the development tracker). Never pretend unsupported criteria are active filters.
 */

const CANDIDATE_FILTER_DEFINITIONS = [
  { key: "industries", label: "Industries", targetParam: "company_industries" },
  { key: "geographies", label: "Geographies", targetParam: "locations" },
  { key: "companySizes", label: "Company sizes", targetParam: "employee_count_ranges" },
  { key: "jobTitles", label: "Job titles", targetParam: "person_titles" },
  { key: "departments", label: "Departments", targetParam: "person_departments" },
  { key: "seniorities", label: "Seniorities", targetParam: "person_seniorities" },
  { key: "keywords", label: "Keywords", targetParam: "q_keywords" },
];

const UNSUPPORTED_FILTER_DEFINITIONS = [
  {
    key: "exclusions",
    label: "Exclusions",
    reason:
      "Negative/exclusion filter support varies by discovery provider and must be verified during M04 integration.",
  },
  {
    key: "signals",
    label: "Buying signals",
    reason:
      "Intent and buying signals are ingested separately in M05 and are not native firmographic search filters.",
  },
];

function toNonEmptyList(value) {
  return Array.isArray(value)
    ? value.map((item) => String(item || "").trim()).filter(Boolean)
    : [];
}

export function mapIcpToProviderFilters(icp, providerConfig = null) {
  const providerConfigured = Boolean(providerConfig && providerConfig.id);
  const supported = [];
  const unsupported = [];

  for (const def of CANDIDATE_FILTER_DEFINITIONS) {
    const values = toNonEmptyList(icp?.[def.key]);
    if (values.length === 0) continue;

    if (providerConfigured && providerConfig.supportedFields?.includes(def.key)) {
      supported.push({
        field: def.key,
        label: def.label,
        providerParam: providerConfig.fieldMap?.[def.key] || def.targetParam,
        values,
        active: true,
      });
    } else if (providerConfigured) {
      unsupported.push({
        field: def.key,
        label: def.label,
        values,
        reason: `Not supported by ${providerConfig.name || providerConfig.id}.`,
      });
    } else {
      supported.push({
        field: def.key,
        label: def.label,
        providerParam: def.targetParam,
        values,
        active: false, // Pending M04 discovery provider integration
      });
    }
  }

  for (const def of UNSUPPORTED_FILTER_DEFINITIONS) {
    const values = toNonEmptyList(icp?.[def.key]);
    if (values.length === 0) continue;
    unsupported.push({
      field: def.key,
      label: def.label,
      values,
      reason: def.reason,
    });
  }

  return {
    providerConfigured,
    status: providerConfigured ? "CONFIGURED" : "NOT_CONFIGURED",
    providerName: providerConfigured
      ? providerConfig.name || providerConfig.id
      : "No discovery provider configured",
    disclosure: providerConfigured
      ? "Supported filters map directly to the configured provider. Unsupported criteria are excluded from provider queries."
      : "No M04 lead-discovery provider is connected yet (Apollo / People Data Labs are pending evaluation). Criteria below are previewed as future canonical filters — none are active search filters yet.",
    supportedFilters: supported,
    unsupportedFilters: unsupported,
  };
}
