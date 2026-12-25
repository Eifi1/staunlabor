/**
 * The drawings of the page of the atoms kept still: `AtomsView`, the hundred arrows, `ShareChart`, the share in
 * the other state over the run, and `LooksChart`, that share over the number of looks beside what was measured.
 *
 * Apart from `quantumzeno-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `quantumzeno-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/quantumzeno.ts`). Nothing flashes at a look, since there are up to eight a second (WCAG 2.3.1): an
 * arrow stands up again, and only an atom that changed takes another colour.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  chance,
  FIELD_MS,
  figures,
  MEASURED,
  moment,
  UNCERTAINTY,
  type Kind,
  type Moment,
  type Setup,
} from "./simulate/quantumzeno";
import { STAGE, VIEW_FRAME } from "./stage";

const BRIGHT_HUE = 4;
const LINE_HUE = 2;

/** Ten rows of ten, a line of words under them. */
const SCENE = { width: 400, height: 426, left: 10, top: 8, cell: 38, row: 10 };

const CHART = { width: 460, height: 236, left: 48, right: 446, top: 34, base: 190 };
/** Both charts reach a little past the field's end, for a last look that is over 1.1 ms after it. */
const CHART_MS = 260;
const CHART_STEP_MS = 2;

const TRICK = { width: 460, height: 270, left: 48, right: 450, top: 34, base: 218 };

const percent = (share: number, locale: string) => formatNumber(100 * share, 0, locale);

/** The hundred atoms: each an arrow, bright while its last look found it in the first state, dark in the other. */
export function AtomsView({ now, atoms, looks }: { now: Moment; atoms: readonly boolean[][]; looks: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, top, cell, row } = SCENE;
  const dark = atoms.filter((states) => states[now.looks]).length;
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.quantumzeno.view_atoms")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {atoms.map((states, atom) => {
        const down = states[now.looks];
        const x = left + cell * ((atom % row) + 0.5);
        const y = top + cell * (Math.floor(atom / row) + 0.5);
        return (
          <g key={atom} transform={`translate(${x} ${y})`}>
            <circle
              r={16}
              fill={down ? "none" : hue(BRIGHT_HUE)}
              fillOpacity={0.4}
              stroke={down ? "currentColor" : hue(BRIGHT_HUE)}
              strokeOpacity={down ? 0.5 : 1}
              strokeWidth={1.5}
            />
            <g
              transform={`rotate(${((down ? 180 : 0) + now.tilt_deg).toFixed(2)})`}
              style={{ color: "var(--text-primary)" }}
            >
              <line y1={11} y2={-5} stroke="currentColor" strokeWidth={2.5} />
              <path d="M0,-13 L5,-4 L-5,-4 Z" fill="currentColor" />
            </g>
          </g>
        );
      })}
      <text x={12} y={SCENE.height - 14} fontSize={16} className="fill-current">
        {`${t("experiments.quantumzeno.scene.looks")} ${n(now.looks)} / ${n(looks)}`}
      </text>
      <text x={SCENE.width - 12} y={SCENE.height - 14} fontSize={16} textAnchor="end" className="fill-current">
        {`${t("experiments.quantumzeno.scene.dark")} ${n(dark)} / ${n(atoms.length)}`}
      </text>
    </svg>
  );
}

/** The axes both charts share: the share upwards in per cent. */
function ShareAxis({ frame, word }: { frame: typeof CHART; word: string }) {
  const locale = useLocale();
  const y = (share: number) => frame.base - share * (frame.base - frame.top);
  return (
    <>
      <text x={8} y={18} fontSize={14} className="fill-current">
        {word}
      </text>
      <line x1={frame.left} y1={frame.top} x2={frame.left} y2={frame.base} stroke="currentColor" />
      <line x1={frame.left} y1={frame.base} x2={frame.right} y2={frame.base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={frame.left - 8} y={y(share) + 5} fontSize={14} textAnchor="end" className="fill-current">
          {percent(share, locale)}
        </text>
      ))}
    </>
  );
}

