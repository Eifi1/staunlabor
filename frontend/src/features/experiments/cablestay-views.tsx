/**
 * The drawings of the cable-stayed bridge's page: `BridgeView` and `SteelChart`.
 *
 * Apart from `cablestay-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cablestay-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/cablestay.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SPAN_TO_HEIGHT, figures, stays, type Setup, type Stay } from "./simulate/cablestay";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A force in kN below a meganewton, in MN from there on. */
export function forceText(kn: number, locale: string): string {
  if (kn < 1000) return `${formatNumber(kn, 0, locale)}${NBSP}kN`;
  return `${formatNumber(kn / 1000, kn < 10_000 ? 2 : 1, locale)}${NBSP}MN`;
}

/** The bridge in its own units: the pylon in the middle, the road at `road`, room for `tall` above it and `reach` to a side; the
 *  pressure's steps hang from `strip`, at most `depth` deep. */
const SCENE = {
  width: 440,
  height: 326,
  middle: 220,
  road: 206,
  tall: 148,
  reach: 200,
  foot: 34,
  strip: 252,
  depth: 44,
} as const;
/** The longest a cable's arrow and a weight's arrow get. */
const ARROW = { pull: 70, weight: 30, head: 7 } as const;

/** An arrow from a point, `dx` and `dy` long; one shorter than its head is a line. */
function Arrow({ x, y, dx, dy, colour }: { x: number; y: number; dx: number; dy: number; colour: string }) {
  const long = Math.hypot(dx, dy);
  const { head } = ARROW;
  const [ux, uy] = long > 0 ? [dx / long, dy / long] : [0, 0];
  const back = long > head ? head : 0;
  const [bx, by] = [x + dx - ux * back, y + dy - uy * back];
  return (
    <g>
      <line x1={x} y1={y} x2={bx} y2={by} stroke={colour} strokeWidth={3.5} />
      {back > 0 && (
        <polygon
          points={`${x + dx},${y + dy} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}`}
          fill={colour}
        />
      )}
    </g>
  );
}

/** The three forces at the outermost cable on the right: its pull, the weight it holds and its push along the road, to one scale. */
function Forces({ stay, scale }: { stay: Stay; scale: number }) {
  const hue = useChartHue();
  const { middle, road } = SCENE;
  const angle = (stay.angle_deg * Math.PI) / 180;
  const cable = Math.hypot(stay.along_m, stay.up_m) * scale;
  const pull = Math.min(ARROW.pull, 0.9 * cable, ARROW.weight / Math.sin(angle));
  const x = middle + stay.along_m * scale;
  return (
    <g data-testid="forces">
      <Arrow x={x} y={road} dx={0} dy={pull * Math.sin(angle)} colour="var(--text-primary)" />
      <Arrow x={x} y={road + 8} dx={-pull * Math.cos(angle)} dy={0} colour={hue(0)} />
      <Arrow x={x} y={road} dx={-pull * Math.cos(angle)} dy={-pull * Math.sin(angle)} colour={hue(3)} />
    </g>
  );
}

/** The pressure in the road between the cables, as steps that deepen towards the pylon, on both sides. */
function Pressure({ side, scale, full }: { side: Stay[]; scale: number; full: number }) {
  const hue = useChartHue();
  const { middle, strip, depth } = SCENE;
  return (
    <g data-testid="pressure" fill={hue(0)} fillOpacity={0.7}>
      {side.map((stay, k) => {
        const inner = k > 0 ? side[k - 1].along_m * scale : 0;
        const wide = stay.along_m * scale - inner;
        const pressed = side.slice(k).reduce((total, one) => total + one.push_kn, 0);
        const high = (depth * pressed) / full;
        return (
          <g key={stay.along_m}>
            <rect x={middle + inner} y={strip} width={wide} height={high} />
            <rect x={middle - inner - wide} y={strip} width={wide} height={high} />
          </g>
        );
      })}
    </g>
  );
}

/** What the arrows say, in words, above the bridge, and the road's pressure below it. */
function SceneWords({ setup, last }: { setup: Setup; last: Stay }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values: Record<string, string>) => t(`experiments.cablestay.scene.${key}`, values);
  const shown = figures(setup);
  const force = (kn: number) => ({ force: forceText(kn, locale) });
  const rows = [
    {
      x: 10,
      y: 18,
      colour: hue(3),
      words: s("pull", { ...force(last.pull_kn), angle: `${formatNumber(last.angle_deg, 0, locale)}°` }),
    },
    { x: 10, y: 36, colour: "var(--text-primary)", words: s("weight", force(shown.piece_kn)) },
    { x: 232, y: 36, colour: hue(0), words: s("push", force(last.push_kn)) },
  ];
  return (
    <g fontSize={13} className="fill-current">
      {rows.map(({ x, y, colour, words }) => (
        <g key={colour}>
          <rect x={x} y={y - 9} width={9} height={9} fill={colour} />
          <text x={x + 15} y={y}>
            {words}
          </text>
        </g>
      ))}
      <text x={SCENE.middle} y={317} textAnchor="middle">
        {s("deck", force(shown.deck_kn))}
      </text>
    </g>
  );
}

