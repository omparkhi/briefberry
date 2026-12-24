import { BriefberryLogo } from "../layout/BriefberryLogo.jsx";
import CubeTexture from "../home/CubeTexture.jsx";

export function AuthLayout({
  topRight,
  heading,
  subtitle,
  onNavigate,
  sideCard,
  children,
}) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-background font-body text-primary lg:grid-cols-[55%_45%]">
      {/* Left Panel: Clean white form area */}
      <div className="relative flex min-h-screen flex-col justify-between px-6 py-5 sm:px-10">
        {/* Top switcher row */}
        <div className="flex items-center justify-end text-caption text-muted">
          {topRight}
        </div>

        {/* Centered form container */}
        <div className="mx-auto my-4 w-full max-w-[440px]">
          <div className="mb-5 flex justify-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("/");
              }}
              aria-label="Back to Briefberry home"
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <BriefberryLogo className="h-9 sm:h-10" />
            </a>
          </div>

          <div className="mb-5 text-center">
            <h1 className="font-heading text-[1.75rem] font-semibold leading-[1.15] tracking-[-0.025em] text-heading sm:text-[1.95rem]">
              {heading}
            </h1>
            {subtitle && (
              <p className="mt-1.5 text-caption text-muted sm:text-[15px]">
                {subtitle}
              </p>
            )}
          </div>

          {children}
        </div>

        {/* Spacer for balanced vertical centering */}
        <div className="h-2" aria-hidden="true" />
      </div>

      {/* Right Panel: Atmospheric lavender gradient + softly blurred isometric cubes + single floating card */}
      <aside
        aria-hidden="false"
        className="relative hidden items-center justify-center overflow-hidden bg-[linear-gradient(155deg,#B9A8FF_0%,#D8CEFF_48%,#F1EEFF_100%)] p-12 lg:flex"
      >
        {/* Radial violet glow behind card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_50%,rgb(98_70_229_/_0.35),transparent_72%)]"
        />

        {/* Softly blurred frosted isometric cubes (top-right and bottom-left clusters) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-24 opacity-55 blur-[2px]"
        >
          <CubeTexture />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-48 rotate-180 opacity-45 blur-[2px]"
        >
          <CubeTexture />
        </div>

        {/* Single centered sharp-cornered floating white card */}
        <div className="relative z-10 w-full max-w-[400px] border border-default bg-surface p-9 shadow-card">
          {sideCard}
        </div>
      </aside>
    </div>
  );
}

export default AuthLayout;
