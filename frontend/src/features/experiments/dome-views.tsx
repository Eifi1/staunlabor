/**
 * The drawings of the stone dome's page: `DomeView`, `SectionView`, `TrickView`. The page (`dome-page.tsx`) holds the
 * state and the play, `dome-sections.tsx` the text below it. Every number drawn is the port's (`simulate/dome.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, forces, type Dome, type Figures } from "./simulate/dome";
import { STAGE, VIEW_FRAME } from "./stage";

const PULL_HUE = 4;
const PRESS_HUE = 2;
const IRON_HUE = 1;

const radians = (deg: number) => (deg * Math.PI) / 180;
const place = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The scene in its own units: the dome's middle, where its foot stands, its drawn radius, how far it is seen from above. */
const SCENE = { width: 560, height: 324, x: 280, ground: 288, r: 190, tilt: radians(20) };
/** A course of stones is about this high and a stone this wide; a crack opens every second stone, degrees. */
const COURSE_DEG = 7.5;
const STONE_DEG = 15;
const CRACK_DEG = 30;
/** Half a crack's drawn width at its widest, and the way down the dome over which it gets there, degrees. */
const CRACK = { half: 2.6, over: 30 };
/** Iron rings drawn over the part that is pulled, the one at the foot among them. */
const RINGS = 3;

/** The dome's middle on the drawing: its foot always stands on the same line. */
const middleY = (dome: Dome) => SCENE.ground + SCENE.r * Math.cos(radians(dome.foot_deg) + SCENE.tilt);

/** A point of the dome on the drawing, `down` from the crown and `round` from the front, degrees. */
function onDome(dome: Dome, down: number, round: number): [number, number] {
  const [phi, turn] = [radians(down), radians(round)];
  const up = Math.cos(phi) * Math.cos(SCENE.tilt) - Math.sin(phi) * Math.cos(turn) * Math.sin(SCENE.tilt);
  return [SCENE.x + SCENE.r * Math.sin(phi) * Math.sin(turn), middleY(dome) - SCENE.r * up];
}

/** How far round a ring is seen before it turns to the back, degrees from the front. */
function seenDeg(down: number): number {
  const phi = radians(down);
  if (phi <= SCENE.tilt) return 180;
  return (Math.acos(-Math.tan(SCENE.tilt) / Math.tan(phi)) * 180) / Math.PI;
}

/** The points along a ring from `from` to `to` round the dome. */
function along(dome: Dome, down: number, from: number, to: number, steps: number): string[] {
  return Array.from({ length: steps + 1 }, (_, k) => place(...onDome(dome, down, from + ((to - from) * k) / steps)));
}

/** The dome's courses of stones, each coloured by what it bears round the dome, its joints staggered. */
function Stones({ dome }: { dome: Dome }) {
  const hue = useChartHue();
  const span = dome.foot_deg - dome.hole_deg;
  const courses = Math.max(2, Math.round(span / COURSE_DEG));
  const edge = (k: number) => dome.hole_deg + (span * k) / courses;
  const loads = Array.from({ length: courses }, (_, k) => forces(dome, edge(k + 0.5)).hoop_kpa);
  const most = Math.max(...loads.map(Math.abs));
  return (
    <g strokeWidth={0.7}>
      {loads.map((load, k) => {
        const [top, foot] = [edge(k), edge(k + 1)];
        const seen = seenDeg((top + foot) / 2);
        const first = (k % 2) * (STONE_DEG / 2) - 180;
        return Array.from({ length: 360 / STONE_DEG }, (_, i) => first + i * STONE_DEG)
          .filter((from) => Math.abs(from + STONE_DEG / 2) <= seen)
          .map((from) => (
            <polygon
              key={`${k}:${from}`}
              points={[
                ...along(dome, top, from, from + STONE_DEG, 3),
                ...along(dome, foot, from + STONE_DEG, from, 3),
              ].join(" ")}
              fill={hue(load > 0 ? PULL_HUE : PRESS_HUE)}
              fillOpacity={0.15 + (0.7 * Math.abs(load)) / most}
              stroke="currentColor"
              strokeOpacity={0.6}
            />
          ));
      })}
    </g>
  );
}

/** The cracks from the ring where the pull begins down to the foot. */
function Cracks({ dome, from }: { dome: Dome; from: number }) {
  const seen = seenDeg(dome.foot_deg);
  const wide = CRACK.half * Math.min(1, (dome.foot_deg - from) / CRACK.over);
  return (
    <g fill="currentColor">
      {Array.from({ length: 360 / CRACK_DEG }, (_, i) => i * CRACK_DEG - 180)
        .filter((round) => Math.abs(round) < seen)
        .map((round) => {
          const middle = (from + dome.foot_deg) / 2;
          return (
            <polygon
              key={round}
              points={[
                place(...onDome(dome, from, round)),
                place(...onDome(dome, middle, round + wide * 0.6)),
                ...along(dome, dome.foot_deg, round + wide, round - wide, 1),
                place(...onDome(dome, middle, round - wide * 0.6)),
              ].join(" ")}
            />
          );
        })}
    </g>
  );
}

