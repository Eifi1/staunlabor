/**
 * The drawings of the radio's page: `SceneView`, `NearChart`, `EnvelopeChart`.
 *
 * Apart from `radio-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `radio-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/radio.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DIAL_KHZ, envelope, share, STATIONS_KHZ, TREBLE_HZ, type RadioFigures, type Setup } from "./simulate/radio";
import { STAGE, VIEW_FRAME } from "./stage";

const SWING_HUE = 2;
const STATION_HUE = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The scene in its own units: the circuit's two wires above, the dial's axis below, `reach` above it a full swing. */
const SCENE = { width: 560, height: 296, top: 40, bottom: 112, left: 40, right: 520, base: 266, reach: 86 };
/** The circuit's parts along its wires. */
const PART = { aerial: 50, coil: 165, capacitor: 280, diode: 372, earphone: 480 };

const dialX = (khz: number) =>
  SCENE.left + ((khz - DIAL_KHZ[0]) / (DIAL_KHZ[1] - DIAL_KHZ[0])) * (SCENE.right - SCENE.left);

/** The stations' numbers under the dial: two too close to stand apart share one. */
const DIAL_WORDS = STATIONS_KHZ.reduce<{ khz: number[] }[]>((words, khz) => {
  const last = words[words.length - 1];
  if (last && khz - last.khz[last.khz.length - 1] < 40) last.khz.push(khz);
  else words.push({ khz: [khz] });
  return words;
}, []);

/** Coil, variable capacitor and diode between two wires, from the aerial to the earphone. */
function Circuit({ dial, shown }: { dial: number; shown: RadioFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, bottom } = SCENE;
  const { aerial, coil, capacitor, diode, earphone } = PART;
  // The moving plate slides out from under the fixed one as the capacitance falls, with the square of the beat.
  const out = 20 * (1 - (DIAL_KHZ[0] / dial) ** 2);
  const loops = "a6,6 0 0 1 0,12 ".repeat(4);
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.8}>
      <path d={`M${aerial},${bottom} V14 M${aerial - 14},10 L${aerial},26 L${aerial + 14},10`} />
      <path d={`M${aerial},${top} H${diode - 9} M${diode + 9},${top} H${earphone}`} />
      <path d={`M${aerial},${bottom} H${earphone}`} />
      <path d={`M${coil},${top} V52 ${loops} V${bottom}`} />
      <path d={`M${capacitor},${top} V71 M${capacitor},83 V${bottom}`} />
      <path d={`M${capacitor - 22},72 h44`} strokeWidth={4} />
      <path d={`M${capacitor - 22 + out},82 h44`} strokeWidth={4} stroke={hue(SWING_HUE)} />
      <path d={`M${diode - 9},${top - 8} v16 l16,-8 z`} fill="currentColor" />
      <path d={`M${diode + 9},${top - 9} v18`} strokeWidth={2.5} />
      <path d={`M${earphone},${top} V64 M${earphone},88 V${bottom}`} />
      <path d={`M${earphone - 7},64 h14 v24 h-14 z M${earphone + 7},66 l12,-8 v36 l-12,-8`} />
      {[0, 1, 2].map((k) => (
        <path
          key={k}
          d={`M${earphone + 26 + 7 * k},${68 - 4 * k} a${10 + 5 * k},${10 + 5 * k} 0 0 1 0,${16 + 8 * k}`}
          stroke={hue(STATION_HUE)}
          strokeOpacity={shown.first_share}
        />
      ))}
      <g stroke="none" className="fill-current" fontSize={11} textAnchor="middle">
        {(Object.keys(PART) as (keyof typeof PART)[]).map((name) => (
          <text key={name} x={PART[name]} y={bottom + 16}>
            {t(`experiments.radio.scene.${name}`)}
          </text>
        ))}
        <text x={capacitor + 48} y={82} textAnchor="start">
          {formatNumber(shown.capacitor_pf, 0, locale)} pF
        </text>
      </g>
    </g>
  );
}

/** The dial: every station as strong as it arrives (pale) and as it swings in the circuit (full), the circuit's own
 *  curve, and the needle. */