/** The share in the other state from the start to the end: with the looks, and dashed without any on the way. */
export function ShareChart({ setup, ms, now }: { setup: Setup; ms: number; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (at: number) => CHART.left + (at / CHART_MS) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const point = (at: number, share: number) => `${x(at).toFixed(1)},${y(share).toFixed(1)}`;
  const { line, free, marks } = useMemo(() => {
    const { end_ms } = figures(setup);
    const marks = Array.from(
      { length: setup.looks },
      (_, k) => end_ms - ((setup.looks - 1 - k) * FIELD_MS) / setup.looks,
    );
    const even = Array.from({ length: FIELD_MS / CHART_STEP_MS + 1 }, (_, k) => k * CHART_STEP_MS);
    // The places of the looks too, or a kink would be cut off between two steps.
    const times = [...even, ...marks].sort((a, b) => a - b);
    return {
      marks,
      line: times.map((at) => ({ at, share: moment(setup, at).share })),
      free: even.map((at) => ({ at, share: chance((setup.turn_deg * at) / FIELD_MS) })),
    };
  }, [setup]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.quantumzeno.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <ShareAxis frame={CHART} word={t("experiments.quantumzeno.chart.share")} />
      {marks.map((at) => (
        <line key={at} x1={x(at)} x2={x(at)} y1={CHART.base} y2={CHART.base + 7} stroke="currentColor" />
      ))}
      <polyline
        points={free.map(({ at, share }) => point(at, share)).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 5"
      />
      <polyline
        points={line.map(({ at, share }) => point(at, share)).join(" ")}
        fill="none"
        stroke={hue(LINE_HUE)}
        strokeWidth={3}
      />
      <circle cx={x(ms)} cy={y(now.share)} r={6} fill={hue(LINE_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
      {[0, FIELD_MS].map((at) => (
        <text key={at} x={x(at)} y={CHART.base + 24} fontSize={14} textAnchor="middle" className="fill-current">
          {formatNumber(at, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 38}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.quantumzeno.chart.time")}
      </text>
    </svg>
  );
}

/** What is in the other state at the end over the number of looks: two kinds of look worked out, and Itano's ions. */
export function LooksChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.quantumzeno.trick_chart.${key}`);
  const step = (TRICK.right - TRICK.left) / MEASURED.length;
  const y = (share: number) => TRICK.base - share * (TRICK.base - TRICK.top);
  const columns = useMemo(() => {
    const turned = (looks: number, kind: Kind) => figures({ looks, turn_deg: 180, kind }).turned;
    return MEASURED.map(([looks, , observed]) => ({
      looks,
      observed,
      instant: turned(looks, "instant"),
      pulse: turned(looks, "pulse"),
    }));
  }, []);
  const bar = { width: 11, instant: -19, pulse: -6 };
  const legend = { x: 200, y: 54, step: 24 };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.quantumzeno.view_looks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ShareAxis frame={TRICK} word={words("share")} />
      {columns.map(({ looks, observed, instant, pulse }, k) => {
        const x = TRICK.left + (k + 0.5) * step;
        return (
          <g key={looks}>
            <rect
              x={x + bar.instant}
              y={y(instant)}
              width={bar.width}
              height={TRICK.base - y(instant)}
              fill={hue(LINE_HUE)}
              fillOpacity={0.3}
              stroke={hue(LINE_HUE)}
            />
            <rect
              x={x + bar.pulse}
              y={y(pulse)}
              width={bar.width}
              height={TRICK.base - y(pulse)}
              fill={hue(LINE_HUE)}
            />
            <line
              x1={x + 15}
              x2={x + 15}
              y1={y(observed - UNCERTAINTY)}
              y2={y(observed + UNCERTAINTY)}
              stroke="currentColor"
              strokeWidth={2}
            />
            <circle cx={x + 15} cy={y(observed)} r={4} className="fill-current" />
            <text x={x} y={TRICK.base + 22} fontSize={14} textAnchor="middle" className="fill-current">
              {formatNumber(looks, 0, locale)}
            </text>
          </g>
        );
      })}
      <text
        x={(TRICK.left + TRICK.right) / 2}
        y={TRICK.height - 10}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {words("looks")}
      </text>
      <rect
        x={legend.x}
        y={legend.y - 11}
        width={12}
        height={12}
        fill={hue(LINE_HUE)}
        fillOpacity={0.3}
        stroke={hue(LINE_HUE)}
      />
      <rect x={legend.x} y={legend.y + legend.step - 11} width={12} height={12} fill={hue(LINE_HUE)} />
      <circle cx={legend.x + 6} cy={legend.y + 2 * legend.step - 5} r={4} className="fill-current" />
      {["instant", "pulse", "observed"].map((key, k) => (
        <text key={key} x={legend.x + 20} y={legend.y + k * legend.step} fontSize={14} className="fill-current">
          {words(key)}
        </text>
      ))}
    </svg>
  );
}
