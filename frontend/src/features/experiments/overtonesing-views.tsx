/**
 * The drawings of the page `overtonesing`: `SongView` (the mouth and throat as a tube with their two narrow places, and under it the
 * partials that leave the lips) and `NotesChart` (which notes the partials are). The page (`overtonesing-page.tsx`) holds the
 * state and the play, `overtonesing-sections.tsx` the text below it. Every level drawn is the port's
 * (`simulate/overtonesing.ts`); the tube is a sketch, and its caption says so.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import {
  envelopeDb,
  figures,
  partialsDb,
  resonancesHz,
  TOP_HZ,
  type Song,
  type SongFigures,
} from "./simulate/overtonesing";
import { STAGE, VIEW_FRAME } from "./stage";

/** The page's three buttons: ordinary singing, the resonances on the eighth partial, and between the eighth and the ninth. */
export const PICTURES = [
  { key: "vowel", target_hz: 1200, tight: 0 },
  { key: "two", target_hz: 1200, tight: 100 },
  { key: "miss", target_hz: 1275, tight: 100 },
] as const;

/** The whole drawing in its own units. */
const VIEW = { width: 360, height: 292 };
/** The tube from the vocal folds to the lips, 17 cm long: units a centimetre, its axis and half its height. */
const TUBE = { left: 40, cm: 17, scale: 17, axis: 45, half: 17 };
/** The two narrow places, centimetres from the vocal folds, their half widths and how much of the height they take at most. */
const UVULA = { at: 7.3, wide: 1.4, most: 0.72 };
const TIP = { at: 13, wide: 0.6, most: 0.88 };
/** Between these the place at the uvula goes from tight to open, Hz: 8 and 12 times 150 Hz in the measured singer. */
const UVULA_HZ = [1200, 1800];
/** The spectrum under it: two units a decibel. */
const PLOT = { left: 40, right: 348, top: 124, base: 268, high: 26, low: -46, name: 112 };
const LEVELS = [20, 0, -20, -40];
const KILOHERTZ = [1, 2, 3];

const toX = (hz: number) => PLOT.left + (hz / TOP_HZ) * (PLOT.right - PLOT.left);
const toY = (db: number) =>
  PLOT.base -
  ((Math.max(PLOT.low, Math.min(PLOT.high, db)) - PLOT.low) / (PLOT.high - PLOT.low)) * (PLOT.base - PLOT.top);
const tubeX = (cm: number) => TUBE.left + cm * TUBE.scale;
const minus = (db: number) => String(db).replace("-", "−");

/** Half the tube's height at `cm`, as the tongue narrows it: a sketch of what the singer's pictures showed. */
function halfHeight(song: Song, cm: number): number {
  const share = song.tight / 100;
  const low = Math.max(0, Math.min(1, (UVULA_HZ[1] - song.target_hz) / (UVULA_HZ[1] - UVULA_HZ[0])));
  const bump = ({ at, wide, most }: typeof TIP) => most * Math.exp(-(((cm - at) / wide) ** 2));
  return TUBE.half * (1 - share * bump(TIP) - share * low * bump(UVULA));
}

