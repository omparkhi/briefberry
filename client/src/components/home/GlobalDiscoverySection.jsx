import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Globe } from "lucide-react";
import CubeTexture from "./CubeTexture.jsx";
import {
  CITY_COORDS,
  MAP_HEIGHT,
  MAP_WIDTH,
  WORLD_DOTS_PATH,
} from "../../data/worldMap.js";
import alexAvatar from "../../assets/prospect-alex.jpg";
import sarahAvatar from "../../assets/prospect-sarah.jpg";
import arjunAvatar from "../../assets/prospect-arjun.jpg";

const PROSPECTS = [
  {
    id: "alex",
    name: "Alex Morgan",
    role: "CEO, Northstar Technologies",
    city: "New York, United States",
    match: 96,
    signal: "Lead discovered",
    avatar: alexAvatar,
    signals: ["Hiring 3 sales reps", "Visited your pricing page"],
    at: CITY_COORDS.newYork,
  },
  {
    id: "sarah",
    name: "Sarah Mitchell",
    role: "Head of Growth, Elevate Digital",
    city: "London, United Kingdom",
    match: 94,
    signal: "Buying signal detected",
    avatar: sarahAvatar,
    signals: ["New marketing leader", "Comparing outreach tools"],
    at: CITY_COORDS.london,
  },
  {
    id: "arjun",
    name: "Arjun Mehta",
    role: "Founder, Vertex Solutions",
    city: "Bengaluru, India",
    match: 98,
    signal: "Decision-maker identified",
    avatar: arjunAvatar,
    signals: ["Raised a seed round", "Expanding the sales team"],
    at: CITY_COORDS.bengaluru,
  },
];

const PAN_DURATION = 2000;
const CARD_FADE = 500;
const HOLD_DURATION = 2000;
const CITY_SCENE_DURATION = PAN_DURATION + CARD_FADE + HOLD_DURATION;
const INTRO_DURATION = 1800;
const OUTRO_DURATION = PAN_DURATION + 2400;
const SCENE_DURATIONS = [
  INTRO_DURATION,
  CITY_SCENE_DURATION,
  CITY_SCENE_DURATION,
  CITY_SCENE_DURATION,
  OUTRO_DURATION,
];
const TOTAL_DURATION = SCENE_DURATIONS.reduce((sum, ms) => sum + ms, 0);

const ALL_DOTS = [...WORLD_DOTS_PATH.matchAll(/M([\d.]+) ([\d.]+)h0/g)].map(
  (match) => [+match[1], +match[2]]
);

const CITY_HALOS = PROSPECTS.map(({ at }) =>
  ALL_DOTS.filter(([x, y]) => Math.hypot(x - at.x, y - at.y) < 5)
    .map(([x, y]) => `M${x} ${y}h0`)
    .join("")
);

const ROUTE_ARCS = PROSPECTS.slice(1).map(({ at }, idx) => {
  const prev = PROSPECTS[idx].at;
  return `M${prev.x} ${prev.y}Q${(prev.x + at.x) / 2} ${Math.min(prev.y, at.y) - 9} ${at.x} ${at.y}`;
});

const OVERVIEW_CAMERA = { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2, k: 1 };
const smoothStep = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function getSceneAt(elapsedMs) {
  let remaining = elapsedMs % TOTAL_DURATION;
  let scene = 0;
  while (remaining >= SCENE_DURATIONS[scene]) {
    remaining -= SCENE_DURATIONS[scene];
    scene += 1;
  }
  return { scene, t: remaining };
}

function getCamera(scene, t, zoom) {
  const targetFor = (idx) =>
    idx >= 1 && idx <= 3 ? { ...PROSPECTS[idx - 1].at, k: zoom } : OVERVIEW_CAMERA;

  if (scene === 0) return OVERVIEW_CAMERA;

  const from = targetFor(scene - 1);
  const to = targetFor(scene);
  const progress = smoothStep(Math.min(t / PAN_DURATION, 1));
  const dip = from.k > 1 && to.k > 1 ? 1 - 0.22 * Math.sin(Math.PI * progress) : 1;

  return {
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    k: (from.k + (to.k - from.k) * progress) * dip,
  };
}

