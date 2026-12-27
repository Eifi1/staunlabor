/**
 * The drawings of the page of one voice against the orchestra: `SpectrumView`, `TrickView`.
 *
 * Apart from `singersformant-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `singersformant-sections.tsx` the text below it. Every level drawn is the port's (`simulate/singersformant.ts`).
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  envelopeDb,
  offsetDb,
  orchestraLineDb,
  partials,
  resonancesHz,
  SINGING_HZ,
  SPEAKING_HZ,
  TOP_HZ,
  type Setup,
} from "./simulate/singersformant";
import { STAGE, VIEW_FRAME } from "./stage";

const VOICE_HUE = 0;
const ORCHESTRA_HUE = 1;
const TICKS_HZ = [0, 1000, 2000, 3000, 4000, 5000] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A frame with the pitch across and the level up. */
interface Frame {
  left: number;
  right: number;
  top: number;
  base: number;
  db: readonly [number, number];
}
const xOf = (f: Frame, hz: number) => f.left + (hz / TOP_HZ) * (f.right - f.left);
const yOf = (f: Frame, db: number) =>
  f.base - ((clamp(db, f.db[0], f.db[1]) - f.db[0]) / (f.db[1] - f.db[0])) * (f.base - f.top);

/** The grid with its numbers: kilohertz under it, decibels at its left. */
function Grid({ frame, ticksDb }: { frame: Frame; ticksDb: readonly number[] }) {
  const locale = useLocale();
  return (
    <g fontSize={12} className="fill-current">
      <text x={frame.left - 6} y={frame.top - 10} textAnchor="end">
        dB
      </text>
      {ticksDb.map((db) => (
        <Fragment key={db}>
          <line
            x1={frame.left}
            y1={yOf(frame, db)}
            x2={frame.right}
            y2={yOf(frame, db)}
            stroke="currentColor"
            strokeOpacity={0.16}
          />
          <text x={frame.left - 6} y={yOf(frame, db) + 4} textAnchor="end">
            {formatNumber(db, 0, locale)}
          </text>
        </Fragment>
      ))}
      {TICKS_HZ.map((hz) => (
        <text key={hz} x={xOf(frame, hz)} y={frame.base + 17} textAnchor={hz === TOP_HZ ? "end" : "middle"}>
          {hz === TOP_HZ ? "5 kHz" : hz / 1000}
        </text>
      ))}
      <line x1={frame.left} y1={frame.base} x2={frame.right} y2={frame.base} stroke="currentColor" />
    </g>
  );
}

const SPECTRUM: Frame = { left: 40, right: 428, top: 42, base: 236, db: [30, 100] };
const KEY = { height: 334, x: 22, rows: [274, 292, 310, 327] } as const;
const POINTS = 200;

/** What the area, the sticks and the dashed line mean, in four rows under the drawing. */
function SpectrumKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [area, heard, hidden, tract] = KEY.rows.map((y) => y - 4);
  const text = KEY.x + 34;
  return (
    <g fontSize={13} className="fill-current">
      <rect x={KEY.x} y={area - 5} width={24} height={10} fill={hue(ORCHESTRA_HUE)} fillOpacity={0.3} />
      <line x1={KEY.x} y1={area - 5} x2={KEY.x + 24} y2={area - 5} stroke={hue(ORCHESTRA_HUE)} strokeWidth={2} />
      <line x1={KEY.x} y1={heard} x2={KEY.x + 20} y2={heard} stroke={hue(VOICE_HUE)} strokeWidth={3} />
      <circle cx={KEY.x + 20} cy={heard} r={4.5} fill={hue(VOICE_HUE)} />
      <line x1={KEY.x} y1={hidden} x2={KEY.x + 24} y2={hidden} stroke="currentColor" strokeWidth={2} />
      <line
        x1={KEY.x}
        y1={tract}
        x2={KEY.x + 24}
        y2={tract}
        stroke={hue(VOICE_HUE)}
        strokeWidth={1.6}
        strokeDasharray="4 3"
      />
      {(["orchestra", "heard", "hidden", "tract"] as const).map((key, i) => (
        <text key={key} x={text} y={KEY.rows[i]}>
          {t(`experiments.singersformant.view.${key}`)}
        </text>
      ))}
    </g>
  );
}