/** The mouth and throat laid straight, the vocal folds at the left. */
function Tube({ song }: { song: Song }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const places = Array.from({ length: 86 }, (_, i) => (i * TUBE.cm) / 85);
  const wall = (side: 1 | -1) =>
    places.map((cm) => `${tubeX(cm).toFixed(1)},${(TUBE.axis + side * halfHeight(song, cm)).toFixed(1)}`);
  return (
    <g>
      <polygon points={[...wall(-1), ...wall(1).reverse()].join(" ")} fill={hue(2)} fillOpacity={0.2} />
      {([-1, 1] as const).map((side) => (
        <polyline
          key={side}
          points={wall(side).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinejoin="round"
        />
      ))}
      <path
        d={`M${TUBE.left},${TUBE.axis - TUBE.half} V${TUBE.axis - 2} M${TUBE.left},${TUBE.axis + 2} V${TUBE.axis + TUBE.half}`}
        stroke={hue(0)}
        strokeWidth={4}
      />
      <g fontSize={12} className="fill-current">
        <text x={tubeX(UVULA.at)} y={18} textAnchor="middle">
          {t("experiments.overtonesing.scene.uvula")}
        </text>
        <text x={tubeX(TIP.at)} y={18} textAnchor="middle">
          {t("experiments.overtonesing.scene.tip")}
        </text>
        <text x={TUBE.left - 4} y={80}>
          {t("experiments.overtonesing.scene.folds")}
        </text>
        <text x={PLOT.right} y={80} textAnchor="end">
          {t("experiments.overtonesing.scene.lips")}
        </text>
      </g>
    </g>
  );
}

/** The envelope's line: every 20 Hz, and at each resonance itself, whose peak is narrower than that. */
function envelopePoints(song: Song): string {
  const places = Array.from({ length: (TOP_HZ - 60) / 20 + 1 }, (_, i) => 60 + 20 * i);
  const peaks = resonancesHz(song).filter((hz) => hz <= TOP_HZ);
  return [...places, ...peaks]
    .sort((a, b) => a - b)
    .map((hz) => `${toX(hz).toFixed(1)},${toY(envelopeDb(song, hz)).toFixed(1)}`)
    .join(" ");
}

/** The partials as they leave the lips; the drone's first and, if there are two notes, the melody's in colour. */
function Spectrum({ song, shown }: { song: Song; shown: SongFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const levels = partialsDb(song);
  const colour = (n: number) => {
    if (n === 1) return hue(0);
    return shown.kind === "two" && n === shown.partial ? hue(1) : "currentColor";
  };
  const melodyX = toX(shown.melody_hz);
  return (
    <g>
      {LEVELS.map((db) => (
        <line
          key={db}
          x1={PLOT.left}
          y1={toY(db)}
          x2={PLOT.right}
          y2={toY(db)}
          stroke="currentColor"
          strokeOpacity={0.18}
        />
      ))}
      <polyline points={envelopePoints(song)} fill="none" stroke={hue(2)} strokeWidth={1.6} strokeLinejoin="round" />
      {levels.map((db, i) => {
        const n = i + 1;
        const x = toX(n * song.pitch_hz);
        const strong = colour(n) !== "currentColor";
        return (
          <line
            key={n}
            x1={x}
            y1={PLOT.base}
            x2={x}
            y2={toY(db)}
            stroke={colour(n)}
            strokeWidth={strong ? 6 : 3.5}
            strokeOpacity={strong ? 1 : 0.55}
          />
        );
      })}
      <line x1={PLOT.left} y1={PLOT.base} x2={PLOT.right} y2={PLOT.base} stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        {LEVELS.map((db) => (
          <text key={db} x={PLOT.left - 5} y={toY(db) + 4} textAnchor="end">
            {minus(db)}
          </text>
        ))}
        <text x={PLOT.left - 5} y={PLOT.name} textAnchor="end">
          dB
        </text>
        {KILOHERTZ.map((khz) => (
          <text key={khz} x={toX(1000 * khz)} y={PLOT.base + 16} textAnchor="middle">
            {khz === 3 ? "3 kHz" : khz}
          </text>
        ))}
        <text x={toX(song.pitch_hz)} y={PLOT.base + 16} textAnchor="middle">
          {t("experiments.overtonesing.scene.drone")}
        </text>
        {shown.kind === "two" && (
          <text x={Math.max(96, Math.min(300, melodyX))} y={PLOT.name} textAnchor="middle" fontWeight={600}>
            {t("experiments.overtonesing.scene.melody", { partial: String(shown.partial) })}
          </text>
        )}
      </g>
    </g>
  );
}

/** The singer's mouth and throat, and what comes out of it. */
export function SongView({ song }: { song: Song }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.overtonesing.view_song")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Tube song={song} />
      <Spectrum song={song} shown={figures(song)} />
    </svg>
  );
}

/** The notes in their own units: an octave across, a row for each octave of partials. */
const NOTES = { width: 350, height: 192, left: 58, semitone: 23, top: 26, row: 48, low: 164 };
const ROWS = [8, 4, 2];
const BLACK = [1, 3, 6, 8, 10];
const WHITE = [0, 2, 4, 5, 7, 9, 11, 12];
/** The partials melodies are traditionally made of. */
const SUNG = [6, 8, 9, 10, 12, 13, 16];
const noteX = (semitones: number) => NOTES.left + semitones * NOTES.semitone;

/** Which notes the partials are, octave by octave, over a piano's keys: far apart below, close together above. */
export function NotesChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const names = t("experiments.overtonesing.chart.notes").split(" ");
  return (
    <svg
      viewBox={`0 0 ${NOTES.width} ${NOTES.height}`}
      role="img"
      aria-label={t("experiments.overtonesing.view_notes")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BLACK.map((key) => (
        <rect
          key={key}
          x={noteX(key) - 6}
          y={8}
          width={12}
          height={NOTES.low - 8}
          fill="currentColor"
          fillOpacity={0.14}
        />
      ))}
      {WHITE.map((key, i) => (
        <g key={key}>
          <line x1={noteX(key)} y1={8} x2={noteX(key)} y2={NOTES.low} stroke="currentColor" strokeOpacity={0.3} />
          <text x={noteX(key)} y={NOTES.low + 17} textAnchor="middle" fontSize={12} className="fill-current">
            {names[i]}
          </text>
        </g>
      ))}
      {ROWS.map((first, row) => {
        const y = NOTES.top + row * NOTES.row;
        return (
          <g key={first} fontSize={12} className="fill-current">
            <text x={6} y={y + 4}>{`${first}–${2 * first}`}</text>
            {Array.from({ length: first + 1 }, (_, i) => first + i).map((n) => {
              const x = noteX(12 * Math.log2(n / first));
              const sung = SUNG.includes(n);
              return (
                <g key={n}>
                  <circle
                    cx={x}
                    cy={y}
                    r={5}
                    fill={sung ? hue(1) : "var(--bg-surface-2)"}
                    stroke={sung ? hue(1) : "currentColor"}
                    strokeWidth={1.6}
                  />
                  <text x={x} y={y + 19} textAnchor="middle" fontWeight={sung ? 600 : undefined}>
                    {n}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
