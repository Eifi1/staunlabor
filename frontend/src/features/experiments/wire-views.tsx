/**
 * The drawings of the wire through the ice's page: `SceneView`, `SpeedsChart`, `CutView`.
 *
 * Apart from `wire-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `wire-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/wire.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BLOCK_M, depthM, MATERIALS, speedMS, type Material, type Wire, type WireFigures } from "./simulate/wire";
import { STAGE, VIEW_FRAME } from "./stage";

const ICE_HUE = 0;
const LEFT_HUE = 1;
const RIGHT_HUE = 3;
const HEAT_HUE = 4;

/** A time in the exhibit's own clock as words: minutes up to two hours, hours past them. */
export function timeText(t: (key: string, o?: Record<string, string>) => string, seconds: number, locale: string) {
  const minutes = seconds / 60;
  if (minutes < 120) {
    return t("experiments.wire.play.minutes", { n: formatNumber(minutes, minutes < 10 ? 1 : 0, locale) });
  }
  return t("experiments.wire.play.hours", { n: formatNumber(minutes / 60, 1, locale) });
}

/** The scene in its own units: the block (10 cm high over 100 units), its supports, the wires' places, the floor. */
const SCENE = { width: 560, height: 300, left: 50, right: 510, top: 70, bottom: 170, floor: 288 };
const WIRES_X = [200, 360] as const;
const PILLARS = [
  [60, 100],
  [460, 500],
] as const;

/** One wire seen end-on, its loop's strands hanging in front of the block to its weight, its track above it. */
function HangingWire({
  x,
  depth,
  through,
  radius,
  hue,
  load,
}: {
  x: number;
  depth: number;
  through: boolean;
  radius: number;
  hue: string;
  load: string;
}) {
  const y = SCENE.top + (depth / BLOCK_M) * (SCENE.bottom - SCENE.top);
  // Hanging, the weight is 45 units under the block; once through, the loop lies on the floor.
  const weightTop = through ? SCENE.floor - 30 : SCENE.bottom + 45;
  const wireY = through ? weightTop - 18 : y;
  return (
    <g>
      {depth > 0 && (
        <line
          x1={x}
          y1={SCENE.top}
          x2={x}
          y2={Math.min(y, SCENE.bottom)}
          stroke={hue}
          strokeOpacity={0.45}
          strokeWidth={2}
          strokeDasharray="1 3"
        />
      )}
      <line x1={x} y1={wireY} x2={x} y2={weightTop} stroke="currentColor" strokeWidth={1.5} />
      <rect x={x - 15} y={weightTop} width={30} height={30} rx={3} className="fill-current" fillOpacity={0.55} />
      <text x={x + 20} y={weightTop + 21} fontSize={15} className="fill-current">
        {load}
      </text>
      <circle cx={x} cy={wireY} r={radius} fill={hue} stroke="currentColor" strokeWidth={1} />
    </g>
  );
}

/**
 * The exhibit from the side, looking along the wires: a block of ice on two
 * supports, two wires in it, each a dot with its loop hanging to a weight and
 * the refrozen track above it, sinking as the exhibit's clock runs; a wire
 * through the block lies with its weight on the floor, and once both are
 * through the block is still one piece.
 */
