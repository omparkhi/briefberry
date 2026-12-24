import briefberryLogo from "../../assets/briefberry-logo.png";

/**
 * Official Briefberry logo component using the supplied brand asset.
 */
export function BriefberryLogo({ className = "" }) {
  return (
    <img
      src={briefberryLogo}
      alt="briefberry."
      className={`block h-8 w-auto select-none object-contain sm:h-11 ${className}`}
    />
  );
}

export default BriefberryLogo;
