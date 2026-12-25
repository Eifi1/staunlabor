/**
 * The drawings of the cracking joint's page: `JointView`, `PullChart`, `CamerasChart`. The page (`knucklecrack-page.tsx`)
 * holds the state and the play, `knucklecrack-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/knucklecrack.ts`), but for the cameras' in the last chart, which the engine's test has.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AIR_PA,
  CUP_MM,
  dropPa,
  EDGE_RAD,
  HEAD_MM,
  JUMP_MM,
  PULL_N,
  TEAR_PA,
  type Joint,
  type KnuckleFigures,
} from "./simulate/knucklecrack";
import { STAGE, VIEW_FRAME } from "./stage";

const FLUID_HUE = 1;
const CRACK_HUE = 3;

/** The scene in its own units: the joint cut open lengthwise, the hand at the left, the finger at the right. */
const SCENE = { width: 560, height: 300, middle: 150, scale: 17, headRight: 240, handLeft: 20, bone: 205 };
/** The fluid in so many strips, each with its own pressure; and how far the cavity may reach, radians. */
const STRIPS = 24;
const CAVITY_MOST = 0.72;
/** The cavity's half width as a share of the gap, so that a film of fluid stays on both bones. */
const CAVITY_HALF = 0.42;

const headX = SCENE.headRight - HEAD_MM * SCENE.scale;