export function SceneView({
  wires,
  shown,
  clock,
  names,
}: {
  wires: readonly [Wire, Wire];
  shown: readonly [WireFigures, WireFigures];
  clock: number;
  names: readonly [string, string];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wire.play.${key}`, o);
  const radius = 2.5 + wires[0].diameter_m * 2000;
  const load = `${formatNumber(wires[0].load_kg, wires[0].load_kg < 10 ? 1 : 0, locale)} kg`;
  const done = shown.every((f) => clock >= f.through_s);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wire.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" />
      {PILLARS.map(([a, b]) => (
        <rect
          key={a}
          x={a}
          y={SCENE.bottom}
          width={b - a}
          height={SCENE.floor - SCENE.bottom}
          className="fill-current"
          fillOpacity={0.15}
        />
      ))}
      <rect
        x={SCENE.left}
        y={SCENE.top}
        width={SCENE.right - SCENE.left}
        height={SCENE.bottom - SCENE.top}
        rx={4}
        fill={hue(ICE_HUE)}
        fillOpacity={0.22}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[90, 300, 430].map((x) => (
        <line
          key={x}
          x1={x}
          y1={SCENE.top + 12}
          x2={x + 26}
          y2={SCENE.top + 40}
          stroke="currentColor"
          strokeOpacity={0.2}
        />
      ))}
      {wires.map((w, i) => (
        <g key={i}>
          <text
            x={WIRES_X[i]}
            y={30}
            fontSize={17}
            fontWeight={600}
            textAnchor="middle"
            fill={hue(i ? RIGHT_HUE : LEFT_HUE)}
          >
            {names[i]}
          </text>
          <text x={WIRES_X[i]} y={54} fontSize={15} textAnchor="middle" className="fill-current">
            {clock >= shown[i].through_s
              ? p("through", { time: timeText(t, shown[i].through_s, locale) })
              : `${formatSig(shown[i].speed_m_s * 60_000, locale, 3)} mm/min`}
          </text>
          <HangingWire
            x={WIRES_X[i]}
            depth={depthM(w, clock)}
            through={clock >= shown[i].through_s}
            radius={radius}
            hue={hue(i ? RIGHT_HUE : LEFT_HUE)}
            load={load}
          />
        </g>
      ))}
      {done && (
        <text
          x={280}
          y={(SCENE.top + SCENE.bottom) / 2 + 6}
          fontSize={16}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {p("whole")}
        </text>
      )}
      <text x={8} y={SCENE.height - 20} fontSize={15} className="fill-current">
        {p("clock", { time: timeText(t, clock, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 176, left: 76, right: 300, top: 14, row: 26, axis: 150 };

/**
 * How fast each of the five wires sinks at the reader's diameter, load and
 * block, Nye's speed on a logarithmic axis, the two chosen in their colours;
 * for copper above Drake and Shreve's 1 bar, a dashed stretch down to an
 * eighth of it, how much slower copper wires were measured.
 */
export function SpeedsChart({
  wire,
  left,
  right,
  fast,
}: {
  wire: Wire;
  left: Material;
  right: Material;
  fast: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const speeds = MATERIALS.map(([m]) => [m, speedMS({ ...wire, material: m })] as const);
  const perMinute = speeds.map(([, v]) => v * 60_000);
  const lo = 10 ** Math.floor(Math.log10(Math.min(...perMinute) / 8));
  const hi = 10 ** Math.ceil(Math.log10(Math.max(...perMinute)));
  const x = (v: number) =>
    CHART.left + ((Math.log10(v) - Math.log10(lo)) / Math.log10(hi / lo)) * (CHART.right - CHART.left);
  const decades = Array.from({ length: Math.round(Math.log10(hi / lo)) + 1 }, (_, k) => lo * 10 ** k);
  const colour = (m: Material) => (m === left ? hue(LEFT_HUE) : m === right ? hue(RIGHT_HUE) : undefined);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wire.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {decades.map((d) => (
        <g key={d}>
          <line x1={x(d)} y1={CHART.top} x2={x(d)} y2={CHART.axis} stroke="currentColor" strokeOpacity={0.2} />
          <text x={x(d)} y={CHART.axis + 11} fontSize={9} textAnchor="middle" className="fill-current">
            {formatSig(d, locale, 1)}
          </text>
        </g>
      ))}
      {speeds.map(([m], i) => {
        const v = perMinute[i];
        const y = CHART.top + i * CHART.row;
        const ink = colour(m);
        return (
          <g key={m}>
            <text x={CHART.left - 4} y={y + 13} fontSize={10} textAnchor="end" className="fill-current">
              {t(`experiments.wire.play.materials.${m}`)}
            </text>
            <rect
              x={CHART.left}
              y={y + 4}
              width={Math.max(1, x(v) - CHART.left)}
              height={13}
              fill={ink ?? "currentColor"}
              fillOpacity={ink ? 0.85 : 0.25}
            />
            {m === "copper" && fast && (
              <line
                x1={x(v / 8)}
                y1={y + 10.5}
                x2={x(v)}
                y2={y + 10.5}
                stroke="currentColor"
                strokeWidth={2}
                strokeDasharray="3 2"
              />
            )}
            <text x={Math.min(x(v) + 3, CHART.right - 2)} y={y + 14} fontSize={9} className="fill-current">
              {formatSig(v, locale, 3)}
            </text>
          </g>
        );
      })}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.wire.chart.axis")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: the wire's middle and radius, the film's width. */
const CUT = { width: 320, height: 210, cx: 160, cy: 105, r: 44, film: 6 };

/** An arrow head, its colour the line's, the same size on a thick line as on a thin one. */
function Head({ id, colour }: { id: string; colour: string }) {
  return (
    <marker
      id={id}
      viewBox="0 0 8 8"
      refX={7}
      refY={4}
      markerWidth={9}
      markerHeight={9}
      markerUnits="userSpaceOnUse"
      orient="auto"
    >
      <path d="M0,0 L8,4 L0,8 Z" fill={colour} />
    </marker>
  );
}

/**
 * A wire in the ice, cut across and much enlarged: below it the ice melts,
 * ΔT under its melting point; the water flows up round the wire in a thin
 * film and freezes again on top, ΔT above it; the heat freezing sets free
 * flows down through the wire (thick arrows) and the ice beside it (thin).
 * The ΔT is the port's for the page's start.
 */
export function CutView({ dropK }: { dropK: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r, film } = CUT;
  const dt = formatNumber(dropK, 3, locale);
  const water = hue(ICE_HUE);
  const heat = hue(HEAT_HUE);
  const side = (sign: number) =>
    `M${cx + sign * 12},${cy + r + film - 2} A${r + film / 2},${r + film / 2} 0 0 ${sign > 0 ? 0 : 1} ${cx + sign * 12},${cy - r - film + 2}`;
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.wire.view_cut")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Head id="wire-heat" colour={heat} />
        <Head id="wire-water" colour={water} />
      </defs>
      <rect x={20} y={20} width={280} height={170} rx={6} fill={water} fillOpacity={0.15} />
      <circle cx={cx} cy={cy} r={r + film / 2} fill="none" stroke={water} strokeWidth={film} strokeOpacity={0.55} />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        className="fill-current"
        fillOpacity={0.2}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {[-1, 1].map((sign) => (
        <path key={sign} d={side(sign)} fill="none" stroke={water} strokeWidth={2} markerEnd="url(#wire-water)" />
      ))}
      {[-16, 0, 16].map((dx) => (
        <line
          key={dx}
          x1={cx + dx}
          y1={cy - 28}
          x2={cx + dx}
          y2={cy + 28}
          stroke={heat}
          strokeWidth={3}
          markerEnd="url(#wire-heat)"
        />
      ))}
      {[-1, 1].map((sign) => (
        <line
          key={sign}
          x1={cx + sign * (r + 46)}
          y1={cy - 30}
          x2={cx + sign * (r + 46)}
          y2={cy + 30}
          stroke={heat}
          strokeWidth={1.5}
          markerEnd="url(#wire-heat)"
        />
      ))}
      <text x={cx} y={14} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.wire.trick.freezes", { dt })}
      </text>
      <text x={cx} y={CUT.height - 6} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.wire.trick.melts", { dt })}
      </text>
      <text x={cx + r + 8} y={cy - r + 4} fontSize={10} className="fill-current">
        {t("experiments.wire.trick.water")}
      </text>
      <text x={cx - r - 52} y={cy + 4} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.wire.trick.heat")}
      </text>
    </svg>
  );
}
