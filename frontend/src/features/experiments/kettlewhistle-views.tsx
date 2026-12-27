/**
 * The drawings of the whistling kettle's page: `WhistleView`, `ToneChart`, `TrickView`.
 *
 * Apart from `kettlewhistle-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `kettlewhistle-sections.tsx` the text below it. Every number drawn is the port's (`simulate/kettlewhistle.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { POWERS_W, figures, type Whistle, type WhistleFigures } from "./simulate/kettlewhistle";
import { STAGE, VIEW_FRAME } from "./stage";

const RING_HUE = 1;
const TONE_HUE = 2;
const SPOUT_HUE = 4;

/** The whistle cut open, in the scene's own units: `mm` units a millimetre, the second plate's place, the spout's start. */
const SCENE = { width: 560, height: 256, mm: 3.6, middle: 122, plate: 330, thick: 5, left: 20 };
/**
 * The rings go `share` of the steam's way in a beat, and fade out over `fade`. A ring is slower than its jet (Wikipedia,
 * "Physics of whistles"); by how much is not computed, so the share is a drawing's choice.
 */
const RINGS = { share: 0.6, fade: 200 };
/** The sound's arcs: how far one goes in a beat, where it has faded (two beats on), and half their opening. */
const ARCS = { step: 50, last: 100, half: Math.PI / 3 };

/** How far the smooth jet is drawn beyond the second plate. */
const JET_OUT = 150;

/** A plate across the spout, cut open: all but the hole. */
function Plate({ x, half, hole }: { x: number; half: number; hole: number }) {
  const { middle, thick } = SCENE;
  return (
    <g className="fill-current">
      <rect x={x} y={middle - half} width={thick} height={half - hole} />
      <rect x={x} y={middle + hole} width={thick} height={half - hole} />
    </g>
  );
}

/** The jet between the plates: smooth under the switch, above it wobbling more and more towards the second hole. */
function Jet({ from, hole, spacing, wobble, phase }: JetProps) {
  const hue = useChartHue();
  const { middle, plate, thick } = SCENE;
  const to = plate + thick;
  const edge = Array.from({ length: 41 }, (_, i) => {
    const x = from + ((to - from) * i) / 40;
    const swing = wobble ? 0.5 * (i / 40) * Math.sin(2 * Math.PI * (phase - (x - to) / spacing)) : 0;
    return { x, half: hole * (1 - 0.15 * (i / 40) + 0.3 * swing) };
  });
  const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const points = [
    ...edge.map(({ x, half }) => point(x, middle - half)),
    ...[...edge].reverse().map(({ x, half }) => point(x, middle + half)),
  ].join(" ");
  return (
    <g fill={hue(TONE_HUE)}>
      <polygon points={points} opacity={0.55} />
      {!wobble && <rect x={to} y={middle - 0.85 * hole} width={JET_OUT} height={1.7 * hole} opacity={0.25} />}
    </g>
  );
}

interface JetProps {
  from: number;
  hole: number;
  spacing: number;
  wobble: boolean;
  phase: number;
}

/** The rings that have left the second hole, each cut twice; one leaves at each whole beat. */
function Rings({ hole, spacing, phase }: { hole: number; spacing: number; phase: number }) {
  const hue = useChartHue();
  const { middle, plate, thick } = SCENE;
  const count = Math.ceil(RINGS.fade / spacing) + 1;
  const newest = Math.floor(phase);
  const r = 2.5 + 0.4 * hole;
  return (
    <g stroke={hue(RING_HUE)} strokeWidth={2.5} fill="none">
      {Array.from({ length: count }, (_, i) => newest - i).map((k) => {
        const age = phase - k;
        const gone = age * spacing;
        const opacity = Math.min(1, 5 * age) * Math.max(0, 1 - gone / RINGS.fade);
        return [-1, 1].map((side) => (
          <circle
            key={`${k} ${side}`}
            cx={plate + thick + r + gone}
            cy={middle + side * (hole + r)}
            r={r}
            opacity={opacity}
          />
        ));
      })}
    </g>
  );
}