/** Iron rings: over the part that is pulled, or one at the foot of a dome pressed all over. */
function Iron({ dome, from }: { dome: Dome; from: number | null }) {
  const hue = useChartHue();
  const at =
    from === null
      ? [dome.foot_deg]
      : Array.from({ length: RINGS }, (_, k) => from + ((dome.foot_deg - from) * (k + 1)) / RINGS);
  return (
    <g fill="none" strokeLinecap="round">
      {at.map((down, k) => {
        const seen = seenDeg(down);
        const points = along(dome, down, -seen, seen, 48).join(" ");
        return (
          <g key={k}>
            <polyline points={points} stroke="currentColor" strokeWidth={8} />
            <polyline points={points} stroke={hue(IRON_HUE)} strokeWidth={5} />
          </g>
        );
      })}
    </g>
  );
}

/** An arrow to the left or the right, its tail at `x`. */
function Outwards({ x, y, way, length }: { x: number; y: number; way: 1 | -1; length: number }) {
  const tip = x + way * length;
  return (
    <g stroke="currentColor" strokeWidth={3} fill="currentColor">
      <line x1={x} y1={y} x2={tip - way * 6} y2={y} />
      <polygon points={`${tip},${y} ${tip - way * 9},${y - 5} ${tip - way * 9},${y + 5}`} strokeWidth={1} />
    </g>
  );
}

/** What the two colours mean, at the drawing's top left. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    { key: "pressed", tone: PRESS_HUE, y: 8 },
    { key: "pulled", tone: PULL_HUE, y: 26 },
  ];
  return (
    <g>
      {rows.map((row) => (
        <g key={row.key}>
          <rect x={8} y={row.y} width={12} height={12} fill={hue(row.tone)} />
          <text x={27} y={row.y + 10.5} fontSize={13} className="fill-current">
            {t(`experiments.dome.scene.${row.key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Where the push turns into a pull: a dashed line from the dome to its angle at the right. */
function ChangeMark({ dome, deg }: { dome: Dome; deg: number }) {
  const locale = useLocale();
  const [x, y] = onDome(dome, deg, 90);
  return (
    <g>
      <line x1={x + 4} y1={y} x2={504} y2={y} stroke="currentColor" strokeDasharray="4 3" />
      <text x={552} y={y + 4.5} fontSize={13} textAnchor="end" className="fill-current">
        {`${formatNumber(deg, 1, locale)}°`}
      </text>
    </g>
  );
}

/**
 * The dome from outside and a little above, its stones coloured by what they bear round the dome: cracked where stones on
 * dry joints are pulled, or held by iron rings; arrows at the foot where a dome pressed all over pushes outwards.
 */
export function DomeView({ dome, shown, iron }: { dome: Dome; shown: Figures; iron: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const change = shown.change_deg;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.dome.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Stones dome={dome} />
      {dome.hole_deg > 0 && (
        <polygon points={along(dome, dome.hole_deg, -180, 180, 48).join(" ")} fill="currentColor" fillOpacity={0.9} />
      )}
      {!iron && change !== null && <Cracks dome={dome} from={change} />}
      {iron && <Iron dome={dome} from={change} />}
      {!iron &&
        change === null &&
        ([-1, 1] as const).map((way) => {
          const [x, y] = onDome(dome, dome.foot_deg, way * 90);
          return <Outwards key={way} x={x + way * 6} y={y} way={way} length={42} />;
        })}
      {change !== null && <ChangeMark dome={dome} deg={change} />}
      <Legend />
      <text x={8} y={SCENE.height - 9} fontSize={13} className="fill-current">
        {t("experiments.dome.scene.radius", { m: formatNumber(dome.radius_m, 1, locale) })}
      </text>
    </svg>
  );
}

/** The section in its own units: the sphere's middle and its drawn radius. */
const SECTION = { width: 480, height: 224, x: 240, y: 204, r: 150 };
/** The section's bands, on each side. */
const BANDS = 30;

