/**
 * The drawings of the page of "The wall that feels only the depth": `DamView`,
 * `NeedChart`, `TwoLakes`.
 *
 * `dam-page.tsx` holds the state and the play, `dam-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/dam.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G0, neededM, type Dam, type DamFigures } from "./simulate/dam";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
/** Pale enough that the arrows in the same blue stand out on it, in the dark too. */
const WATER_OPACITY = 0.22;
const SUM_HUE = 1;
const THIRD_HUE = 0;

/** The mass whose weight a force is, tonnes, to three figures. */
export const tonnes = (newtons: number): number => Number((newtons / G0 / 1000).toPrecision(3));

/** A length as one would say it: metres, or kilometres from a thousand on. */
const lengthText = (m: number, locale: string): string =>
  m >= 1000 ? `${formatSig(m / 1000, locale, 3)} km` : `${formatSig(m, locale, 3)} m`;

/** An arrowhead in the stroke's own colour. */
function Head({ id, fill }: { id: string; fill: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={fill} />
    </marker>
  );
}

// ── the wall and its lake ────────────────────────────────────────────────────

/** The scene in its own units: the ground, the wall's heel, the room for the wall, the arrow of the full pressure. */
const SCENE = { width: 440, height: 336, ground: 214, heel: 170, tall: 165, wide: 210, press: 60 } as const;
/** How far a wall that gave way has moved: along the ground, or turned over its toe, degrees. */
const SLIP = 28;
const TURN = 18;
/** How long the arrow of all forces together is. */
const SUM = 84;

/** The wall's outline, its heel at `heel`. */
const outline = (heel: number, ground: number, tall: number, base: number, crest: number) =>
  `M${heel},${ground} V${ground - tall} h${crest} L${heel + base},${ground} Z`;

/** The water's push on the wall and from below, longer where it presses harder. */
function Pushes({ dam, scale, raised }: { dam: Dam; scale: number; raised: boolean }) {
  const hue = useChartHue();
  const { ground, heel, press } = SCENE;
  const most = (press * dam.depth_m) / dam.height_m;
  const water = dam.depth_m * scale;
  const base = dam.base_m * scale;
  if (water < 4) return null;
  return (
    <g stroke={hue(WATER_HUE)} strokeWidth={2}>
      {[0.3, 0.5, 0.7, 0.9].map((part) => (
        <line
          key={part}
          x1={heel - 4 - most * part}
          x2={heel - 3}
          y1={ground - water * (1 - part)}
          y2={ground - water * (1 - part)}
          markerEnd="url(#dam-water)"
        />
      ))}
      {!raised &&
        dam.uplift * most > 10 &&
        [0.1, 0.35, 0.6].map((part) => (
          <line
            key={part}
            x1={heel + base * part}
            x2={heel + base * part}
            y1={ground + 5 + dam.uplift * most * (1 - part)}
            y2={ground + 4}
            markerEnd="url(#dam-water)"
          />
        ))}
    </g>
  );
}

/** The middle third of the foot, and all forces together where they meet the ground. */
function Sum({ dam, shown, scale }: { dam: Dam; shown: DamFigures; scale: number }) {
  const hue = useChartHue();
  const { ground, heel, width } = SCENE;
  const base = dam.base_m * scale;
  const at = heel + shown.meets * base;
  const down = shown.weight_n - shown.uplift_n;
  const all = Math.hypot(shown.push_n, down);
  return (
    <>
      <line
        x1={heel + base / 3}
        x2={heel + (2 * base) / 3}
        y1={ground}
        y2={ground}
        stroke={hue(THIRD_HUE)}
        strokeWidth={6}
      />
      {at < width - 8 && (
        <line
          x1={at - (SUM * shown.push_n) / all}
          y1={ground - 2 - (SUM * down) / all}
          x2={at}
          y2={ground - 2}
          stroke={hue(SUM_HUE)}
          strokeWidth={3}
          markerEnd="url(#dam-sum)"
        />
      )}
    </>
  );
}

