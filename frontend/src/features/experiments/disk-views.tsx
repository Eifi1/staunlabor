/**
 * The drawings of the disk exhibit's page: `SideView`, `TopView`, `Views`.
 *
 * Apart from `disk-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `disk-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { type Disc } from "./simulate/disk";
import { STAGE, VIEW_FRAME } from "./stage";

/** Both views at 2000 px a metre: the largest disc, 5 cm, a hundred px across its radius. */
const PX_PER_M = 2000;
/** The side view: seen 20° from above, the plate's middle here. */
const SIDE_VIEW = { width: 320, height: 190, x: 160, y: 128, elevation: (20 * Math.PI) / 180 } as const;
const TOP_VIEW = { size: 260, centre: 130 } as const;
/** The mirror plate, drawn flat (the model's plane), 6.2 cm in radius. */
const PLATE_M = 0.062;
/** The disc is drawn a tenth of its radius thick; the model takes it thin. */
const THICKNESS = 0.1;
const RIM_POINTS = 48;
/** Above this sweep in a frame the disc is drawn in several places at once, as the eye sees it, rad. */
const BLUR_RAD = 0.6;
const GHOSTS = 8;

const DISC_HUE = 0;
export const CONTACT_HUE = 2;
const MARK_HUE = 6;

type Vec = [number, number, number];

/** The disc's rim, bottom face and top face, in the room, at its tilt and the contact's azimuth. */
function rims(d: Disc, tilt: number, phi: number): { bottom: Vec[]; top: Vec[]; centre: Vec; normal: Vec } {
  const a = d.radius_m;
  const [sa, ca, sp, cp] = [Math.sin(tilt), Math.cos(tilt), Math.sin(phi), Math.cos(phi)];
  const normal: Vec = [sa * cp, sa * sp, ca];
  const down: Vec = [ca * cp, ca * sp, -sa];
  const across: Vec = [-sp, cp, 0];
  const centre: Vec = [0, 0, a * sa];
  const h = THICKNESS * a;
  const ring = (lift: number) =>
    Array.from({ length: RIM_POINTS }, (_, k): Vec => {
      const th = (2 * Math.PI * k) / RIM_POINTS;
      const [c, s] = [Math.cos(th), Math.sin(th)];
      return [0, 1, 2].map((i) => centre[i] + lift * normal[i] + a * (c * down[i] + s * across[i])) as Vec;
    });
  return {
    bottom: ring(0),
    top: ring(h),
    centre: [centre[0] + h * normal[0], centre[1] + h * normal[1], centre[2] + h * normal[2]],
    normal,
  };
}

/** A point of the top face's rim `angle` round from the contact's side: where the mark ends. */
function rimPoint(d: Disc, tilt: number, phi: number, angle: number): Vec {
  const a = d.radius_m;
  const [sa, ca, sp, cp] = [Math.sin(tilt), Math.cos(tilt), Math.sin(phi), Math.cos(phi)];
  const h = THICKNESS * a;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [
    h * sa * cp + a * (c * ca * cp - s * sp),
    h * sa * sp + a * (c * ca * sp + s * cp),
    a * sa + h * ca - a * c * sa,
  ];
}

const side = ([x, y, z]: Vec): [number, number] => [
  SIDE_VIEW.x + x * PX_PER_M,
  SIDE_VIEW.y - (z * Math.cos(SIDE_VIEW.elevation) + y * Math.sin(SIDE_VIEW.elevation)) * PX_PER_M,
];
const above = ([x, y]: Vec): [number, number] => [TOP_VIEW.centre + x * PX_PER_M, TOP_VIEW.centre - y * PX_PER_M];
const points = (list: [number, number][]) => list.map((p) => p.join(",")).join(" ");

