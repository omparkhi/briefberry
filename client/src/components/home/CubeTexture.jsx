import { CUBES, CUBE_SIZE as S } from "../../data/cubes.js";

const A = S * 0.866; // half the cube width

const TOP = [[0, -S], [A, -S / 2], [0, 0], [-A, -S / 2]];
const LEFT = [[-A, -S / 2], [0, 0], [0, S], [-A, S / 2]];
const RIGHT = [[0, 0], [A, -S / 2], [A, S / 2], [0, S]];

const toPoints = (cx, cy, face) =>
  face.map(([x, y]) => `${(cx + x).toFixed(1)},${(cy + y).toFixed(1)}`).join(" ");

export default function CubeTexture() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1632 520"
      width="1632"
      height="520"
      className="block max-w-none"
    >
      {CUBES.map(([cx, cy]) => (
        <g key={`${cx}-${cy}`} className="stroke-white/60">
          <polygon points={toPoints(cx, cy, TOP)} className="fill-white/45" />
          <polygon points={toPoints(cx, cy, LEFT)} className="fill-white/[0.16]" />
          <polygon points={toPoints(cx, cy, RIGHT)} className="fill-brand-tint/30" />
        </g>
      ))}
    </svg>
  );
}