/** One number under the scene with its word above it. */
function Reading({ x, anchor, word, t }: { x: number; anchor: "start" | "middle" | "end"; word: string; t: number }) {
  const locale = useLocale();
  return (
    <g textAnchor={anchor} fontSize={13} className="fill-current">
      <text x={x} y={308}>
        {word}
      </text>
      <text x={x} y={326} fontWeight={700}>
        {`${formatNumber(t, 0, locale)} t`}
      </text>
    </g>
  );
}

/**
 * The wall cut through, its lake on the left, to one scale: the water's push on
 * its face and from below, the middle third of its foot, and all forces together
 * where they meet the ground. `fallen`, 0 to 1, is how far a wall that gave way
 * has gone, sliding or tipping.
 */
export function DamView({
  dam,
  shown,
  way,
  fallen,
}: {
  dam: Dam;
  shown: DamFigures;
  way: "slides" | "tips";
  fallen: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dam.play.${key}`, o);
  const { width, height, ground, heel } = SCENE;
  const scale = Math.min(SCENE.tall / dam.height_m, SCENE.wide / dam.base_m);
  const [tall, base, water] = [dam.height_m * scale, dam.base_m * scale, dam.depth_m * scale];
  const shore = Math.max(0, heel - dam.lake_m * scale);
  const moved =
    way === "slides"
      ? `translate(${(SLIP * fallen).toFixed(1)} 0)`
      : `rotate(${(TURN * fallen).toFixed(1)} ${(heel + base).toFixed(1)} ${ground})`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.dam.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Head id="dam-water" fill={hue(WATER_HUE)} />
        <Head id="dam-sum" fill={hue(SUM_HUE)} />
      </defs>
      <rect
        x={shore}
        y={ground - water}
        width={heel - shore}
        height={water}
        fill={hue(WATER_HUE)}
        fillOpacity={WATER_OPACITY}
      />
      <g className="fill-current" fillOpacity={0.18}>
        <rect x={0} y={ground} width={width} height={62} />
        {shore > 0 && <rect x={0} y={ground - tall - 3} width={shore} height={tall + 3} />}
      </g>
      <path
        d={outline(heel, ground, tall, base, dam.crest_m * scale)}
        transform={moved}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Pushes dam={dam} scale={scale} raised={fallen > 0} />
      {fallen === 0 && <Sum dam={dam} shown={shown} scale={scale} />}
      <g fontSize={13} className="fill-current">
        <text x={8} y={20}>
          {p("lake_line", { length: lengthText(dam.lake_m, locale), depth: formatNumber(dam.depth_m, 0, locale) })}
        </text>
        <text x={Math.max(heel + base / 2, heel + 30)} y={290} textAnchor="middle">
          {p("foot_line", { base: formatNumber(dam.base_m, 0, locale) })}
        </text>
      </g>
      <Reading x={8} anchor="start" word={p("push_word")} t={tonnes(shown.push_n)} />
      <Reading x={width / 2} anchor="middle" word={p("weight_word")} t={tonnes(shown.weight_n)} />
      <Reading x={width - 8} anchor="end" word={p("uplift_word")} t={tonnes(shown.uplift_n)} />
    </svg>
  );
}

// ── the foot it needs ────────────────────────────────────────────────────────

/** The chart's frame in its own units, and the highest share of the height it shows. */
const CHART = { width: 320, height: 184, left: 34, right: 306, top: 24, base: 146, most: 1.5 } as const;
/** The slopes the Army's manual calls usual, foot over height. */
const USUAL = [0.7, 0.8] as const;
const atPart = (part: number) => CHART.left + part * (CHART.right - CHART.left);
const atShare = (share: number) => CHART.base - (Math.min(share, CHART.most) / CHART.most) * (CHART.base - CHART.top);

/** The foot the wall needs, as a share of its height, over how much of the water's pressure is left under it;
 *  the band is what the manual calls usual, the dot the wall as it is set. */
export function NeedChart({ dam }: { dam: Dam }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.dam.chart.${key}`);
  const curve = Array.from({ length: 41 }, (_, k) => k / 40)
    .map((uplift) => `${atPart(uplift)},${atShare(neededM({ ...dam, uplift }) / dam.height_m).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dam.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        width={CHART.right - CHART.left}
        y={atShare(USUAL[1])}
        height={atShare(USUAL[0]) - atShare(USUAL[1])}
        fill={hue(THIRD_HUE)}
        fillOpacity={0.3}
      />
      <polyline points={curve} fill="none" stroke={hue(SUM_HUE)} strokeWidth={2} />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <circle
        cx={atPart(dam.uplift)}
        cy={atShare(dam.base_m / dam.height_m)}
        r={5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("along")}
        </text>
        <text x={CHART.right - 4} y={CHART.base - 6} textAnchor="end">
          {c("falls")}
        </text>
        <text x={CHART.left + 6} y={CHART.top + 10}>
          {c("holds")}
        </text>
        {[0, 0.5, 1, 1.5].map((share) => (
          <text key={share} x={CHART.left - 4} y={atShare(share) + 3} textAnchor="end">
            {formatNumber(share, 1, locale)}
          </text>
        ))}
        {[0, 0.5, 1].map((part) => (
          <text
            key={part}
            x={atPart(part)}
            y={CHART.base + 13}
            textAnchor={part === 0 ? "start" : part === 1 ? "end" : "middle"}
          >
            {`${100 * part} %`}
          </text>
        ))}
      </g>
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

/** Two lakes as deep: the ground, the walls' heels, the wall's size, the slab of water beside the long lake's wall. */
const TWO = { width: 440, height: 190, ground: 132, short: 116, long: 340, tall: 92, base: 69, crest: 9, slab: 34 };
const DEPTHS = [0.25, 0.5, 0.75, 0.95] as const;

/** The water's push from the left on what stands at `x`. */
function Row({ x }: { x: number }) {
  const hue = useChartHue();
  return (
    <g stroke={hue(WATER_HUE)} strokeWidth={2}>
      {DEPTHS.map((part) => (
        <line
          key={part}
          x1={x - 3 - 25 * part}
          x2={x - 2}
          y1={TWO.ground - TWO.tall * (1 - part)}
          y2={TWO.ground - TWO.tall * (1 - part)}
          markerEnd="url(#dam-two)"
        />
      ))}
    </g>
  );
}

/** A lake of ten metres and one of ten kilometres, as deep, before the same wall: the slab of water that touches
 *  the long lake's wall is pressed from behind as hard as it presses on. */
export function TwoLakes({ push_n }: { push_n: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dam.trick.${key}`, o);
  const { ground, short, long, tall, base, crest, slab } = TWO;
  const push = p("push", { t: formatNumber(tonnes(push_n), 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${TWO.width} ${TWO.height}`}
      role="img"
      aria-label={t("experiments.dam.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Head id="dam-two" fill={hue(WATER_HUE)} />
      </defs>
      <g fill={hue(WATER_HUE)} fillOpacity={WATER_OPACITY}>
        <rect x={short - 10} y={ground - tall} width={10} height={tall} />
        <rect x={225} y={ground - tall} width={long - 225} height={tall} />
      </g>
      <g className="fill-current" fillOpacity={0.18}>
        <rect x={10} y={ground - tall} width={short - 20} height={tall} />
        <rect x={10} y={ground} width={205} height={12} />
        <rect x={225} y={ground} width={205} height={12} />
      </g>
      {[short, long].map((heel) => (
        <path
          key={heel}
          d={outline(heel, ground, tall, base, crest)}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      <path d={`M${long - slab},${ground - tall} V${ground}`} stroke="currentColor" strokeDasharray="4 3" />
      <Row x={short} />
      <Row x={long} />
      <Row x={long - slab} />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={112} y={24}>
          {p("short")}
        </text>
        <text x={327} y={24}>
          {p("long")}
        </text>
        <text x={112} y={170} fontWeight={700}>
          {push}
        </text>
        <text x={327} y={170} fontWeight={700}>
          {push}
        </text>
      </g>
    </svg>
  );
}
