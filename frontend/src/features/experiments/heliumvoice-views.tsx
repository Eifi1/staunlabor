/**
 * The drawings of the voice in helium: `TractView`, one mouth twice, in air and
 * with the breath the reader mixed; `SpectrumView`, what leaves the lips; and
 * `GasView`, the trick's curves of the speed against the share.
 *
 * Every number drawn is the port's (`simulate/heliumvoice.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  GASES,
  TOP_HZ,
  formantsHz,
  pulse,
  ratio,
  type Gas,
  type Setup,
  type VoiceFigures,
} from "./simulate/heliumvoice";
import { level, preset, type Tube } from "./simulate/vowels";
import { STAGE, VIEW_FRAME } from "./stage";

const AIR_HUE = 2;
const GAS_HUE = 4;

/** Two tracts, one above the other, the folds on the left; `scale` px a centimetre both ways. */
const TRACT = { width: 340, height: 188, left: 44, scale: 14, rows: [50, 140] } as const;
const DOTS = 40;
/** A gas particle's drawn size: helium's light, sulphur hexafluoride's heavy. */
const DOT_R = { air: 1.5, helium: 1, sf6: 2.6 } as const;
/** Two spacings that never fall in step: a dot's height, and whether it is gas or air. */
const GOLDEN = 0.618034;
const SILVER = 0.414214;

const radiusPx = (areaCm2: number) => Math.sqrt(areaCm2 / Math.PI) * TRACT.scale;
const radiusAt = ({ areas_cm2: areas }: Tube, place: number) =>
  radiusPx(areas[Math.min(areas.length - 1, Math.floor(place * areas.length))]);

/** The wall as a closed outline, stepped as the tract's sections are. */
function outline(tube: Tube, axis: number): string {
  const piece = (tube.length_m * 100 * TRACT.scale) / tube.areas_cm2.length;
  const side = (sign: 1 | -1) =>
    tube.areas_cm2.flatMap((area, i) =>
      [i, i + 1].map((k) => `${(TRACT.left + k * piece).toFixed(1)},${(axis + sign * radiusPx(area)).toFixed(1)}`),
    );
  return [...side(-1), ...side(1).reverse()].join(" ");
}