const PULSE_CSS = `
@keyframes gd-pulse {
  from { transform: scale(.2); opacity: .7; }
  to { transform: scale(1); opacity: 0; }
}
.gd-pulse { animation: gd-pulse 1.8s ease-out infinite; }
.gd-paused * { animation-play-state: paused !important; }
`;

function LeadCard({ lead }) {
  return (
    <div className="w-full rounded-lg border border-default bg-white/95 p-3 text-left backdrop-blur-md shadow-[0_1px_2px_rgba(32,27,48,.04),0_20px_40px_-20px_rgba(98,70,229,.28)]">
      <div className="flex items-center gap-2">
        <img src={lead.avatar} alt="" className="h-7 w-7 rounded-full object-cover" />
        <div className="min-w-0">
          <p className="truncate text-[12.5px] font-semibold leading-tight text-heading">{lead.name}</p>
          <p className="truncate text-[11px] text-heading/70">{lead.role}</p>
        </div>
      </div>
      <p className="mt-1.5 text-[11px] text-heading/60">{lead.city}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-default pt-2 text-[11px]">
        <span className="rounded bg-accent px-1.5 py-0.5 font-semibold text-heading">
          {lead.match}% ICP match
        </span>
        <span className="text-brand">{lead.signal}</span>
      </div>
    </div>
  );
}

