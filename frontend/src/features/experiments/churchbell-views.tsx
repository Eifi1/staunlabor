/**
 * The drawings of the church bell's page: `SceneView`, `NoteChart`, `RowsView`.
 *
 * Apart from `churchbell-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `churchbell-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/churchbell.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BELLS,
  NOMINAL,
  PARTIALS,
  SHIFTS,
  figures,
  type BellFigures,
  type BellKey,
  type Setup,
} from "./simulate/churchbell";
import { STAGE, VIEW_FRAME } from "./stage";

const PARTIAL_HUE = 0;
const NOTE_HUE = 1;
const SECOND_HUE = 2;

/**
 * The scene in its own units: the bell's middle; the partials' bars from `top` (0 dB) to `base`
 * (−60 dB), one octave `octave` wide, the nominal standing at `nominal` whatever the bell's height.
 */
const SCENE = { width: 560, height: 300, bell: 70, top: 128, base: 238, octave: 78, nominal: 318, db: 60 } as const;
const BAR = 6;
/** The least distance between two names that stand on end: Freiburg's tierce and nominal are nearer than that. */
const NAME = 11;

/** A church bell's outline about its middle, and Freiburg's old one, straight and long like a flowerpot. */
const OUTLINE = "M0,-62 C20,-62 27,-55 29,-34 C31,2 37,28 54,48 L-54,48 C-37,28 -31,2 -29,-34 C-27,-55 -20,-62 0,-62 Z";
const OLD_OUTLINE =
  "M0,-70 C22,-70 31,-63 33,-46 L40,24 C41,36 45,42 50,48 L-50,48 C-45,42 -41,36 -40,24 L-33,-46 C-31,-63 -22,-70 0,-70 Z";

/** The bell, wider and narrower at once as it rings, the clapper at its rim at the stroke. */
function Bell({ bell, ringing, struck, time }: { bell: BellKey; ringing: number; struck: boolean; time: string }) {
  const outline = bell === "freiburg" ? OLD_OUTLINE : OUTLINE;
  return (
    <g transform={`translate(${SCENE.bell},150)`}>
      <g transform={`rotate(${struck ? -24 : 0},0,-40)`} className="fill-current">
        <line x1={0} y1={-40} x2={0} y2={52} stroke="currentColor" strokeWidth={3} />
        <circle cx={0} cy={54} r={8} />
      </g>
      <path d={outline} fill="currentColor" fillOpacity={0.35} stroke="currentColor" strokeWidth={2} />
      <path d="M-9,-66 a9,9 0 1 1 18,0" fill="none" stroke="currentColor" strokeWidth={4} />
      {ringing > 0.01 &&
        [1 + 0.1 * ringing, 1 - 0.1 * ringing].map((wide) => (
          <path
            key={wide}
            d={outline}
            transform={`scale(${wide},1)`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.5}
          />
        ))}
      <text x={0} y={100} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
        {time}
      </text>
    </g>
  );
}

/** Where a frequency stands on the scene's scale: an octave as wide everywhere, as on a keyboard. */
const placeOf = (shown: BellFigures) => (hz: number) =>
  SCENE.nominal + SCENE.octave * Math.log2(hz / (2 * shown.half_nominal_hz));

/** How far each name stands aside from its bar, so that two close ones do not lie over each other. */
function namesAside(places: (number | null)[]): number[] {
  return places.map((at, i) =>
    places.reduce<number>((aside, other, j) => {
      if (at === null || other === null || i === j || Math.abs(at - other) >= NAME) return aside;
      return aside + (Math.sign(at - other) * (NAME - Math.abs(at - other))) / 2;
    }, 0),
  );
}