/** From the head's middle at an angle and a distance, mm, to a point of the drawing. */
function at(angle: number, mm: number): string {
  const x = headX + mm * Math.cos(angle) * SCENE.scale;
  const y = SCENE.middle + mm * Math.sin(angle) * SCENE.scale;
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

/** How far the cup is from the head's middle at an angle, mm: its own middle lies `CUP − HEAD − gap` behind. */
function cupMm(angle: number, gap: number): number {
  const behind = CUP_MM - HEAD_MM - gap;
  return Math.sqrt(CUP_MM ** 2 - (behind * Math.sin(angle)) ** 2) - behind * Math.cos(angle);
}

const angles = (from: number, to: number, steps: number) =>
  Array.from({ length: steps + 1 }, (_, k) => from + ((to - from) * k) / steps);

/** The fluid between the bones, the darker the lower its pressure; once there is gas, all alike. */
function Fluid({ joint, gap, torn }: { joint: Joint; gap: number; torn: boolean }) {
  const hue = useChartHue();
  const edges = angles(-EDGE_RAD, EDGE_RAD, STRIPS);
  return (
    <g>
      {edges.slice(1).map((to, k) => {
        const from = edges[k];
        const drop = torn ? 0 : dropPa(joint.pull_n, joint.gap_mm, (from + to) / 2) / (AIR_PA - TEAR_PA);
        const corners = [at(from, HEAD_MM), at(to, HEAD_MM), at(to, cupMm(to, gap)), at(from, cupMm(from, gap))];
        return (
          <polygon
            key={k}
            points={corners.join(" ")}
            fill={hue(FLUID_HUE)}
            fillOpacity={0.18 + 0.77 * Math.min(1, drop)}
          />
        );
      })}
    </g>
  );
}

/** The gas between the bones: the ball's volume pressed flat, no farther than the drawing's edge. */
function Cavity({ gas, gap }: { gas: number; gap: number }) {
  const thick = Math.min(gas, gap / 2);
  const reach = Math.min(CAVITY_MOST, Math.sqrt(gas ** 3 / thick) / HEAD_MM);
  const half = CAVITY_HALF * Math.min(1, gas / (gap / 2));
  const side = (way: 1 | -1) =>
    angles(-1, 1, 24).map((u) => {
      const angle = u * reach;
      const depth = 0.5 + way * half * Math.sqrt(Math.max(0, 1 - u * u));
      return at(angle, HEAD_MM + depth * (cupMm(angle, gap) - HEAD_MM));
    });
  return (
    <polygon
      points={[...side(1), ...side(-1).reverse()].join(" ")}
      fill="var(--bg-surface-2)"
      stroke="currentColor"
      strokeWidth={1.5}
    />
  );
}

function Bones({ gap }: { gap: number }) {
  const { handLeft, middle, scale, headRight, bone } = SCENE;
  const cup = angles(-EDGE_RAD, EDGE_RAD, 24).map((angle) => at(angle, cupMm(angle, gap)));
  const end = headRight + gap * scale + bone;
  const [x, y] = cup[0].split(",").map(Number);
  const low = 2 * middle - y;
  const radius = HEAD_MM * scale;
  const neck = { x: headX - 80, half: 54 };
  const style = { fill: "currentColor", fillOpacity: 0.2, stroke: "currentColor", strokeWidth: 1.5 };
  return (
    <g>
      <path
        d={`M ${handLeft} ${middle - neck.half} L ${neck.x} ${middle - neck.half} Q ${headX - 40} ${middle - radius} ${headX} ${middle - radius} A ${radius} ${radius} 0 0 1 ${headX} ${middle + radius} Q ${headX - 40} ${middle + radius} ${neck.x} ${middle + neck.half} L ${handLeft} ${middle + neck.half} Z`}
        {...style}
      />
      <path
        d={`M ${cup.join(" L ")} Q ${x + 50} ${low} ${x + 90} ${middle + 44} L ${end} ${middle + 44} L ${end} ${middle - 44} L ${x + 90} ${middle - 44} Q ${x + 50} ${y} ${x} ${y} Z`}
        {...style}
      />
    </g>
  );
}

/** The pull as an arrow at the finger's end, as long as it is strong. */
function PullArrow({ pull, gap }: { pull: number; gap: number }) {
  const hue = useChartHue();
  if (pull <= 0) return null;
  const from = SCENE.headRight + gap * SCENE.scale + SCENE.bone + 3;
  const to = from + 14 + (pull / PULL_N[1]) * 38;
  const y = SCENE.middle;
  return (
    <g stroke={hue(CRACK_HUE)} fill={hue(CRACK_HUE)}>
      <line x1={from} y1={y} x2={to - 8} y2={y} strokeWidth={4} />
      <polygon points={`${to},${y} ${to - 11},${y - 8} ${to - 11},${y + 8}`} />
    </g>
  );
}

/** The joint cut open: the head of the hand's bone, the cup of the finger's, the fluid between them and the gas in it. */
export function JointView({ joint, now }: { joint: Joint; now: KnuckleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.knucklecrack.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.knucklecrack.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Fluid joint={joint} gap={now.gap_mm} torn={now.gas_mm > 0} />
      <Bones gap={now.gap_mm} />
      {now.gas_mm > 0 && <Cavity gas={now.gas_mm} gap={now.gap_mm} />}
      <PullArrow pull={joint.pull_n} gap={now.gap_mm} />
      {now.state === "cracks" && (
        <text x={410} y={68} fontSize={26} fontWeight={700} textAnchor="middle" fill={hue(CRACK_HUE)}>
          {s("crack")}
        </text>
      )}
      <text x={SCENE.width - 8} y={24} fontSize={15} textAnchor="end" className="fill-current">
        {s("pull", { n: formatNumber(joint.pull_n, 0, locale) })}
      </text>
      <text x={8} y={24} fontSize={13} className="fill-current">
        {s("hand")}
      </text>
      <text x={SCENE.width - 8} y={SCENE.height - 12} fontSize={13} textAnchor="end" className="fill-current">
        {s("finger")}
      </text>
      <text x={8} y={SCENE.height - 12} fontSize={13} className="fill-current">
        {s("gap", { mm: formatNumber(now.gap_mm, 2, locale) })}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 210, left: 34, right: 308, top: 46, base: 172, mostMm: 3 };

/** How wide the joint stands over the pull: the first time with the jump, the second time without; the dot is now. */
export function PullChart({ joint, now }: { joint: Joint; now: KnuckleFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.knucklecrack.chart.${key}`);
  const x = (pull: number) => CHART.left + (pull / PULL_N[1]) * (CHART.right - CHART.left);
  const y = (mm: number) => CHART.base - (mm / CHART.mostMm) * (CHART.base - CHART.top);
  const [rest, open, need] = [joint.gap_mm, joint.gap_mm + JUMP_MM, now.needed_n];
  const line = (points: [number, number][]) =>
    points.map(([n, mm]) => `${x(n).toFixed(1)},${y(mm).toFixed(1)}`).join(" ");
  const first = line([
    [0, rest],
    [need, rest],
    [need, open],
    [PULL_N[1], open],
  ]);
  const again = line([
    [0, rest],
    [need, open],
  ]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.knucklecrack.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3].map((mm) => (
        <g key={mm}>
          <line
            x1={CHART.left}
            y1={y(mm)}
            x2={CHART.right}
            y2={y(mm)}
            stroke="currentColor"
            strokeOpacity={mm ? 0.2 : 1}
          />
          <text x={CHART.left - 9} y={y(mm) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {mm}
          </text>
        </g>
      ))}
      {[0, 40, 80, 120].map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      <polyline points={again} fill="none" stroke={hue(FLUID_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <polyline points={first} fill="none" stroke={hue(CRACK_HUE)} strokeWidth={2} />
      <circle cx={x(joint.pull_n)} cy={y(now.gap_mm)} r={4.5} fill="currentColor" />
      <text x={6} y={14} fontSize={10} className="fill-current">
        {c("gap")}
      </text>
      <line x1={CHART.left} y1={29} x2={CHART.left + 18} y2={29} stroke={hue(CRACK_HUE)} strokeWidth={2} />
      <text x={CHART.left + 23} y={32} fontSize={10} className="fill-current">
        {c("first")}
      </text>
      <line x1={172} y1={29} x2={190} y2={29} stroke={hue(FLUID_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      <text x={195} y={32} fontSize={10} className="fill-current">
        {c("again")}
      </text>
      <text x={CHART.right} y={CHART.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {c("pull")}
      </text>
    </svg>
  );
}

/** How long one picture lasts, ms: the MRI film's, X-ray film's, the ultrasounds' of 2016 and 2014; how long the whole crack
 *  does; and the 1200 pictures a second Chandran Suja and Barakat quote as needed. */
const PICTURES = [
  ["mri", 310],
  ["crack", 10],
  ["xray", 8.3],
  ["ultrasound", 4.3],
  ["needed", 0.8],
  ["fastest", 0.07],
] as const;
const CAMERAS = { width: 320, left: 10, right: 304, top: 14, row: 32, from: 0.01, to: 1000 };

/** Two digits below a tenth, one below ten, none above. */
function pictureDigits(ms: number): number {
  if (ms < 0.1) return 2;
  return ms < 10 ? 1 : 0;
}

/** The cameras' pictures against the crack, on a scale where each mark is ten times the last. */
export function CamerasChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.knucklecrack.cameras.${key}`);
  const x = (ms: number) =>
    CAMERAS.left +
    (Math.log10(ms / CAMERAS.from) / Math.log10(CAMERAS.to / CAMERAS.from)) * (CAMERAS.right - CAMERAS.left);
  const base = CAMERAS.top + PICTURES.length * CAMERAS.row;
  return (
    <svg
      viewBox={`0 0 ${CAMERAS.width} ${base + 34}`}
      role="img"
      aria-label={t("experiments.knucklecrack.view_cameras")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PICTURES.map(([key, ms], k) => {
        const y = CAMERAS.top + k * CAMERAS.row;
        return (
          <g key={key}>
            <text x={CAMERAS.left} y={y + 7} fontSize={10} className="fill-current">
              {`${c(key)}: ${formatNumber(ms, pictureDigits(ms), locale)} ms`}
            </text>
            <rect
              x={CAMERAS.left}
              y={y + 11}
              width={x(ms) - CAMERAS.left}
              height={9}
              fill={hue(key === "crack" ? CRACK_HUE : FLUID_HUE)}
            />
          </g>
        );
      })}
      <line x1={CAMERAS.left} y1={base} x2={CAMERAS.right} y2={base} stroke="currentColor" />
      {[0.1, 1, 10, 100, 1000].map((ms) => (
        <g key={ms}>
          <line x1={x(ms)} y1={base} x2={x(ms)} y2={base + 4} stroke="currentColor" />
          <text x={x(ms)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(ms, ms < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={CAMERAS.right} y={base + 28} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}
