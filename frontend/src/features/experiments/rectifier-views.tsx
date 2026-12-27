/**
 * The drawings of the rectifier's page: `SceneView` (the circuit at one moment: the source, the diodes, the capacitor and the
 * device, and the way the current takes), `WaveChart` (the voltage before and behind the diodes over two swings) and
 * `CapacitorChart` (how much the voltage still varies with a small and a large capacitor, at 50 Hz and at 100 000 Hz).
 *
 * Apart from `rectifier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rectifier-sections.tsx` the text. Every number drawn is the port's (`simulate/rectifier.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CIRCUITS, CREST_V, figures, moment, type Moment, type Supply } from "./simulate/rectifier";
import { STAGE, VIEW_FRAME } from "./stage";

/** The page's words and the language numbers are written in. */
export function useRectifierWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.rectifier.${key}`, values);
  return { say, locale };
}

/** A short time in milliseconds, or in microseconds where that would be under one. */
export function shortTime(seconds: number, locale: string): string {
  const slow = seconds >= 1e-3;
  return `${formatNumber(seconds * (slow ? 1e3 : 1e6), 1, locale)}\u00a0${slow ? "ms" : "µs"}`;
}

/** Whether the capacitor stands in the circuit: without a diode it is left out. */
const hasStore = (supply: Supply) => supply.smoothed && supply.diodes !== 0;

/** A dash and its gap, and how many of them the current moves on in one swing: whole ones, so that a swing ends as it began. */
const DASH = { on: 8, off: 6, aSwing: 6 } as const;

/** The wire from the source's lower end jumps over the first pair of diodes, where there is one. */
const jump = (four: boolean) => (four ? "H142a8 8 0 0 1 16 0" : "");
const jumpBack = (four: boolean) => (four ? "H158a8 8 0 0 0 -16 0" : "");

/** The wires, whatever flows in them. */
function wires(supply: Supply): string {
  const four = supply.diodes === 4;
  return [
    "M40 108V92H150V30H350V100",
    `M40 152V168${jump(four)}H220V230M350 160V230H${four ? 150 : 220}`,
    four ? "M150 230V92M220 168V30" : "",
    hasStore(supply) ? "M285 30V100M285 160V230" : "",
  ].join("");
}

/**
 * Whether the source fills the capacitor at this moment: while the diodes are open and its voltage still climbs to the crest. The
 * little the capacitor gives back between the crest and the diodes' shutting is not drawn.
 */
const fills = (supply: Supply, way: Moment["way"], cycles: number) =>
  hasStore(supply) && way !== 0 && (2 * cycles) % 1 < 0.5;

/** The way the current takes at this moment, drawn in its own direction; nothing where none flows. */
function current(supply: Supply, way: Moment["way"], filling: boolean): string {
  const four = supply.diodes === 4;
  if (way === 0) return hasStore(supply) ? "M285 100V30H350V100M350 160V230H285V160" : "";
  const store = filling ? "M285 30V100M285 160V230" : "";
  if (way === 1) return `M40 108V92H150V30H350V100M350 160V230H220V168${jumpBack(four)}H40V152${store}`;
  if (four) return `M40 152V168${jump(four)}H220V30H350V100M350 160V230H150V92H40V108${store}`;
  return "M40 152V168H220V230H350V160M350 100V30H150V92H40V108";
}

/** The diodes there are: where each stands, and with which way of the current it is open. */
function diodesOf(supply: Supply): { x: number; y: number; way: 1 | -1 }[] {
  const first = { x: 150, y: 61, way: 1 } as const;
  if (supply.diodes === 0) return [];
  if (supply.diodes === 1) return [first];
  return [first, { x: 220, y: 61, way: -1 }, { x: 150, y: 199, way: -1 }, { x: 220, y: 199, way: 1 }];
}

/** What feeds the device at this moment, in a word of the catalogue's. */
function feeder(supply: Supply, way: Moment["way"]): string {
  if (supply.diodes === 0) return way === 1 ? "forth" : "back";
  if (way !== 0) return "fed";
  return supply.smoothed ? "stored" : "shut";
}

/** The capacitor as a tank between its two plates, filled as high as its voltage. */
function Store({ volts, colour }: { volts: number; colour: string }) {
  const high = 60 * Math.max(0, volts / CREST_V);
  return (
    <g>
      <rect x={267} y={100} width={36} height={60} fill="var(--bg-surface)" />
      <rect x={267} y={160 - high} width={36} height={high} fill={colour} opacity={0.6} />
      <path d="M264 100H306M264 160H306" stroke="currentColor" strokeWidth={3} />
    </g>
  );
}

/** The circuit so many of the source's swings after it rose through naught. */
export function SceneView({ supply, cycles }: { supply: Supply; cycles: number }) {
  const { say, locale } = useRectifierWords();
  const hue = useChartHue();
  const now = moment(supply, cycles);
  const colour = now.way === 0 ? hue(1) : hue(0);
  const store = hasStore(supply);
  const filling = fills(supply, now.way, cycles);
  const volts = (value: number) => `${formatNumber(value, 1, locale)}\u00a0V`;
  return (
    <svg viewBox="0 0 400 274" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <path d={wires(supply)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <path
        d={current(supply, now.way, filling)}
        fill="none"
        stroke={colour}
        strokeWidth={4}
        strokeDasharray={`${DASH.on} ${DASH.off}`}
        strokeDashoffset={-cycles * DASH.aSwing * (DASH.on + DASH.off)}
      />
      {diodesOf(supply).map(({ x, y, way }) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y})`} stroke="currentColor" strokeWidth={2}>
          <path d="M-12 10H12L0 -9Z" fill={way === now.way ? hue(0) : "var(--bg-surface)"} strokeLinejoin="round" />
          <path d="M-12 -10H12" strokeWidth={3} />
        </g>
      ))}
      <circle cx={40} cy={130} r={22} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      <path d="M28 130q6 -13 12 0t12 0" fill="none" stroke="currentColor" strokeWidth={2} />
      {store && <Store volts={now.load_v} colour={hue(1)} />}
      <rect
        x={318}
        y={100}
        width={64}
        height={60}
        rx={6}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g className="fill-current" fontSize={12} textAnchor="middle">
        <text x={40} y={60}>
          {say("scene.source")}
        </text>
        <text x={40} y={79} fontWeight={600}>
          {volts(now.source_v)}
        </text>
        {supply.diodes !== 0 && (
          <text x={supply.diodes === 4 ? 185 : 150} y={19}>
            {say(supply.diodes === 4 ? "scene.diodes" : "scene.diode")}
          </text>
        )}
        {store && (
          <text x={285} y={19}>
            {say("scene.capacitor")}
          </text>
        )}
        <text x={350} y={134} fontWeight={600}>
          {volts(now.load_v)}
        </text>
        <text x={350} y={250}>
          {say("scene.device")}
        </text>
        <text x={12} y={250} textAnchor="start" fontWeight={600}>
          {say(`scene.${feeder(supply, now.way)}`)}
        </text>
        {filling && (
          <text x={12} y={266} textAnchor="start" fontWeight={600}>
            {say("scene.fills")}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The wave's field in its own units: two swings along, 20 V up and down. */
const WAVE = { width: 340, left: 42, right: 326, top: 30, base: 170, most: 20 } as const;
const SAMPLES = 480;
const waveX = (cycles: number) => WAVE.left + (cycles / 2) * (WAVE.right - WAVE.left);
const waveY = (volts: number) => {
  const middle = (WAVE.top + WAVE.base) / 2;
  return middle - (volts / WAVE.most) * (middle - WAVE.top);
};

const line = (points: (readonly [number, number])[]) =>
  points.length === 0 ? "" : `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;

/** The two waves as paths: the source's, and the device's in pieces, fed by the source or with the diodes shut. */
function waves(supply: Supply) {
  const samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const cycles = (2 * i) / SAMPLES;
    return { x: waveX(cycles), ...moment(supply, cycles) };
  });
  const pieces = { fed: "", shut: "" };
  let piece: (readonly [number, number])[] = [];
  samples.forEach((sample, i) => {
    const point = [sample.x, waveY(sample.load_v)] as const;
    piece.push(point);
    const next = samples[i + 1];
    if (next && (next.way === 0) === (sample.way === 0)) return;
    // A piece ends where the next begins, so that the wave has no gaps.
    if (next) piece.push([next.x, waveY(next.load_v)]);
    pieces[sample.way === 0 ? "shut" : "fed"] += line(piece);
    piece = [];
  });
  return { source: line(samples.map((s) => [s.x, waveY(s.source_v)] as const)), ...pieces };
}

/** The voltage of the source and at the device over two swings, and the moment the drawing above shows. */
export function WaveChart({ supply, cycles }: { supply: Supply; cycles: number }) {
  const { say, locale } = useRectifierWords();
  const hue = useChartHue();
  const drawn = useMemo(() => waves(supply), [supply]);
  const now = waveX(cycles % 2);
  const rows: { key: keyof typeof drawn; colour: string; width: number; dash?: string }[] = [
    { key: "source", colour: "currentColor", width: 1.5, dash: "4 3" },
    { key: "fed", colour: hue(0), width: 3 },
    ...(supply.diodes === 0 ? [] : [{ key: "shut" as const, colour: hue(1), width: 3 }]),
  ];
  return (
    <svg
      viewBox={`0 0 ${WAVE.width} 256`}
      role="img"
      aria-label={say("view_wave")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={11}>
        <text x={8} y={16}>
          {say("chart.volts")}
        </text>
        <path
          d={`M${WAVE.left} ${WAVE.top}V${WAVE.base}M${WAVE.left} ${waveY(0)}H${WAVE.right}`}
          fill="none"
          stroke="currentColor"
        />
        {[-20, -10, 0, 10, 20].map((v) => (
          <text key={v} x={WAVE.left - 5} y={waveY(v) + 4} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        {[0, 1, 2].map((c) => (
          <text key={c} x={waveX(c)} y={WAVE.base + 16} textAnchor={c === 2 ? "end" : "middle"}>
            {c === 0 ? "0" : shortTime(c / supply.hertz, locale)}
          </text>
        ))}
      </g>
      {rows.map(({ key, colour, width, dash }, i) => (
        <g key={key} fill="none" stroke={colour} strokeWidth={width} strokeDasharray={dash}>
          <path d={drawn[key]} strokeLinejoin="round" />
          <path d={`M12 ${206 + 18 * i}h24`} />
          <text x={43} y={210 + 18 * i} fontSize={11} stroke="none" className="fill-current">
            {say(`chart.${key}`)}
          </text>
        </g>
      ))}
      <path d={`M${now} ${WAVE.top}V${WAVE.base}`} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The trick's field: capacitors from 0.1 to 10 000 µF along, a variation from 0.01 to 20 V up, both by powers of ten. */
const FIELD = { width: 340, left: 46, right: 322, top: 30, base: 170, least: 0.01, most: 20 } as const;
const fieldX = (uf: number) => FIELD.left + ((Math.log10(uf) + 1) / 5) * (FIELD.right - FIELD.left);
const fieldY = (volts: number) =>
  FIELD.base - (Math.log(volts / FIELD.least) / Math.log(FIELD.most / FIELD.least)) * (FIELD.base - FIELD.top);
/** The capacitors the curves are drawn through, µF. */
const SIZES = Array.from({ length: 51 }, (_, i) => Math.min(10_000, 10 ** (i / 10 - 1)));

/** How much the voltage varies behind capacitors of every size, at the mains' pace and at a charger's, for the reader's device. */
export function CapacitorChart({ supply }: { supply: Supply }) {
  const { say, locale } = useRectifierWords();
  const hue = useChartHue();
  const own = hasStore(supply) ? figures(supply).ripple_v : 0;
  const rows = useMemo(() => {
    const curve = (hertz: number) =>
      line(
        SIZES.map((uf) => {
          const diodes = supply.diodes === 0 ? 4 : supply.diodes;
          const varied = figures({ ...supply, diodes, smoothed: true, capacitor_uf: uf, hertz }).ripple_v;
          return [uf, varied] as const;
        })
          .filter(([, varied]) => varied >= FIELD.least)
          .map(([uf, varied]) => [fieldX(uf), fieldY(varied)] as const),
      );
    return [CIRCUITS.old.hertz, CIRCUITS.new.hertz].map((hertz) => ({ hertz, d: curve(hertz) }));
  }, [supply]);
  return (
    <svg
      viewBox={`0 0 ${FIELD.width} 264`}
      role="img"
      aria-label={say("view_capacitor")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={11}>
        <text x={8} y={16}>
          {say("chart.varies")}
        </text>
        <path d={`M${FIELD.left} ${FIELD.top}V${FIELD.base}H${FIELD.right}`} fill="none" stroke="currentColor" />
        {[0.01, 0.1, 1, 10].map((v) => (
          <text key={v} x={FIELD.left - 5} y={fieldY(v) + 4} textAnchor="end">
            {formatNumber(v, v < 0.1 ? 2 : v < 1 ? 1 : 0, locale)}
          </text>
        ))}
        {[0.1, 1, 10, 100, 1000, 10_000].map((uf) => (
          <text
            key={uf}
            x={fieldX(uf)}
            y={FIELD.base + 16}
            textAnchor={uf === 10_000 ? "end" : "middle"}
            dx={uf === 10_000 ? 10 : 0}
          >
            {formatNumber(uf, uf < 1 ? 1 : 0, locale)}
          </text>
        ))}
        <text x={(FIELD.left + FIELD.right) / 2} y={FIELD.base + 34} textAnchor="middle">
          {say("chart.size")}
        </text>
      </g>
      {rows.map(({ hertz, d }, i) => (
        <g key={hertz} fill="none" stroke={hue(i)} strokeWidth={2.5}>
          <path d={d} strokeLinejoin="round" />
          <path d={`M12 ${221 + 17 * i}h24`} />
          <text x={43} y={225 + 17 * i} fontSize={11} stroke="none" className="fill-current">
            {say("chart.pace", { hertz: formatNumber(hertz, 0, locale) })}
          </text>
        </g>
      ))}
      {own >= FIELD.least && (
        <g className="fill-current" fontSize={11}>
          <circle cx={fieldX(supply.capacitor_uf)} cy={fieldY(own)} r={5} />
          <circle cx={24} cy={255} r={5} />
          <text x={43} y={259}>
            {say("chart.own")}
          </text>
        </g>
      )}
    </svg>
  );
}