/** The partials: a bar as high as each is loud, its name and frequency standing on end above. */
function Partials({ shown }: { shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const place = placeOf(shown);
  const aside = namesAside(shown.partials_hz.map((hz) => (hz === null ? null : place(hz))));
  return (
    <g>
      {PARTIALS.map((key, i) => {
        const hz = shown.partials_hz[i];
        const db = shown.levels_db[i];
        if (hz === null) return null;
        const height = db === null ? 0 : Math.max(0, 1 + db / SCENE.db) * (SCENE.base - SCENE.top);
        const made = shown.makers.includes(i);
        return (
          <g key={key} fillOpacity={db === null ? 0.35 : 1}>
            <rect
              x={place(hz) - BAR / 2}
              y={SCENE.base - height}
              width={BAR}
              height={height}
              fill={hue(made ? NOTE_HUE : PARTIAL_HUE)}
            />
            <text
              transform={`translate(${place(hz) + aside[i] + 3.5},${SCENE.top - 6}) rotate(-90)`}
              fontSize={10}
              fontWeight={made ? 700 : 400}
              className="fill-current"
            >
              {`${t(`experiments.churchbell.partials.${key}`)} ${formatNumber(hz, 0, locale)} Hz`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The note heard, under the bars where it would stand, with the row 1 2 3 4 it is the missing first of. */
function HeardNote({ shown }: { shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const place = placeOf(shown);
  const at = place(shown.heard_hz);
  const hz = formatNumber(shown.heard_hz, 0, locale);
  const line = (x: number, colour: string) => (
    <line x1={x} y1={SCENE.top} x2={x} y2={SCENE.base} stroke={colour} strokeWidth={2} strokeDasharray="5 4" />
  );
  return (
    <g textAnchor="middle" fontSize={12} fontWeight={700}>
      {shown.kind !== "partial" && line(at, hue(NOTE_HUE))}
      {shown.other_hz !== null && (
        <>
          {line(place(shown.other_hz), hue(SECOND_HUE))}
          <text x={place(shown.other_hz)} y={SCENE.base + 38} className="fill-current">
            {`${formatNumber(shown.other_hz, 0, locale)} Hz`}
          </text>
        </>
      )}
      {[shown.heard_hz, ...shown.makers.map((i) => shown.partials_hz[i] ?? 0)].map(
        (f, k) =>
          shown.makers.length > 0 && (
            <g key={k}>
              <circle
                cx={place(f)}
                cy={SCENE.base + 12}
                r={8}
                fill={k === 0 ? "none" : hue(NOTE_HUE)}
                fillOpacity={0.25}
                stroke={hue(NOTE_HUE)}
                strokeDasharray={k === 0 ? "3 2" : undefined}
              />
              <text x={place(f)} y={SCENE.base + 16} fontSize={11} className="fill-current">
                {k + 1}
              </text>
            </g>
          ),
      )}
      <text x={at} y={SCENE.base + (shown.makers.length > 0 ? 38 : 20)} className="fill-current">
        {t(`experiments.churchbell.scene.${shown.kind === "partial" ? "real" : "strike"}`, { hz })}
      </text>
    </g>
  );
}

/** The bell struck, its partials by pitch and loudness, and the note heard, which stands among them or not. */
export function SceneView({ setup, shown }: { setup: Setup; shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ringing = 10 ** ((shown.levels_db[shown.loudest] ?? -SCENE.db) / 20);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.churchbell.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bell
        bell={setup.bell}
        ringing={ringing}
        struck={setup.time_s < 0.1}
        time={`${formatNumber(setup.time_s, 1, locale)} s`}
      />
      <line x1={142} y1={SCENE.base} x2={SCENE.width - 6} y2={SCENE.base} stroke="currentColor" />
      <Partials shown={shown} />
      <HeardNote shown={shown} />
    </svg>
  );
}

/** The chart in its own units: semitones across, the note heard upwards from `low` to `high` Hz. */
const CHART = { width: 340, height: 190, left: 40, right: 330, top: 22, base: 158, low: 50, high: 2000 } as const;
const STEP = 0.25;

/** The note heard when the same bell is made deeper or higher, and the second note a deep one has. */
export function NoteChart({ setup, shown }: { setup: Setup; shown: BellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { bell } = setup;
  const [low, high] = SHIFTS;
  const x = (shift: number) => CHART.left + ((shift - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (hz: number) =>
    CHART.base - (Math.log(hz / CHART.low) / Math.log(CHART.high / CHART.low)) * (CHART.base - CHART.top);
  const course = useMemo(
    () =>
      Array.from({ length: (high - low) / STEP + 1 }, (_, k) => low + k * STEP).map((shift) => {
        const f = figures({ bell, shift, only_three: false, time_s: 0 });
        return { shift, heard: f.heard_hz, other: f.other_hz, kind: f.kind, row: f.makers.join() };
      }),
    [bell, low, high],
  );
  // One line for each way the note comes about: between two of them it jumps.
  const runs = [...new Set(course.map(({ row }) => row))].map((row) => course.filter((point) => point.row === row));
  const second = course.filter(({ other }) => other !== null);
  const line = (points: string[], colour: string, dashed = false) => (
    <polyline
      key={points[0]}
      points={points.join(" ")}
      fill="none"
      stroke={colour}
      strokeWidth={2.4}
      strokeDasharray={dashed ? "4 3" : undefined}
    />
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.churchbell.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[50, 100, 200, 500, 1000, 2000].map((hz) => (
        <g key={hz}>
          <line x1={CHART.left} y1={y(hz)} x2={CHART.right} y2={y(hz)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={CHART.left - 4} y={y(hz) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(hz, 0, locale)}
          </text>
        </g>
      ))}
      {[-12, 0, 12, 24].map((shift) => (
        <text key={shift} x={x(shift)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(shift, 0, locale)}
        </text>
      ))}
      {runs.map((run) =>
        line(
          run.map((point) => `${x(point.shift).toFixed(1)},${y(point.heard).toFixed(1)}`),
          hue(run[0].kind === "partial" ? PARTIAL_HUE : NOTE_HUE),
        ),
      )}
      {second.length > 0 &&
        line(
          second.map((point) => `${x(point.shift).toFixed(1)},${y(point.other ?? CHART.low).toFixed(1)}`),
          hue(SECOND_HUE),
          true,
        )}
      <circle cx={x(setup.shift)} cy={y(shown.heard_hz)} r={4.5} fill={hue(NOTE_HUE)} stroke="currentColor" />
      <text x={6} y={12} fontSize={9} className="fill-current">
        {t("experiments.churchbell.chart.heard")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.churchbell.chart.shift")}
      </text>
    </svg>
  );
}

/** The trick in its own units: every bell a row, the note heard at `one`, an octave `octave` wide. */
const ROWS = { width: 560, height: 236, one: 150, octave: 108, top: 44, row: 62 } as const;
/** An octave up each of the three bells has one strike note, so all can be laid over one another by it. */
const COMPARED = 12;

/** Three bells laid over one another by the note heard: at 2, 3 and 4 times it each has a partial, at 1 none. */
export function RowsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (times: number) => ROWS.one + ROWS.octave * Math.log2(times);
  const foot = ROWS.top + 3 * ROWS.row - 14;
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.churchbell.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[1, 2, 3, 4].map((times) => (
        <g key={times}>
          <line
            x1={x(times)}
            y1={24}
            x2={x(times)}
            y2={foot}
            stroke={hue(NOTE_HUE)}
            strokeWidth={1.5}
            strokeDasharray={times === 1 ? "5 4" : undefined}
          />
          <text x={x(times)} y={17} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current">
            {`${times}×`}
          </text>
        </g>
      ))}
      {(Object.keys(BELLS) as BellKey[]).map((bell, k) => {
        const shown = figures({ bell, shift: COMPARED, only_three: false, time_s: 0 });
        const y = ROWS.top + k * ROWS.row;
        return (
          <g key={bell}>
            <text x={12} y={y} fontSize={12} fontWeight={700} className="fill-current">
              {t(`experiments.churchbell.play.bell_${bell}`)}
            </text>
            <line x1={12} y1={y + 24} x2={ROWS.width - 12} y2={y + 24} stroke="currentColor" strokeOpacity={0.3} />
            {shown.partials_hz.map(
              (hz, i) =>
                hz !== null && (
                  <circle
                    key={PARTIALS[i]}
                    cx={x(hz / shown.heard_hz)}
                    cy={y + 24}
                    r={shown.makers.includes(i) ? 7 : 4.5}
                    fill={hue(shown.makers.includes(i) ? NOTE_HUE : PARTIAL_HUE)}
                    // The nominal ringed: in two bells it is the 2, in Freiburg it is not.
                    stroke={i === NOMINAL ? "currentColor" : "none"}
                    strokeWidth={2.5}
                  />
                ),
            )}
          </g>
        );
      })}
    </svg>
  );
}