export function GlobalDiscoverySection() {
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const mapGroupRef = useRef(null);
  const arcRefs = useRef([]);
  const pinRefs = useRef([]);
  const sizeRef = useRef({ w: 0, h: 0 });
  const elapsedRef = useRef(0);

  const [phase, setPhase] = useState({ scene: 0, arrived: false });
  const [isPlaying, setIsPlaying] = useState(false);

  const renderFrame = useCallback(() => {
    const { w, h } = sizeRef.current;
    if (!w || !mapGroupRef.current) return;

    const { scene, t } = reducedMotion
      ? { scene: 0, t: 0 }
      : getSceneAt(elapsedRef.current);

    const isMobile = w < 640;
    const cam = getCamera(scene, t, isMobile ? 2.6 : 2.1);
    const scale = Math.min(w / MAP_WIDTH, h / MAP_HEIGHT) * cam.k;
    const offsetX = isMobile ? 0 : Math.min(cam.k - 1, 1) * w * 0.12;
    const clamp = (val, view, content) =>
      content <= view ? (view - content) / 2 : Math.min(0, Math.max(view - content, val));

    const tx = clamp(w / 2 - offsetX - cam.x * scale, w, MAP_WIDTH * scale);
    const ty = clamp(h / 2 - cam.y * scale, h, MAP_HEIGHT * scale);

    mapGroupRef.current.setAttribute(
      "transform",
      `translate(${tx} ${ty}) scale(${scale})`
    );

    PROSPECTS.forEach((prospect, idx) => {
      const el = pinRefs.current[idx];
      if (!el) return;
      el.style.transform = `translate3d(${tx + prospect.at.x * scale}px, ${ty + prospect.at.y * scale}px, 0)`;
    });

    arcRefs.current.forEach((el, idx) => {
      if (!el) return;
      const progress =
        scene === 4 || scene > idx + 2
          ? 1
          : scene === idx + 2
            ? smoothStep(Math.min(t / PAN_DURATION, 1))
            : 0;
      el.style.strokeDashoffset = 1 - progress;
      el.style.opacity = progress ? (scene === 4 ? 0.3 : 0.55) : 0;
    });

    const arrived = t >= PAN_DURATION;
    setPhase((prev) =>
      prev.scene === scene && prev.arrived === arrived ? prev : { scene, arrived }
    );
  }, [reducedMotion]);

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      sizeRef.current = {
        w: entry.contentRect.width,
        h: entry.contentRect.height,
      };
      renderFrame();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [renderFrame]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    let visible = false;
    const syncPlaying = () => setIsPlaying(visible && !document.hidden);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        syncPlaying();
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    document.addEventListener("visibilitychange", syncPlaying);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlaying);
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || reducedMotion) return undefined;
    let rafId;
    let lastTime;
    const tick = (now) => {
      if (lastTime !== undefined) {
        elapsedRef.current += Math.min(now - lastTime, 50);
      }
      lastTime = now;
      renderFrame();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, reducedMotion, renderFrame]);

  const { scene, arrived } = phase;
  const activeLead = arrived && scene >= 1 && scene <= 3 ? PROSPECTS[scene - 1] : null;
  const isPinVisible = (idx) =>
    reducedMotion || scene > idx + 1 || (scene === idx + 1 && arrived);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="gd-title"
      className={`relative z-10 overflow-hidden bg-background px-5 py-14 font-body sm:px-gutter md:py-20 ${isPlaying ? "" : "gd-paused"
        }`}
    >
      <style>{PULSE_CSS}</style>

      <div className="mx-auto max-w-[1160px]">
        <h2 className="mb-6 max-w-[680px] text-left font-heading text-[1.75rem] font-medium leading-[1.12] tracking-[-0.03em] text-heading sm:mb-8 sm:text-[2.25rem]">
          Meet the workforce behind your next stage of growth
        </h2>

        <div className="relative overflow-hidden border border-default bg-white">
          {/* Unified violet ambient wash fading gently to the edge of the map */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(54% 110% at 4% 0%, rgba(98,70,229,0.44) 0%, rgba(124,96,245,0.24) 38%, rgba(186,170,255,0.10) 68%, rgba(255,255,255,0) 100%), radial-gradient(40% 65% at 24% 100%, rgba(214,250,135,0.10) 0%, rgba(255,255,255,0) 70%)",
            }}
          />

          {/* Isometric hero cubes scaled slightly smaller and fading cleanly before the map pins */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              maskImage:
                "radial-gradient(58% 112% at 8% 6%, #000 0%, rgba(0,0,0,0.7) 42%, rgba(0,0,0,0.16) 70%, transparent 95%)",
              WebkitMaskImage:
                "radial-gradient(58% 112% at 8% 6%, #000 0%, rgba(0,0,0,0.7) 42%, rgba(0,0,0,0.16) 70%, transparent 95%)",
            }}
          >
            <div className="absolute -left-24 -top-12 origin-top-left scale-[0.62] opacity-95">
              <CubeTexture />
            </div>
          </div>

          {/* Gentle bottom white fade */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-white/80 via-white/30 to-transparent"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] lg:items-stretch">
            {/* Left column: editorial copy */}
            <div className="relative flex flex-col justify-center p-7 sm:p-10 lg:p-12">
              <div className="relative z-10">
                {/* <span className="inline-flex w-fit items-center gap-1.5 rounded-pill border border-brand/15 bg-white/85 px-3 py-1 text-[12px] font-semibold text-brand shadow-[0_2px_10px_rgba(98,70,229,0.08)] backdrop-blur-sm">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                Global Discovery
              </span> */}

              <h2
                id="gd-title"
                className="mt-5 font-heading text-[1.9rem] font-medium leading-[1.08] tracking-[-0.03em] text-heading sm:text-[2.25rem]"
              >
                Your next customer could be{" "}
                <span className="text-brand">anywhere.</span>
              </h2>

              <p className="mt-4 max-w-[380px] text-[15px] leading-6 text-secondary">
                Briefberry continuously discovers relevant businesses, identifies
                decision-makers and uncovers new opportunities across the world.
              </p>

              <p className="mt-6 flex items-center gap-2 text-[13px] font-medium text-heading">
                <span className="h-2 w-2 rounded-full bg-accent ring-1 ring-[#201B30]/30" />
                {reducedMotion || (scene === 4 && arrived)
                  ? "3 qualified prospects discovered"
                  : "Searching for your ideal customers..."}
              </p>
            </div>
          </div>

          {/* Right column: animated world map */}
          <div className="relative flex flex-col justify-center border-t border-default p-4 sm:p-6 lg:border-t-0">
            <div
              ref={viewportRef}
              aria-hidden="true"
              className="relative mx-auto aspect-[4/3] w-full overflow-hidden sm:aspect-[1.65/1]"
            >
              <svg
                className="absolute inset-0 h-full w-full"
                style={{
                  maskImage:
                    "linear-gradient(90deg,transparent 0%,#000 18%,#000 90%,transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(90deg,transparent 0%,#000 18%,#000 90%,transparent 100%)",
                }}
              >
                <g ref={mapGroupRef}>
                  <path
                    d={WORLD_DOTS_PATH}
                    stroke="#D5D2DF"
                    strokeWidth="0.3"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {CITY_HALOS.map((d, idx) => (
                    <path
                      key={PROSPECTS[idx].id}
                      d={d}
                      stroke="#6246E5"
                      strokeWidth="0.34"
                      strokeLinecap="round"
                      fill="none"
                      style={{
                        opacity: scene === idx + 1 && arrived ? 0.55 : 0,
                        transition: "opacity .9s",
                      }}
                    />
                  ))}
                  {ROUTE_ARCS.map((d, idx) => (
                    <path
                      key={d}
                      ref={(el) => {
                        arcRefs.current[idx] = el;
                      }}
                      d={d}
                      pathLength="1"
                      fill="none"
                      stroke="#6246E5"
                      strokeWidth="0.12"
                      style={{ strokeDasharray: 1, strokeDashoffset: 1, opacity: 0 }}
                    />
                  ))}
                </g>
              </svg>

              {PROSPECTS.map((prospect, idx) => (
                <div
                  key={prospect.id}
                  ref={(el) => {
                    pinRefs.current[idx] = el;
                  }}
                  className="absolute left-0 top-0 h-0 w-0"
                >
                  <AnimatePresence>
                    {isPinVisible(idx) && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.5 }}
                      >
                        {scene === idx + 1 && (
                          <span className="gd-pulse absolute -left-8 -top-8 h-16 w-16 rounded-full border border-brand bg-brand/10" />
                        )}

                        {scene === idx + 1 && (
                          <ul className="absolute left-0 top-3 -translate-x-1/2 space-y-1 sm:-top-11 sm:left-auto sm:right-7 sm:translate-x-0">
                            {prospect.signals.map((signalText, sIdx) => (
                              <motion.li
                                key={signalText}
                                initial={{ opacity: 0, x: 8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.3 + sIdx * 0.6, duration: 0.45 }}
                                className="ml-auto flex w-max items-center gap-1.5 rounded-md border border-default bg-white/95 px-2 py-1 text-[11px] text-heading shadow-sm"
                              >
                                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                                {signalText}
                              </motion.li>
                            ))}
                          </ul>
                        )}

                        <motion.div
                          initial={{ scale: 0.6 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.5, ease: "easeOut" }}
                          style={{ originY: 1 }}
                          className="absolute -left-5 -top-[48px] h-[48px] w-10"
                        >
                          <svg viewBox="0 0 48 60" className="absolute inset-0 drop-shadow-md">
                            <path
                              d="M24 59C18 50 2 39 2 24a22 22 0 1 1 44 0c0 15-16 26-22 35Z"
                              fill="#fff"
                              stroke="#E6E0FF"
                            />
                          </svg>
                          <img
                            src={prospect.avatar}
                            alt=""
                            className="absolute left-[6px] top-[6px] h-[28px] w-[28px] rounded-full object-cover"
                          />
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            <div
              aria-hidden="true"
              className="pointer-events-none relative mx-auto mt-3 h-36 max-w-[228px] sm:absolute sm:bottom-8 sm:right-8 sm:mt-0 sm:h-auto sm:w-[228px]"
            >
              <AnimatePresence>
                {!reducedMotion && activeLead && (
                  <motion.div
                    key={activeLead.id}
                    className="sm:static"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: CARD_FADE / 1000 }}
                  >
                    <LeadCard lead={activeLead} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {reducedMotion && (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {PROSPECTS.map((prospect) => (
                  <LeadCard key={prospect.id} lead={prospect} />
                ))}
              </div>
            )}

            {/* <p className="mt-3 text-right text-[11px] text-heading/45">
              Illustrative product demonstration with fictional prospects.
            </p> */}
          </div>
        </div>

        <ul className="sr-only">
          {!reducedMotion &&
            PROSPECTS.map((prospect) => (
              <li key={prospect.id}>
                {`${prospect.name}, ${prospect.role}, ${prospect.city}. ${prospect.match}% ICP match. ${prospect.signal}. ${prospect.signals.join(", ")}.`}
              </li>
            ))}
        </ul>
        </div>
      </div>
    </section>
  );
}

export default GlobalDiscoverySection;