function Dial({ setup, shown }: { setup: Setup; shown: RadioFigures }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, reach } = SCENE;
  const { dial_khz: dial, quality } = setup;
  const y = (part: number) => base - reach * part;
  // Close steps round the peak, which is a few units wide, and wide ones beside it.
  const near = Array.from({ length: 81 }, (_, k) => dial * (1 + Math.sinh((k - 40) / 8) / 8 / quality));
  const far = Array.from({ length: 111 }, (_, k) => DIAL_KHZ[0] + 10 * k);
  const curve = [...near, ...far]
    .filter((khz) => khz >= DIAL_KHZ[0] && khz <= DIAL_KHZ[1])
    .sort((a, b) => a - b)
    .map((khz) => point(dialX(khz), y(share(setup, khz))));
  const needle = dialX(dial);
  return (
    <g>
      <polygon
        points={[point(left, base), ...curve, point(right, base)].join(" ")}
        fill={hue(SWING_HUE)}
        fillOpacity={0.25}
      />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(SWING_HUE)} strokeWidth={1.4} />
      {STATIONS_KHZ.map((khz, i) => (
        <g key={khz} stroke={hue(STATION_HUE)} strokeWidth={2.6}>
          <line x1={dialX(khz)} y1={base} x2={dialX(khz)} y2={y(1)} strokeOpacity={0.28} />
          <line x1={dialX(khz)} y1={base} x2={dialX(khz)} y2={y(shown.shares[i])} />
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={needle} y1={y(1) - 10} x2={needle} y2={base + 5} stroke="currentColor" strokeWidth={1.2} />
      <path d={`M${needle - 5},${y(1) - 12} h10 l-5,8 z`} className="fill-current" />
      <g className="fill-current" fontSize={12} textAnchor="middle">
        <text x={clamp(needle, 40, SCENE.width - 40)} y={y(1) - 17} fontSize={13} fontWeight={600}>
          {formatNumber(dial, 0, locale)} kHz
        </text>
        {DIAL_WORDS.map(({ khz }) => (
          <text key={khz[0]} x={dialX((khz[0] + khz[khz.length - 1]) / 2)} y={base + 18}>
            {khz.map((one) => formatNumber(one, 0, locale)).join(" · ")}
          </text>
        ))}
        <text x={SCENE.right + 10} y={base + 18}>
          kHz
        </text>
      </g>
    </g>
  );
}

/** The exhibit: the radio's circuit from the aerial to the earphone, and under it the dial with its five stations. */
export function SceneView({ setup, shown }: { setup: Setup; shown: RadioFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.radio.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Circuit dial={setup.dial_khz} shown={shown} />
      <Dial setup={setup} shown={shown} />
    </svg>
  );
}

/** The near chart in its own units, and how far to each side of its middle it shows, kHz. */
const NEAR = { width: 320, height: 172, left: 34, right: 310, base: 146, top: 24, span: 24 };

/**
 * The dial close up round `middle`: the swing of a circuit tuned to `setup.dial_khz`, one curve for each of
 * `qualities`; the stations there with the room their sound takes, 4.5 kHz to either side. With one curve
 * the edges of the half power are marked on it.
 */
export function NearChart({
  dial,
  qualities,
  label,
  edges,
}: {
  dial: number;
  qualities: readonly number[];
  label: string;
  edges?: Pick<RadioFigures, "low_khz" | "high_khz">;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, span } = NEAR;
  const x = (khz: number) => left + ((khz - dial + span) / (2 * span)) * (right - left);
  const y = (part: number) => base - part * (base - top);
  const room = TREBLE_HZ / 1000;
  const inside = STATIONS_KHZ.filter((khz) => Math.abs(khz - dial) < span);
  const steps = Array.from({ length: 193 }, (_, k) => dial - span + (k * span) / 96);
  return (
    <svg
      viewBox={`0 0 ${NEAR.width} ${NEAR.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {inside.map((khz) => {
        const [from, to] = [Math.max(left, x(khz - room)), Math.min(right, x(khz + room))];
        return (
          <g key={khz}>
            <rect x={from} y={top} width={to - from} height={base - top} fill={hue(STATION_HUE)} fillOpacity={0.14} />
            <line x1={x(khz)} y1={top} x2={x(khz)} y2={base} stroke={hue(STATION_HUE)} strokeWidth={2} />
            <text
              x={clamp(x(khz), left + 10, right - 12)}
              y={top - 6}
              fontSize={10}
              textAnchor="middle"
              fill="currentColor"
            >
              {formatNumber(khz, 0, locale)}
            </text>
          </g>
        );
      })}
      {edges && (
        <line
          x1={Math.max(left, x(edges.low_khz))}
          y1={y(Math.SQRT1_2)}
          x2={Math.min(right, x(edges.high_khz))}
          y2={y(Math.SQRT1_2)}
          stroke="currentColor"
          strokeDasharray="3 2"
        />
      )}
      {qualities.map((quality) => {
        const at = { dial_khz: dial, quality };
        // The words stand over the curve where it is highest under them, their right end.
        const end = dial - span + 7.5;
        return (
          <g key={quality}>
            <polyline
              points={steps.map((khz) => point(x(khz), y(share(at, khz)))).join(" ")}
              fill="none"
              stroke={hue(SWING_HUE)}
              strokeWidth={2}
            />
            {qualities.length > 1 && (
              <text x={left + 4} y={y(share(at, end)) - 4} fontSize={10} className="fill-current">
                Q = {formatNumber(quality, 0, locale)}
              </text>
            )}
          </g>
        );
      })}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g className="fill-current" fontSize={10}>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={left - 4} y={y(part) + 3} textAnchor="end">
            {formatNumber(100 * part, 0, locale)} %
          </text>
        ))}
        {[-15, 0, 15].map((off) => (
          <text key={off} x={x(dial + off)} y={base + 14} textAnchor="middle">
            {formatNumber(dial + off, Number.isInteger(dial) ? 0 : 1, locale)}
          </text>
        ))}
        <text x={right} y={base + 14} textAnchor="end">
          kHz
        </text>
      </g>
    </svg>
  );
}

/** The envelope's chart in its own units, how much time it shows, ms, and in how many points. */
const WAVE = { width: 320, height: 160, left: 10, right: 310, middle: 76, unit: 34, ms: 5, points: 301 };

/**
 * Five thousandths of a second of the strongest station: its swing in the circuit, so fast that it is a solid
 * band; the half the diode lets through dark, the other pale; the band's upper edge the sound; and dashed that
 * edge as the station sent it.
 */
export function EnvelopeChart({ setup, shown }: { setup: Setup; shown: RadioFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, middle, unit, ms, points } = WAVE;
  const x = (k: number) => left + (k / (points - 1)) * (right - left);
  const rows = Array.from({ length: points }, (_, k) => envelope(setup, shown.first, (k / (points - 1)) * ms));
  const edge = (which: 0 | 1, sign: 1 | -1) => rows.map((row, k) => point(x(k), middle - sign * unit * row[which]));
  const closed = (line: string[]) => [point(left, middle), ...line, point(right, middle)].join(" ");
  return (
    <svg
      viewBox={`0 0 ${WAVE.width} ${WAVE.height}`}
      role="img"
      aria-label={t("experiments.radio.view_envelope")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={closed(edge(1, 1))} fill={hue(SWING_HUE)} fillOpacity={0.45} />
      <polygon points={closed(edge(1, -1))} fill={hue(SWING_HUE)} fillOpacity={0.12} />
      <polyline points={edge(0, 1).join(" ")} fill="none" stroke="currentColor" strokeDasharray="3 2" />
      <polyline points={edge(1, 1).join(" ")} fill="none" stroke={hue(STATION_HUE)} strokeWidth={2} />
      <line x1={left} y1={middle} x2={right} y2={middle} stroke="currentColor" />
      <g className="fill-current" fontSize={10}>
        <text x={left} y={12}>
          {formatNumber(STATIONS_KHZ[shown.first], 0, locale)} kHz
        </text>
        <text x={right} y={WAVE.height - 6} textAnchor="end">
          {formatNumber(ms, 0, locale)} ms
        </text>
        <text x={left} y={WAVE.height - 6}>
          0
        </text>
      </g>
    </svg>
  );
}