/** The convex hull of points on the screen (Andrew's monotone chain): the disc's outline seen from the side. */
function hull(list: [number, number][]): [number, number][] {
  const sorted = [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (run: [number, number][]) => {
    const out: [number, number][] = [];
    for (const p of run) {
      while (out.length >= 2 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** The pose the views draw: tilt, the contact's azimuth, the mark's, and how far the contact swept in a frame. */
export interface Pose {
  tilt: number;
  phi: number;
  mark: number;
  sweep: number;
}

/** The angles at which a sweep is drawn: the pose's own, and ghosts behind it while it is a blur. */
function ghostAngles(p: Pose): number[] {
  if (p.sweep < BLUR_RAD) return [];
  const span = Math.min(p.sweep, 2 * Math.PI);
  return Array.from({ length: GHOSTS }, (_, k) => p.phi - (span * (k + 1)) / (GHOSTS + 1));
}

/** The disc from the side, a little from above, on its flat plate; while too fast for the eye, in several places. */
function SideView({ disc, pose }: { disc: Disc; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = rims(disc, pose.tilt, pose.phi);
  const outline = hull([...r.bottom, ...r.top].map(side));
  const contact: Vec = [
    disc.radius_m * Math.cos(pose.tilt) * Math.cos(pose.phi),
    disc.radius_m * Math.cos(pose.tilt) * Math.sin(pose.phi),
    0,
  ];
  const contactDot = <circle cx={side(contact)[0]} cy={side(contact)[1]} r={3.5} fill={hue(CONTACT_HUE)} />;
  const behind = Math.sin(pose.phi) > 0;
  const plateRx = PLATE_M * PX_PER_M;
  return (
    <svg
      viewBox={`0 0 ${SIDE_VIEW.width} ${SIDE_VIEW.height}`}
      role="img"
      aria-label={t("experiments.disk.side_view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ellipse
        cx={SIDE_VIEW.x}
        cy={SIDE_VIEW.y}
        rx={plateRx}
        ry={plateRx * Math.sin(SIDE_VIEW.elevation)}
        fill="currentColor"
        fillOpacity={0.1}
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      {ghostAngles(pose).map((phi) => (
        <polygon
          key={phi}
          points={points(hull([...rims(disc, pose.tilt, phi).bottom, ...rims(disc, pose.tilt, phi).top].map(side)))}
          fill={hue(DISC_HUE)}
          fillOpacity={0.06}
          stroke={hue(DISC_HUE)}
          strokeOpacity={0.25}
        />
      ))}
      {behind && contactDot}
      <polygon
        points={points(outline)}
        fill={hue(DISC_HUE)}
        fillOpacity={0.35}
        stroke={hue(DISC_HUE)}
        strokeLinejoin="round"
      />
      <polygon
        points={points(r.top.map(side))}
        fill={hue(DISC_HUE)}
        fillOpacity={0.25}
        stroke={hue(DISC_HUE)}
        strokeOpacity={0.7}
      />
      <line
        x1={side(r.centre)[0]}
        y1={side(r.centre)[1]}
        x2={side(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[0]}
        y2={side(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[1]}
        stroke={hue(MARK_HUE)}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {!behind && contactDot}
    </svg>
  );
}

/** The disc from straight above: the circle its contact runs round, the contact, and the mark on its face. */
function TopView({ disc, pose }: { disc: Disc; pose: Pose }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = rims(disc, pose.tilt, pose.phi);
  const ring = disc.radius_m * Math.cos(pose.tilt);
  const at = (phi: number): Vec => [ring * Math.cos(phi), ring * Math.sin(phi), 0];
  const [cx, cy] = above(at(pose.phi));
  const span = Math.min(pose.sweep, 2 * Math.PI);
  const sweep =
    span >= 2 * Math.PI - 1e-9 ? null : Array.from({ length: 33 }, (_, k) => above(at(pose.phi - (span * k) / 32)));
  const c = TOP_VIEW.centre;
  return (
    <svg
      viewBox={`0 0 ${TOP_VIEW.size} ${TOP_VIEW.size}`}
      role="img"
      aria-label={t("experiments.disk.top_view")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      <circle
        cx={c}
        cy={c}
        r={PLATE_M * PX_PER_M}
        fill="currentColor"
        fillOpacity={0.1}
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      <polygon points={points(r.top.map(above))} fill={hue(DISC_HUE)} fillOpacity={0.3} stroke={hue(DISC_HUE)} />
      <circle
        cx={c}
        cy={c}
        r={ring * PX_PER_M}
        fill="none"
        stroke={hue(CONTACT_HUE)}
        strokeOpacity={0.6}
        strokeDasharray="4 4"
      />
      {pose.sweep > 0 &&
        (sweep === null ? (
          <circle
            cx={c}
            cy={c}
            r={ring * PX_PER_M}
            fill="none"
            stroke={hue(CONTACT_HUE)}
            strokeWidth={6}
            strokeOpacity={0.45}
          />
        ) : (
          <polyline
            points={points(sweep)}
            fill="none"
            stroke={hue(CONTACT_HUE)}
            strokeWidth={6}
            strokeOpacity={0.45}
            strokeLinecap="round"
          />
        ))}
      <line
        x1={above(r.centre)[0]}
        y1={above(r.centre)[1]}
        x2={above(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[0]}
        y2={above(rimPoint(disc, pose.tilt, pose.phi, pose.mark - pose.phi))[1]}
        stroke={hue(MARK_HUE)}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={4.5} fill={hue(CONTACT_HUE)} />
    </svg>
  );
}

export function Views({ disc, pose }: { disc: Disc; pose: Pose }) {
  return (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,32fr)_minmax(0,26fr)] sm:items-center">
      <SideView disc={disc} pose={pose} />
      <TopView disc={disc} pose={pose} />
    </div>
  );
}
