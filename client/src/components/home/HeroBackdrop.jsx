import CubeTexture from "./CubeTexture.jsx";

/**
 * Violet-to-white fade at the very top of the page, with the exact extracted
 * cube texture and a soft white halo behind the headline.
 */
export default function HeroBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[500px] overflow-hidden bg-hero"
    >
      <div className="absolute inset-0 bg-hero-glow" />
      <div className="cube-mask absolute left-[calc(50%-816px)] top-0 h-[340px] w-[1632px] opacity-60">
        <CubeTexture />
      </div>
      <div className="absolute inset-x-[22%] top-[200px] h-[380px] bg-headline-halo" />
    </div>
  );
}