/** The sound going out from the second hole, an arc a beat. */
function Sound({ phase }: { phase: number }) {
  const { middle, plate, thick } = SCENE;
  const newest = Math.floor(phase);
  return (
    <g stroke="currentColor" strokeWidth={1.5} fill="none">
      {[0, 1].map((i) => {
        const r = (phase - newest + i) * ARCS.step;
        const [dx, dy] = [r * Math.cos(ARCS.half), r * Math.sin(ARCS.half)];
        const x = plate + thick + dx;
        return (
          <path
            key={newest - i}
            d={`M${x.toFixed(1)},${(middle - dy).toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${x.toFixed(1)},${(middle + dy).toFixed(1)}`}
            opacity={0.6 * (1 - r / ARCS.last)}
          />
        );
      })}
    </g>
  );
}

/** Under the switch: the chamber's steam is squeezed and let go, and the steam in the second hole goes to and fro on it. */
function Chamber({ from, half, hole, phase }: { from: number; half: number; hole: number; phase: number }) {
  const hue = useChartHue();
  const { middle, plate, thick } = SCENE;
  const swing = Math.sin(2 * Math.PI * phase);
  return (
    <g fill={hue(RING_HUE)}>
      <rect x={from} y={middle - half} width={plate - from} height={2 * half} opacity={0.22 - 0.14 * swing} />
      <rect x={plate - 3 + 8 * swing} y={middle - hole} width={thick + 6} height={2 * hole} />
    </g>
  );
}

/** The whistle cut open: the spout from the left, the two plates, the jet, and what leaves the second hole. */
export function WhistleView({ whistle, shown, phase }: { whistle: Whistle; shown: WhistleFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, mm, middle, plate, thick, left } = SCENE;
  const half = (whistle.width_mm * mm) / 2;
  const hole = (whistle.hole_mm * mm) / 2;
  const first = plate - whistle.gap_mm * mm - thick;
  const spacing = 5 * whistle.hole_mm * mm * RINGS.share;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.kettlewhistle.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {!shown.rings && <Chamber from={first + thick} half={half} hole={hole} phase={phase} />}
      <Sound phase={phase} />
      <Jet from={first} hole={hole} spacing={spacing} wobble={shown.rings} phase={phase} />
      {shown.rings && <Rings hole={hole} spacing={spacing} phase={phase} />}
      <g stroke="currentColor" strokeWidth={3}>
        {[-1, 1].map((side) => (
          <line key={side} x1={left} y1={middle + side * half} x2={plate + thick} y2={middle + side * half} />
        ))}
      </g>
      <Plate x={first} half={half} hole={hole} />
      <Plate x={plate} half={half} hole={hole} />
      <g stroke="currentColor" strokeWidth={2} fill="none">
        {[-0.5, 0, 0.5].map((share) => {
          const y = middle + share * half;
          return <path key={share} d={`M${left + 20},${y} h70 m-8,-5 l8,5 l-8,5`} />;
        })}
      </g>
      <text x={left} y={22} fontSize={18} className="fill-current">
        {`${formatNumber(whistle.power_w, 0, locale)} W`}
      </text>
      <text x={width - 20} y={25} fontSize={24} fontWeight={600} textAnchor="end" className="fill-current">
        {`${formatNumber(shown.hz, 0, locale)} Hz`}
      </text>
      <text x={left} y={height - 10} fontSize={18} className="fill-current">
        {`${formatNumber(shown.speed_ms, shown.speed_ms < 10 ? 1 : 0, locale)} m/s`}
      </text>
      <text x={width - 20} y={height - 10} fontSize={16} textAnchor="end" className="fill-current">
        {t(`experiments.kettlewhistle.play.${shown.rings ? "scene_rings" : "scene_chamber"}`)}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 190, left: 42, right: 306, base: 160, top: 32 };

/** The next round number above: 1, 2, 2.5 or 5 times a power of ten. */
function roundUp(value: number): number {
  const ten = 10 ** Math.floor(Math.log10(value));
  return ten * ([1, 2, 2.5, 5].find((step) => step * ten >= value) ?? 10);
}

