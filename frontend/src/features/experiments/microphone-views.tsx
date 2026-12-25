/**
 * The drawings of the microphone's page: `SceneView`, `ResponseChart`, `AtomView`.
 *
 * Apart from `microphone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `microphone-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/microphone.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ATOM_NM, LEVEL_DB, TONE_HZ, figures, type MicrophoneFigures, type Setup } from "./simulate/microphone";
import { STAGE, VIEW_FRAME } from "./stage";

const SOUND_HUE = 2;
const VOLT_HUE = 4;
const START_HUE = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A length from picometres to micrometres, in the unit that suits it, to three figures. */
export function lengthText(nm: number, locale: string): string {
  if (nm < 0.1) return `${formatSig(nm * 1000, locale, 3)}\u00a0pm`;
  return nm < 1000 ? `${formatSig(nm, locale, 3)}\u00a0nm` : `${formatSig(nm / 1000, locale, 3)}\u00a0µm`;
}

/** A voltage from nanovolts to volts, in the unit that suits it, to three figures. */
export function voltageText(mv: number, locale: string): string {
  if (mv === 0) return `0\u00a0V`;
  if (mv < 0.001) return `${formatSig(mv * 1e6, locale, 3)}\u00a0nV`;
  if (mv < 0.1) return `${formatSig(mv * 1000, locale, 3)}\u00a0µV`;
  return mv < 1000 ? `${formatSig(mv, locale, 3)}\u00a0mV` : `${formatSig(mv / 1000, locale, 3)}\u00a0V`;
}

/** The scene in its own units: the skin at rest and its two ends, the plate, the foot wire, the traces' box. */
const SCENE = { width: 360, height: 232, skin: 112, top: 52, bottom: 178, wire: 202, node: 230 } as const;
const PLATE = { top: 60, bottom: 170, wide: 9 } as const;
const BOX = { left: 252, right: 350, top: 52, bottom: 138, pressure: 80, voltage: 121 } as const;
/** The air's layers in front of the skin: how many, how far apart, how far off the skin, the drawn wave's length. */
const AIR = { layers: 8, step: 10, clear: 26, wave: 62 } as const;
/** The gap is drawn 2 units to the micrometre, the charge as a row of signs, six at the page's start. */
const GAP_SCALE = 2;
const SIGNS_PER_NC = 6 / 3.4;

/** How far the skin is drawn out: by the level it follows, in decibels, or small sounds would not be seen at all. */
const drawnTravel = (setup: Setup, shown: MicrophoneFigures) =>
  3 + 15 * clamp((setup.level_db + 20 * Math.log10(shown.gain)) / LEVEL_DB[1], 0, 1.1);
/** The voltage's trace: a step for each factor of ten from 0.1 µV up, flat without any. */
const drawnVoltage = (mv: number) => (mv === 0 ? 0 : clamp(1.4 * (Math.log10(mv) + 4), 0.5, 11));

/** The air in front of the skin, layer by layer: crowded where the pressure is high. */
function Air({ setup, angle }: { setup: Setup; angle: number }) {
  const hue = useChartHue();
  const swing = 1 + (5 * setup.level_db) / LEVEL_DB[1];
  return (
    <g stroke={hue(SOUND_HUE)} strokeWidth={2}>
      {Array.from({ length: AIR.layers }, (_, k) => {
        const rest = SCENE.skin - AIR.clear - (k + 0.5) * AIR.step;
        const x = rest - swing * Math.cos(angle - (2 * Math.PI * (rest - SCENE.skin)) / AIR.wave);
        return <line key={k} x1={x} y1={SCENE.top + 6} x2={x} y2={SCENE.bottom - 6} strokeOpacity={0.65} />;
      })}
    </g>
  );
}