/** One tract: its wall, the gas in it, the folds, and the crest their last beat sent off. */
function Tract({
  tube,
  axis,
  gas,
  share,
  speed,
  pitchHz,
  clockS,
}: {
  tube: Tube;
  axis: number;
  gas: Gas;
  share: number;
  speed: number;
  pitchHz: number;
  clockS: number;
}) {
  const hue = useChartHue();
  const long = tube.length_m * 100 * TRACT.scale;
  const [place, strength] = pulse(clockS, pitchHz, tube.length_m, speed);
  const phase = (clockS * pitchHz) % 1;
  // Shut in the beat's first half, the crest starting as they close; open in the second.
  const open = 1 + (phase > 0.5 ? 4 * Math.sin(2 * Math.PI * (phase - 0.5)) : 0);
  const crest = TRACT.left + place * long;
  const r = radiusAt(tube, place);
  return (
    <g>
      <polygon points={outline(tube, axis)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {Array.from({ length: DOTS }, (_, k) => {
        const at = (k + 0.5) / DOTS;
        const across = 2 * ((k * GOLDEN) % 1) - 1;
        const kind = ((k + 0.5) * SILVER) % 1 < share ? gas : "air";
        return (
          <circle
            key={k}
            cx={TRACT.left + at * long}
            cy={axis + across * Math.max(0, radiusAt(tube, at) - 3)}
            r={DOT_R[kind]}
            fill={hue(kind === "air" ? AIR_HUE : GAS_HUE)}
          />
        );
      })}
      <line
        x1={crest}
        y1={axis - r}
        x2={crest}
        y2={axis + r}
        stroke="currentColor"
        strokeWidth={6}
        strokeOpacity={0.15 + 0.85 * strength}
      />
      {([-1, 1] as const).map((sign) => (
        <ellipse key={sign} cx={35} cy={axis + sign * (5 + open)} rx={7} ry={5} className="fill-current" />
      ))}
    </g>
  );
}

/** The same mouth twice, above with air, below with the breath: the folds beat
 *  together, the crest runs through each at its own speed. */
export function TractView({ setup, shown, clockS }: { setup: Setup; shown: VoiceFigures; clockS: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tube = preset("mri", setup.vowel);
  const v = (key: string, values?: Record<string, string>) => t(`experiments.heliumvoice.tract.${key}`, values);
  const common = { tube, gas: setup.gas, pitchHz: setup.pitch_hz, clockS };
  const speed = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRACT.width} ${TRACT.height}`}
      role="img"
      aria-label={t("experiments.heliumvoice.view_tract")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Tract {...common} axis={TRACT.rows[0]} share={0} speed={shown.air_m_s} />
      <Tract {...common} axis={TRACT.rows[1]} share={setup.share_pct / 100} speed={shown.speed_m_s} />
      <text x={8} y={15} fontSize={11} className="fill-current">
        {v("air", { speed: speed(shown.air_m_s) })}
      </text>
      <text x={8} y={104} fontSize={11} className="fill-current">
        {v("breath", {
          share: formatNumber(setup.share_pct, Number.isInteger(setup.share_pct) ? 0 : 1, locale),
          gas: t(`experiments.heliumvoice.gases.${setup.gas}`),
          speed: speed(shown.speed_m_s),
        })}
      </text>
      <text x={8} y={TRACT.height - 5} fontSize={10} className="fill-current">
        {v("folds")}
      </text>
      <text x={TRACT.width - 8} y={TRACT.height - 5} fontSize={10} textAnchor="end" className="fill-current">
        {v("lips")}
      </text>
    </svg>
  );
}

/** The spectrum's frame: 0 to `TOP_HZ` across, 0 to −`FLOOR_DB` down, three rows for the formants' names above. */
const SPEC = { width: 340, height: 196, left: 30, right: 320, top: 38, base: 168 } as const;
const FLOOR_DB = 60;
const ENVELOPE_POINTS = 320;

const xHz = (f: number) => SPEC.left + (f / TOP_HZ) * (SPEC.right - SPEC.left);
const yDb = (db: number) => SPEC.top + (Math.min(0, Math.max(-FLOOR_DB, db)) / -FLOOR_DB) * (SPEC.base - SPEC.top);

/** The curve the harmonics follow for these formants, and how to read a level in dB under its peak. */
function envelopeOf(formants: readonly number[]) {
  const at = Array.from({ length: ENVELOPE_POINTS }, (_, i) => ((i + 1) / ENVELOPE_POINTS) * TOP_HZ);
  const peak = Math.max(...at.map((f) => level(f, formants)));
  const y = (f: number) => yDb(20 * Math.log10(level(f, formants) / peak));
  return { y, points: at.map((f) => `${xHz(f).toFixed(1)},${y(f).toFixed(1)}`).join(" ") };
}

/** What leaves the lips with this breath: the folds' harmonics as lines, the
 *  curve they follow, the lowest three formants; dashed, the curve in air. */
export function SpectrumView({ setup, shown }: { setup: Setup; shown: VoiceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const air = useMemo(() => envelopeOf(formantsHz(setup.vowel, 1)), [setup.vowel]);
  const breath = useMemo(() => envelopeOf(formantsHz(setup.vowel, shown.ratio)), [setup.vowel, shown.ratio]);
  const lines = Array.from({ length: Math.floor(TOP_HZ / setup.pitch_hz) }, (_, i) => (i + 1) * setup.pitch_hz);
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.heliumvoice.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, -20, -40, -60].map((d) => (
        <text key={d} x={SPEC.left - 4} y={yDb(d) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {d}
        </text>
      ))}
      <text x={SPEC.left - 4} y={SPEC.top - 12} fontSize={9} textAnchor="end" className="fill-current">
        dB
      </text>
      {[0, 2, 4, 6].map((khz) => (
        <text
          key={khz}
          x={xHz(khz * 1000)}
          y={SPEC.base + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {khz}
        </text>
      ))}
      <text x={SPEC.right} y={SPEC.base + 12} fontSize={9} textAnchor="end" className="fill-current">
        8 kHz
      </text>
      <line x1={SPEC.left} y1={SPEC.base} x2={SPEC.right} y2={SPEC.base} stroke="currentColor" />
      {lines.map((f) => (
        <line key={f} x1={xHz(f)} y1={SPEC.base} x2={xHz(f)} y2={breath.y(f)} stroke={hue(GAS_HUE)} />
      ))}
      <polyline points={air.points} fill="none" stroke={hue(AIR_HUE)} strokeWidth={1.5} strokeDasharray="4 3" />
      <polyline points={breath.points} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {/* A row each, the first highest: a line starts at its own name, so none runs through another's. */}
      {shown.breath_hz.map((f, i) =>
        f > TOP_HZ ? null : (
          <g key={i}>
            <line x1={xHz(f)} y1={4 + 10 * i} x2={xHz(f)} y2={SPEC.top} stroke="currentColor" strokeDasharray="2 2" />
            <text x={xHz(f) + 3} y={12 + 10 * i} fontSize={9} className="fill-current">{`F${i + 1}`}</text>
          </g>
        ),
      )}
    </svg>
  );
}

/** The trick's frame: the share across, the resonances' factor up. */
const GAS = { width: 340, height: 184, left: 28, right: 326, top: 12, base: 152, most: 3.1 } as const;
const GAS_POINTS = 60;

/** How many times higher the tract answers against the gas's share, for both gases; the breath now as a dot. */
export function GasView({ gas, sharePct }: { gas: Gas; sharePct: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (pct: number) => GAS.left + (pct / 100) * (GAS.right - GAS.left);
  const y = (by: number) => GAS.base - (by / GAS.most) * (GAS.base - GAS.top);
  const curve = (of: Gas) =>
    Array.from({ length: GAS_POINTS + 1 }, (_, i) => i / GAS_POINTS)
      .map((share) => `${x(100 * share).toFixed(1)},${y(ratio(of, share)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${GAS.width} ${GAS.height}`}
      role="img"
      aria-label={t("experiments.heliumvoice.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={GAS.left} y1={GAS.base} x2={GAS.right} y2={GAS.base} stroke="currentColor" />
      <line x1={GAS.left} y1={y(1)} x2={GAS.right} y2={y(1)} stroke="currentColor" strokeDasharray="3 3" />
      {[0, 1, 2, 3].map((by) => (
        <text key={by} x={GAS.left - 5} y={y(by) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${by}×`}
        </text>
      ))}
      {[0, 25, 50, 75, 100].map((pct) => (
        <text key={pct} x={x(pct)} y={GAS.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(pct, 0, locale)}
        </text>
      ))}
      {GASES.map((of) => (
        <polyline
          key={of}
          points={curve(of)}
          fill="none"
          stroke={hue(of === "helium" ? GAS_HUE : AIR_HUE)}
          strokeWidth={2}
        />
      ))}
      <circle cx={x(sharePct)} cy={y(ratio(gas, sharePct / 100))} r={4.5} className="fill-current" />
      <text x={x(68)} y={y(2)} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.heliumvoice.gases.helium")}
      </text>
      <text x={GAS.right} y={y(0.6)} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.heliumvoice.gases.sf6")}
      </text>
      <text x={GAS.right} y={GAS.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.heliumvoice.trick.axis")}
      </text>
    </svg>
  );
}
