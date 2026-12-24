import { useState } from "react";
import Text3DFlip from "@/components/ui/text-3d-flip";


function normalizeWebsiteUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: "Please enter your website URL." };
  }

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname.includes(".")
    ) {
      return { valid: false, error: "Enter a valid website URL (e.g. https://yourwebsite.com)." };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, error: "Enter a valid website URL (e.g. https://yourwebsite.com)." };
  }
}

export function WebsiteInput({ onValidSubmit }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [submittedUrl, setSubmittedUrl] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const result = normalizeWebsiteUrl(value);
    if (!result.valid) {
      setError(result.error);
      setSubmittedUrl("");
      return;
    }

    setError("");
    setSubmittedUrl(result.url);
    if (onValidSubmit) {
      onValidSubmit(result.url);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[430px]">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col border border-strong bg-surface shadow-field sm:flex-row sm:items-stretch"
      >
        <label htmlFor="hero-website-url" className="sr-only">
          Your website URL
        </label>
        <input
          id="hero-website-url"
          type="url"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError("");
            if (submittedUrl) setSubmittedUrl("");
          }}
          placeholder="https://yourwebsite.com"
          className="w-full min-w-0 flex-1 bg-transparent px-4 py-2.5 text-[14px] leading-normal text-primary placeholder:text-[#757575] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"
        />
        <button
          type="submit"
          className="shrink-0 whitespace-nowrap bg-surface-dark px-5 py-2.5 text-[14px] font-medium leading-normal text-on-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Text3DFlip
            as="span"
            rotateDirection="top"
            staggerDuration={0.03}
          // className="inline-flex leading-none"
          // textClassName="text-primary"
          // flipTextClassName="text-brand"
          >
            Launch my agent for free
          </Text3DFlip>

        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-center text-caption text-[#9c1f2e]">
          {error}
        </p>
      )}

      {submittedUrl && !error && (
        <p role="status" className="mt-3 text-center text-caption text-brand-strong">
          Website captured: <span className="font-semibold">{submittedUrl}</span>. Onboarding connects in the next milestone.
        </p>
      )}
    </div>
  );
}

export default WebsiteInput;