/** The voice's partials as sticks over the pitch, the orchestra's average as an area; the resonances F1 to F5 on top. */
export function SpectrumView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const f = SPECTRUM;
  const resonances = resonancesHz(setup.centre_hz, setup.span_hz);
  const offset = offsetDb(setup);
  const line = Array.from({ length: POINTS + 1 }, (_, i) => {
    const hz = (i / POINTS) * TOP_HZ;
    return `${xOf(f, hz).toFixed(1)},${yOf(f, orchestraLineDb(setup.orchestra_db, hz)).toFixed(1)}`;
  }).join(" ");
  const tract = Array.from({ length: POINTS }, (_, i) => {
    const hz = ((i + 1) / POINTS) * TOP_HZ;
    return `${xOf(f, hz).toFixed(1)},${yOf(f, envelopeDb(hz, resonances) + offset).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 440 ${KEY.height}`}
      role="img"
      aria-label={t("experiments.singersformant.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${f.left},${f.base} ${line} ${f.right},${f.base}`}
        fill={hue(ORCHESTRA_HUE)}
        fillOpacity={0.22}
      />
      <Grid frame={f} ticksDb={[40, 60, 80, 100]} />
      <polyline points={line} fill="none" stroke={hue(ORCHESTRA_HUE)} strokeWidth={2.4} />
      <polyline points={tract} fill="none" stroke={hue(VOICE_HUE)} strokeWidth={1.3} strokeDasharray="4 3" />
      {resonances.map((hz, i) => (
        <g key={i}>
          <text x={xOf(f, hz)} y={18} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {`F${i + 1}`}
          </text>
          <path d={`M ${xOf(f, hz)} 32 l -4 -8 h 8 z`} className="fill-current" />
        </g>
      ))}
      {partials(setup)
        .filter((p) => p.level_db > f.db[0])
        .map((p) => {
          const over = p.over_db >= 0;
          const [x, y] = [xOf(f, p.hz), yOf(f, p.level_db)];
          return (
            <g key={p.hz}>
              <line
                x1={x}
                y1={f.base}
                x2={x}
                y2={y}
                stroke={over ? hue(VOICE_HUE) : "currentColor"}
                strokeWidth={over ? 3 : 1.8}
              />
              {over && <circle cx={x} cy={y} r={4.5} fill={hue(VOICE_HUE)} />}
            </g>
          );
        })}
      <SpectrumKey />
    </svg>
  );
}

/** The trick: the start's voice and orchestra, the partials against the orchestra's line, spoken and sung. */
const TRICK: Frame = { left: 40, right: 428, top: 32, base: 204, db: [-50, 10] };
const TRICK_START: Omit<Setup, "centre_hz" | "span_hz"> = { voice_db: 87, orchestra_db: 90, pitch_hz: 147 };

function TrickLine({ upper, hue, dashed }: { upper: readonly [number, number]; hue: string; dashed?: boolean }) {
  const points = partials({ ...TRICK_START, centre_hz: upper[0], span_hz: upper[1] }).map((p) => ({
    key: p.hz,
    x: xOf(TRICK, p.hz),
    y: yOf(TRICK, p.over_db),
  }));
  return (
    <g>
      <polyline
        points={points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue}
        strokeWidth={1.8}
        strokeDasharray={dashed ? "5 4" : undefined}
      />
      {points.map(({ key, x, y }) => (
        <circle key={key} cx={x} cy={y} r={2.8} fill={hue} />
      ))}
    </g>
  );
}

/** How far each partial stands above or below the orchestra, at the same overall level: as in speech, and sung. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.singersformant.trick.${key}`);
  const zero = yOf(TRICK, 0);
  return (
    <svg
      viewBox="0 0 440 284"
      role="img"
      aria-label={t("experiments.singersformant.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Grid frame={TRICK} ticksDb={[-40, -20, 0]} />
      <line x1={TRICK.left} y1={zero} x2={TRICK.right} y2={zero} stroke={hue(ORCHESTRA_HUE)} strokeWidth={2.4} />
      <TrickLine upper={SPEAKING_HZ} hue="currentColor" dashed />
      <TrickLine upper={SINGING_HZ} hue={hue(VOICE_HUE)} />
      <g fontSize={13} className="fill-current">
        <line x1={22} y1={238} x2={46} y2={238} stroke={hue(ORCHESTRA_HUE)} strokeWidth={2.4} />
        <text x={56} y={242}>
          {w("orchestra")}
        </text>
        <line x1={22} y1={256} x2={46} y2={256} stroke="currentColor" strokeWidth={1.8} strokeDasharray="5 4" />
        <text x={56} y={260}>
          {w("speaking")}
        </text>
        <line x1={22} y1={274} x2={46} y2={274} stroke={hue(VOICE_HUE)} strokeWidth={1.8} />
        <circle cx={34} cy={274} r={2.8} fill={hue(VOICE_HUE)} />
        <text x={56} y={278}>
          {w("singing")}
        </text>
      </g>
    </svg>
  );
}