/** The dome cut through its middle, its thickness to scale, coloured by what each ring bears. */
export function SectionView({ dome, shown }: { dome: Dome; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = SECTION.r / dome.radius_m;
  const at = (deg: number, r: number, side: number) =>
    place(SECTION.x + side * r * Math.sin(radians(deg)), SECTION.y - r * Math.cos(radians(deg)));
  const edges = Array.from(
    { length: BANDS + 1 },
    (_, k) => dome.hole_deg + ((dome.foot_deg - dome.hole_deg) * k) / BANDS,
  );
  const half = edges.map((deg) => (forces(dome, deg).thick_m * scale) / 2);
  const loads = edges.slice(1).map((deg, k) => forces(dome, (deg + edges[k]) / 2).hoop_kpa);
  const most = Math.max(...loads.map(Math.abs));
  const change = shown.change_deg;
  return (
    <svg
      viewBox={`0 0 ${SECTION.width} ${SECTION.height}`}
      role="img"
      aria-label={t("experiments.dome.view_section")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-1, 1].map((side) =>
        loads.map((load, k) => (
          <polygon
            key={`${side}:${k}`}
            points={[
              at(edges[k], SECTION.r + half[k], side),
              at(edges[k + 1], SECTION.r + half[k + 1], side),
              at(edges[k + 1], SECTION.r - half[k + 1], side),
              at(edges[k], SECTION.r - half[k], side),
            ].join(" ")}
            fill={hue(load > 0 ? PULL_HUE : PRESS_HUE)}
            fillOpacity={0.15 + (0.8 * Math.abs(load)) / most}
          />
        )),
      )}
      <line
        x1={SECTION.x}
        y1={SECTION.y}
        x2={SECTION.x}
        y2={SECTION.y - SECTION.r - 26}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <circle cx={SECTION.x} cy={SECTION.y} r={2.5} fill="currentColor" />
      {change !== null && (
        <>
          <line
            x1={SECTION.x}
            y1={SECTION.y}
            x2={SECTION.x + (SECTION.r + 30) * Math.sin(radians(change))}
            y2={SECTION.y - (SECTION.r + 30) * Math.cos(radians(change))}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
          <text
            x={SECTION.x + (SECTION.r + 36) * Math.sin(radians(change))}
            y={SECTION.y - (SECTION.r + 36) * Math.cos(radians(change)) + 4}
            fontSize={12}
            className="fill-current"
          >
            {`${formatNumber(change, 1, locale)}°`}
          </text>
        </>
      )}
    </svg>
  );
}

/** The trick's two charts one over the other, the crown left and the foot right. */
const TRICK = {
  width: 320,
  height: 246,
  left: 20,
  right: 300,
  push: { top: 34, base: 104 },
  ring: { mid: 176, up: 34 },
};
/** The even half sphere the trick is drawn for; the charts have no scale, so its size does not show. */
const EVEN: Dome = { radius_m: 10, foot_deg: 90, hole_deg: 0, top_m: 0.5, base_m: 0.5, density: 2000 };

/**
 * Why the foot is pulled: above, how hard the stones over a ring press outwards, growing to 51.8° and then falling to
 * nothing; below, what the ring there bears, pressed while the push grows and pulled while it falls.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const change = figures(EVEN).change_deg ?? 90;
  const x = (deg: number) => TRICK.left + (deg / 90) * (TRICK.right - TRICK.left);
  const most = forces(EVEN, change).outward_kn;
  const pull = forces(EVEN, 90).hoop_kn_m;
  const push = (deg: number) =>
    TRICK.push.base - (forces(EVEN, deg).outward_kn / most) * (TRICK.push.base - TRICK.push.top);
  const ring = (deg: number) => TRICK.ring.mid - (forces(EVEN, deg).hoop_kn_m / pull) * TRICK.ring.up;
  const curve = (y: (deg: number) => number, from: number, to: number) =>
    Array.from({ length: 41 }, (_, k) => from + ((to - from) * k) / 40).map((deg) => place(x(deg), y(deg)));
  const c = (key: string) => t(`experiments.dome.trick.${key}`);
  const parts: [number, number, number][] = [
    [0, change, PRESS_HUE],
    [change, 90, PULL_HUE],
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.dome.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(([from, to, tone]) => (
        <polygon
          key={from}
          points={[place(x(from), TRICK.ring.mid), ...curve(ring, from, to), place(x(to), TRICK.ring.mid)].join(" ")}
          fill={hue(tone)}
          fillOpacity={0.4}
          stroke={hue(tone)}
          strokeWidth={1.5}
        />
      ))}
      <polyline points={curve(push, 0, 90).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
      <line x1={x(0)} y1={TRICK.push.base} x2={x(90)} y2={TRICK.push.base} stroke="currentColor" />
      <line x1={x(0)} y1={TRICK.ring.mid} x2={x(90)} y2={TRICK.ring.mid} stroke="currentColor" />
      <line
        x1={x(change)}
        y1={TRICK.push.top}
        x2={x(change)}
        y2={TRICK.ring.mid + 34}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <text x={x(0)} y={16} fontSize={10} className="fill-current">
        {c("push")}
      </text>
      <text x={x(0)} y={128} fontSize={10} className="fill-current">
        {c("ring")}
      </text>
      <text x={x(0) + 6} y={TRICK.ring.mid - 6} fontSize={10} className="fill-current">
        {c("pressed")}
      </text>
      <text x={x(90)} y={TRICK.ring.mid + 13} fontSize={10} textAnchor="end" className="fill-current">
        {c("pulled")}
      </text>
      <text x={x(0)} y={TRICK.height - 14} fontSize={10} className="fill-current">
        {c("crown")}
      </text>
      <text x={x(change)} y={TRICK.height - 14} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(change, 1, locale)}°`}
      </text>
      <text x={x(90)} y={TRICK.height - 14} fontSize={10} textAnchor="end" className="fill-current">
        {c("foot")}
      </text>
    </svg>
  );
}