/** The tone over the heat: level under the switch, a straight line above it; across it the spout's own tones. */
export function ToneChart({ whistle, shown }: { whistle: Whistle; shown: WhistleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [weakest, strongest] = POWERS_W;
  const end = figures({ ...whistle, power_w: strongest }).hz;
  const high = roundUp(Math.max(end, shown.chamber_hz));
  const x = (power: number) => CHART.left + (power / strongest) * (CHART.right - CHART.left);
  const y = (hz: number) => CHART.base - (hz / high) * (CHART.base - CHART.top);
  // The rings' line goes through the origin, so its start at the switch is a share of its end.
  const start = (end * shown.switch_w) / strongest;
  const lowest = shown.spout_hz / shown.spout_n;
  const own = Array.from({ length: Math.ceil(high / lowest / 2) }, (_, i) => (2 * i + 1) * lowest);
  const tone = { stroke: hue(TONE_HUE), strokeWidth: 3 };
  const spout = { stroke: hue(SPOUT_HUE), strokeWidth: 1.3, strokeDasharray: "4 3" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.kettlewhistle.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {own
        .filter((hz) => hz <= high)
        .map((hz) => (
          <line key={hz} x1={CHART.left} y1={y(hz)} x2={CHART.right} y2={y(hz)} {...spout} />
        ))}
      <line
        x1={x(shown.switch_w)}
        y1={y(shown.chamber_hz)}
        x2={x(shown.switch_w)}
        y2={y(start)}
        stroke="currentColor"
        strokeDasharray="1.5 2.5"
      />
      <line x1={x(weakest)} y1={y(shown.chamber_hz)} x2={x(shown.switch_w)} y2={y(shown.chamber_hz)} {...tone} />
      <line x1={x(shown.switch_w)} y1={y(start)} x2={x(strongest)} y2={y(end)} {...tone} />
      <circle cx={x(whistle.power_w)} cy={y(shown.hz)} r={4.5} fill={hue(TONE_HUE)} />
      <line x1={CHART.left} y1={12} x2={CHART.left + 14} y2={12} {...tone} />
      <text x={CHART.left + 18} y={15} fontSize={9} className="fill-current">
        {t("experiments.kettlewhistle.chart.tone")}
      </text>
      <line x1={CHART.left + 118} y1={12} x2={CHART.left + 136} y2={12} {...spout} />
      <text x={CHART.left + 140} y={15} fontSize={9} className="fill-current">
        {t("experiments.kettlewhistle.chart.spout")}
      </text>
      {[0, high / 2, high].map((hz) => (
        <text key={hz} x={CHART.left - 5} y={y(hz) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={CHART.left - 5} y={CHART.top - 10} fontSize={9} textAnchor="end" className="fill-current">
        Hz
      </text>
      {[0, 300, 600, 900].map((power) => (
        <text key={power} x={x(power)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {power}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={9} textAnchor="end" className="fill-current">
        W
      </text>
    </svg>
  );
}

/** The trick's drawing: a row a heat, `mm` units a millimetre of steam, for a hole of 3 mm. */
const TRICK = { width: 330, height: 200, left: 30, mm: 3.3, row: 58, heats: [200, 400, 800] };
const TRICK_WHISTLE = { hole_mm: 3, width_mm: 40, gap_mm: 12, spout_mm: 60 };

/** The steam that left the hole within a thousandth of a second, at three heats, with a mark at the end of each beat's way. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, mm, row, heats } = TRICK;
  const bottom = 36 + row * (heats.length - 1);
  const step = figures({ ...TRICK_WHISTLE, power_w: heats[0] }).path_mm;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.kettlewhistle.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {heats.map((power_w, i) => {
        const shown = figures({ ...TRICK_WHISTLE, power_w });
        const y = 36 + row * i;
        // Metres a second are millimetres a thousandth of a second.
        const long = shown.speed_ms * mm;
        const beats = Math.floor(shown.speed_ms / shown.path_mm);
        return (
          <g key={power_w}>
            <text x={left} y={y - 20} fontSize={11} className="fill-current">
              {`${power_w} W: ${formatNumber(shown.speed_ms, 0, locale)} m/s, ${formatNumber(shown.hz, 0, locale)} Hz`}
            </text>
            <rect x={left} y={y - 5} width={long} height={10} fill={hue(TONE_HUE)} opacity={0.4} />
            {[-14, 5].map((dy) => (
              <rect key={dy} x={left - 5} y={y + dy} width={5} height={9} className="fill-current" />
            ))}
            {Array.from({ length: beats }, (_, k) => left + (k + 1) * step * mm).map((x) => (
              <line key={x} x1={x} y1={y - 11} x2={x} y2={y + 11} stroke={hue(RING_HUE)} strokeWidth={2.5} />
            ))}
          </g>
        );
      })}
      <path
        d={`M${left + step * mm},${bottom + 18} v6 h${step * mm} v-6`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <text x={left + 1.5 * step * mm} y={bottom + 39} fontSize={11} textAnchor="middle" className="fill-current">
        {`${formatNumber(step, 0, locale)} mm`}
      </text>
    </svg>
  );
}