/** The bridge to scale, as far as it is built, the forces at its outermost cable and the pressure in its road. */
export function BridgeView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { middle, road, strip } = SCENE;
  const scale = Math.min(SCENE.tall / setup.height_m, SCENE.reach / setup.arm_m);
  const side = stays(setup);
  const last = side[side.length - 1];
  const arm = setup.arm_m * scale;
  const standing = (arm * setup.built) / setup.cables;
  const piece = arm / setup.cables;
  // The steps' measure: a finished harp on the same pylon, the hardest-pressed arrangement there is here.
  const full = figures({ ...setup, spread: 1, built: setup.cables }).deck_kn;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cablestay.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${middle - arm},${road} H${middle + arm}`}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="3 5"
      />
      <path
        data-testid="cables"
        d={side
          .flatMap((stay) =>
            [-1, 1].map(
              (way) => `M${middle + way * stay.along_m * scale},${road} L${middle},${road - stay.up_m * scale}`,
            ),
          )
          .join(" ")}
        fill="none"
        stroke={hue(3)}
        strokeWidth={1.5}
      />
      <path d={`M${middle - standing},${road} H${middle + standing}`} stroke="currentColor" strokeWidth={5} />
      <path
        d={`M${middle + standing - piece},${road} H${middle + standing}`}
        stroke="var(--text-primary)"
        strokeWidth={5}
      />
      <path
        d={`M${middle},${road - setup.height_m * scale} V${road + SCENE.foot} M${middle - 22},${road + SCENE.foot} h44`}
        stroke="var(--text-primary)"
        strokeWidth={5}
      />
      <Forces stay={last} scale={scale} />
      <Pressure side={side} scale={scale} full={full} />
      <path d={`M${middle - SCENE.reach},${strip} H${middle + SCENE.reach}`} stroke="currentColor" />
      <path
        d={`M${middle - SCENE.reach},${strip + SCENE.depth} H${middle + SCENE.reach}`}
        stroke="currentColor"
        strokeDasharray="6 4"
      />
      <SceneWords setup={setup} last={last} />
    </svg>
  );
}

/** The chart in its own units: the pylon's height along, parts of the span, and the cables' steel up. */
const CHART = { width: 340, height: 236, left: 46, right: 326, top: 32, base: 186 } as const;
const HEIGHTS = { least: 0.1, most: 0.6, samples: 50, ticks: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] } as const;

/** The next of 1, 2, 5, 10, 20 … that parts `most` into five at most. */
function tickStep(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most / 5));
  return ten * ([1, 2, 5, 10].find((n) => n * ten >= most / 5) ?? 10);
}

/** The cables' steel over the pylon's height, for the fan and the harp, and the visitor's bridge as a ring. */
export function SteelChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.cablestay.chart.${key}`);
  const span = 2 * setup.arm_m;
  const whole = { ...setup, built: setup.cables };
  const steel = (part: number, spread: number) => figures({ ...whole, height_m: part * span, spread }).steel_t;
  const most = 1.05 * steel(HEIGHTS.least, 1);
  const step = tickStep(most);
  const x = (part: number) =>
    CHART.left + ((part - HEIGHTS.least) / (HEIGHTS.most - HEIGHTS.least)) * (CHART.right - CHART.left);
  const y = (tonnes: number) => CHART.base - (tonnes / most) * (CHART.base - CHART.top);
  const curve = (spread: number) =>
    `M${Array.from({ length: HEIGHTS.samples + 1 }, (_, k) => {
      const part = HEIGHTS.least + ((HEIGHTS.most - HEIGHTS.least) * k) / HEIGHTS.samples;
      return `${x(part).toFixed(2)},${y(steel(part, spread)).toFixed(2)}`;
    }).join(" L")}`;
  const own = setup.height_m / span;
  const [tall, low] = SPAN_TO_HEIGHT.map((ratio) => x(1 / ratio));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cablestay.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={low} y={CHART.top} width={tall - low} height={CHART.base - CHART.top} fill={hue(2)} fillOpacity={0.25} />
      <path d={curve(0)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <path d={curve(1)} fill="none" stroke={hue(3)} strokeWidth={2.5} strokeDasharray="7 4" />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {own >= HEIGHTS.least && own <= HEIGHTS.most && (
        <circle
          data-testid="own"
          cx={x(own)}
          cy={y(steel(own, setup.spread))}
          r={7}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth={2}
        />
      )}
      <g fontSize={12} className="fill-current">
        <text x={8} y={16}>
          {c("up")}
        </text>
        <text x={(low + tall) / 2} y={CHART.base - 8} textAnchor="middle">
          {c("real")}
        </text>
        <text x={CHART.right} y={y(steel(HEIGHTS.most, 0)) - 8} textAnchor="end">
          {c("fan")}
        </text>
        <text x={CHART.right} y={y(steel(HEIGHTS.most, 1)) + 18} textAnchor="end">
          {c("harp")}
        </text>
        {Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => (
          <text key={k} x={CHART.left - 6} y={y(k * step) + 4} textAnchor="end">
            {formatNumber(k * step, 0, locale)}
          </text>
        ))}
        {HEIGHTS.ticks.map((part) => (
          <text key={part} x={x(part)} y={CHART.base + 17} textAnchor="middle">
            {formatNumber(100 * part, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.base + 38} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}