/** The housing cut open: the skin bent by `shift`, the plate with its holes, the charges facing each other. */
function Capsule({ setup, shown, shift }: { setup: Setup; shown: MicrophoneFigures; shift: number }) {
  const hue = useChartHue();
  const { skin, top, bottom } = SCENE;
  const plate = skin + GAP_SCALE * setup.gap_um;
  const signs = Math.round(shown.charge_nc * SIGNS_PER_NC);
  const half = (bottom - top) / 2;
  const places = Array.from({ length: signs }, (_, k) => top + ((k + 1) * 2 * half) / (signs + 1));
  // A parabola from rim to rim, as the skin bulges under an even pressure.
  const bulge = (y: number) => shift * (1 - ((y - top - half) / half) ** 2);
  const holes = [82, 108, 134];
  return (
    <g>
      <g className="fill-current">
        <rect x={skin - 3} y={top - 8} width={104} height={8} />
        <rect x={skin - 3} y={bottom} width={104} height={8} />
      </g>
      {[PLATE.top, ...holes.map((y) => y + 14)].map((from, i) => (
        <rect
          key={from}
          x={plate}
          y={from}
          width={PLATE.wide}
          height={(holes[i] ?? PLATE.bottom) - from}
          className="fill-current"
          fillOpacity={0.6}
        />
      ))}
      <path
        d={`M${skin},${top} Q${skin + 2 * shift},${top + half} ${skin},${bottom}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
      />
      <g fontSize={13} fontWeight={700} textAnchor="middle" fill={hue(VOLT_HUE)}>
        {places.map((y) => (
          <g key={y}>
            <text x={skin + bulge(y) - 7} y={y + 4}>
              −
            </text>
            <text x={plate - 7} y={y + 4}>
              +
            </text>
          </g>
        ))}
      </g>
    </g>
  );
}

/** The wire from the plate, the resistor the charge would have to leave through, and the battery behind it. */
function Circuit({ setup }: { setup: Setup }) {
  const locale = useLocale();
  const { skin, bottom, wire, node } = SCENE;
  const plate = skin + GAP_SCALE * setup.gap_um + PLATE.wide;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d={`M${plate},102 H${node} V146 M${node},166 V178 M${node},184 V${wire} H${skin} V${bottom + 8}`} />
      <path d={`M${node},102 H${BOX.left}`} />
      <rect x={node - 5} y={146} width={10} height={20} />
      <path d={`M${node - 10},178 h20`} />
      <path d={`M${node - 5},184 h10`} strokeWidth={3.5} />
      <g className="fill-current" stroke="none" fontSize={11}>
        <text x={node + 14} y={160}>{`${formatSig(setup.resistor_gohm, locale, 3)}\u00a0GΩ`}</text>
        <text x={node + 14} y={185}>{`${formatNumber(setup.volts, 0, locale)}\u00a0V`}</text>
      </g>
    </g>
  );
}

/** Two periods up to now: the sound's pressure at the skin above, the voltage of the plate below. */
function Traces({ shown, angle }: { shown: MicrophoneFigures; angle: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, bottom, pressure, voltage } = BOX;
  const line = (middle: number, wide: number, phase: number) =>
    Array.from({ length: 61 }, (_, i) => {
      const x = left + ((right - left) * i) / 60;
      const y = middle - wide * Math.sin(angle + phase - 4 * Math.PI * (1 - i / 60));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  return (
    <g>
      <rect x={left} y={top} width={right - left} height={bottom - top} fill="none" stroke="currentColor" rx={3} />
      <polyline points={line(pressure, 9, 0)} fill="none" stroke={hue(SOUND_HUE)} strokeWidth={2} />
      {/* Pushed in, the skin is nearer to the plate and the voltage smaller: the trace stands on its head. */}
      <polyline
        points={line(voltage, -drawnVoltage(shown.output_mv), shown.lead_rad - shown.lag_rad)}
        fill="none"
        stroke={hue(VOLT_HUE)}
        strokeWidth={2}
      />
      <g fontSize={11} className="fill-current">
        <text x={left + 5} y={top + 13}>
          {t("experiments.microphone.scene.pressure")}
        </text>
        <text x={left + 5} y={top + 53}>
          {t("experiments.microphone.scene.voltage")}
        </text>
      </g>
    </g>
  );
}

/**
 * The microphone cut open, `turns` periods into its tone: the air's layers from the left, the skin they push, the plate with
 * its holes behind it, the charges on both, the resistor and the battery; on the right the pressure and the voltage over the
 * last two periods. The travel is drawn many thousand times larger and grows by the decibel; time is slowed down.
 */
export function SceneView({ setup, shown, turns }: { setup: Setup; shown: MicrophoneFigures; turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const angle = 2 * Math.PI * turns;
  const shift = drawnTravel(setup, shown) * Math.sin(angle - shown.lag_rad);
  const plate = SCENE.skin + GAP_SCALE * setup.gap_um;
  const s = (key: string) => t(`experiments.microphone.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.microphone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Air setup={setup} angle={angle} />
      <Circuit setup={setup} />
      <Capsule setup={setup} shown={shown} shift={shift} />
      <Traces shown={shown} angle={angle} />
      <g fontSize={11} className="fill-current">
        <text x={SCENE.skin - 6} y={38} textAnchor="end">
          {s("skin")}
        </text>
        <text x={plate} y={38}>
          {s("plate")}
        </text>
        <text x={SCENE.skin + setup.gap_um} y={20} textAnchor="middle">
          {`${formatNumber(setup.gap_um, 0, locale)}\u00a0µm`}
        </text>
        <text x={8} y={SCENE.height - 8}>
          {`${formatNumber(setup.level_db, 0, locale)}\u00a0dB, ${formatNumber(setup.tone_hz, 0, locale)}\u00a0Hz`}
        </text>
      </g>
      <path d={`M${SCENE.skin},24 v5 M${plate},24 v5 M${SCENE.skin},26.5 H${plate}`} stroke="currentColor" />
      <text x={BOX.right} y={SCENE.height - 8} fontSize={18} fontWeight={700} textAnchor="end" fill={hue(VOLT_HUE)}>
        {voltageText(shown.output_mv, locale)}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units: three decades of millivolts over four of tones. */
const CHART = { width: 360, height: 214, left: 34, right: 346, top: 34, base: 178, low: -1, high: 2 } as const;
const DECADES = Math.log10(TONE_HZ[1] / TONE_HZ[0]);
const TONES = Array.from({ length: 161 }, (_, i) => Math.min(TONE_HZ[1], TONE_HZ[0] * 10 ** ((i * DECADES) / 160)));

/**
 * What the microphone gives for one pascal at each tone, in millivolts: the reader's as the heavy line with a dot at the tone
 * set, the page's at its start dashed, the resonance as an upright line. What lies under a tenth of a millivolt runs along the foot.
 */
export function ResponseChart({ setup, start }: { setup: Setup; start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.microphone.chart.${key}`);
  const perPascal = (at: MicrophoneFigures) => at.output_mv / at.pressure_pa;
  const x = (hz: number) => CHART.left + (Math.log10(hz / TONE_HZ[0]) / DECADES) * (CHART.right - CHART.left);
  const y = (mv: number) => {
    const up = mv > 0 ? clamp(Math.log10(mv), CHART.low, CHART.high) : CHART.low;
    return CHART.base - ((up - CHART.low) / (CHART.high - CHART.low)) * (CHART.base - CHART.top);
  };
  const line = (of: Setup) =>
    TONES.map((hz) => `${x(hz).toFixed(1)},${y(perPascal(figures({ ...of, tone_hz: hz }))).toFixed(1)}`).join(" ");
  const now = figures(setup);
  const at = x(now.resonance_hz);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.microphone.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("axis_mv")}
        </text>
        <text x={CHART.right} y={13} textAnchor="end" fill={hue(START_HUE)}>
          {c("start")}
        </text>
        <text x={at - 4} y={28} textAnchor="end">
          {c("resonance")}
        </text>
        {[0.1, 1, 10, 100].map((mv) => (
          <text key={mv} x={CHART.left - 4} y={y(mv) + 3} textAnchor="end">
            {formatSig(mv, locale, 1)}
          </text>
        ))}
        {[10, 100, 1000, 10_000, 100_000].map((hz) => (
          <text key={hz} x={x(hz)} y={CHART.base + 13} textAnchor={hz === 100_000 ? "end" : "middle"}>
            {formatNumber(hz, 0, locale)}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 6} textAnchor="end">
          {c("axis_hz")}
        </text>
      </g>
      {[0.1, 1, 10, 100].map((mv) => (
        <line
          key={mv}
          x1={CHART.left}
          y1={y(mv)}
          x2={CHART.right}
          y2={y(mv)}
          stroke="currentColor"
          strokeOpacity={mv === 0.1 ? 1 : 0.18}
        />
      ))}
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={at} y1={20} x2={at} y2={CHART.base} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="2 3" />
      <polyline points={line(start)} fill="none" stroke={hue(START_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
      <polyline points={line(setup)} fill="none" stroke={hue(VOLT_HUE)} strokeWidth={2.6} />
      <circle cx={x(setup.tone_hz)} cy={y(perPascal(now))} r={4.5} fill={hue(SOUND_HUE)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

/** The atoms' drawing in its own units: one atom's width, the first column's left edge, the rows' top. */
const ATOMS = { width: 360, height: 186, wide: 44, left: 82, top: 12, columns: 4, rows: 3 } as const;

/**
 * The skin's travel beside its own atoms, both to one scale: the skin's outermost four layers of nickel atoms at the end of
 * their way, the last layer's place at rest dashed, and between the two edges how far the skin has gone, for the start setup.
 */
export function AtomView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const { wide, left, top, columns, rows } = ATOMS;
  const travel = shown.atoms * wide;
  const rest = left + columns * wide;
  const foot = top + rows * wide;
  const cells = Array.from({ length: columns * rows }, (_, k) => [k % columns, Math.floor(k / columns)] as const);
  const middle = (column: number) => left + (column + 0.5) * wide;
  return (
    <svg
      viewBox={`0 0 ${ATOMS.width} ${ATOMS.height}`}
      role="img"
      aria-label={t("experiments.microphone.view_atoms")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {cells.map(([column, row]) => (
        <circle
          key={`${column}-${row}`}
          cx={middle(column) + travel}
          cy={top + (row + 0.5) * wide}
          r={wide / 2 - 1}
          className="fill-current"
          fillOpacity={0.35}
          stroke="currentColor"
        />
      ))}
      {Array.from({ length: rows }, (_, row) => (
        <circle
          key={row}
          cx={middle(columns - 1)}
          cy={top + (row + 0.5) * wide}
          r={wide / 2 - 1}
          fill="none"
          stroke={hue(VOLT_HUE)}
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      ))}
      <g stroke={hue(VOLT_HUE)} strokeWidth={2}>
        <path d={`M${rest},${top - 6} V${foot + 14} M${rest + travel},${top - 6} V${foot + 14}`} />
        <path d={`M${rest},${foot + 10} H${rest + travel}`} strokeWidth={4} />
      </g>
      <path
        d={`M${left + travel},${foot + 5} v10 M${left + travel + wide},${foot + 5} v10 M${left + travel},${foot + 10} h${wide}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={rest + travel / 2} y={foot + 31}>
          {lengthText(shown.travel_nm, locale)}
        </text>
        <text x={left + travel + wide / 2} y={foot + 31}>
          {lengthText(ATOM_NM, locale)}
        </text>
      </g>
    </svg>
  );
}
