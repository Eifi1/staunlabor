/**
 * The drawings of the antibodies' page: `SceneView`, `GrowthChart`, `ChanceChart`.
 *
 * Apart from `antibody-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `antibody-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/antibody.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  clone,
  HEAVY,
  KAPPA,
  LAMBDA,
  noneChance,
  type AntibodyFigures,
  type Cell,
  type Setup,
} from "./simulate/antibody";
import { STAGE, VIEW_FRAME } from "./stage";

const GERM_HUE = 1;
const KEY_HUE = 2;
const SECOND_HUE = 4;

/** The scene: the germ's face, a cut's row, a depth's length, the key's body, the cell and the clone. */
const VIEW = { width: 560, height: 300, middle: 124 } as const;
const FACE = { x: 150, row: 19, depth: 4.4, body: 84 } as const;
const GERM = { x: 76, r: 62 } as const;
const CELL = { x: 340, r: 34 } as const;
const CLONE = { x: 470, r: 72, most: 400 } as const;
/** The clone's cells lie by the golden angle, the first in the middle. */
const PLACES = Array.from({ length: CLONE.most }, (_, k) => {
  const r = (CLONE.r - 4) * Math.sqrt(k / CLONE.most);
  const a = k * 2.399963229728653;
  return [CLONE.x + r * Math.cos(a), VIEW.middle + r * Math.sin(a)] as const;
});

/** The germ: a round body with spikes, and at its face the bumps a key must take in. */
function Germ({ lock }: { lock: number[] }) {
  const hue = useChartHue();
  const top = VIEW.middle - (lock.length * FACE.row) / 2;
  const spikes = [80, 110, 140, 170, 200, 230, 260, 290].map((d) => (d * Math.PI) / 180);
  return (
    <g fill={hue(GERM_HUE)} stroke={hue(GERM_HUE)}>
      <circle cx={GERM.x} cy={VIEW.middle} r={GERM.r} fillOpacity={0.35} strokeWidth={2} />
      {spikes.map((a) => (
        <line
          key={a}
          x1={GERM.x + GERM.r * Math.cos(a)}
          y1={VIEW.middle - GERM.r * Math.sin(a)}
          x2={GERM.x + (GERM.r + 9) * Math.cos(a)}
          y2={VIEW.middle - (GERM.r + 9) * Math.sin(a)}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      <rect x={FACE.x - 24} y={top} width={24} height={lock.length * FACE.row} stroke="none" />
      {lock.map((depth, i) => (
        <rect
          key={i}
          x={FACE.x - 1}
          y={top + i * FACE.row + 1}
          width={1 + depth * FACE.depth}
          height={FACE.row - 2}
          stroke="none"
        />
      ))}
    </g>
  );
}

/** The cell's key: a block with a cut in every row, pushed in until its first row touches the germ, and beside every row
 *  a full dot where cut and bump agree; behind it the cell that carries it. */
function Key({ shown, lock }: { shown: Cell; lock: number[] }) {
  const hue = useChartHue();
  const top = VIEW.middle - (lock.length * FACE.row) / 2;
  const x = FACE.x + FACE.depth * Math.max(0, ...lock.map((depth, i) => depth - shown.key[i]));
  return (
    <g>
      <line
        x1={x + FACE.body}
        y1={VIEW.middle}
        x2={CELL.x}
        y2={VIEW.middle}
        stroke={hue(KEY_HUE)}
        strokeWidth={6}
        strokeOpacity={0.6}
      />
      {shown.key.map((depth, i) => (
        <g key={i}>
          <rect
            x={x + depth * FACE.depth}
            y={top + i * FACE.row + 1}
            width={FACE.body - depth * FACE.depth}
            height={FACE.row - 1}
            fill={hue(KEY_HUE)}
          />
          <circle
            cx={x + FACE.body - 11}
            cy={top + (i + 0.5) * FACE.row}
            r={4.5}
            fill={depth === lock[i] ? "var(--bg-surface-2)" : "none"}
            stroke="var(--bg-surface-2)"
            strokeWidth={1.5}
          />
        </g>
      ))}
      <circle cx={CELL.x} cy={VIEW.middle} r={CELL.r} fill="var(--bg-surface-2)" />
      <circle
        cx={CELL.x}
        cy={VIEW.middle}
        r={CELL.r}
        fill={hue(KEY_HUE)}
        fillOpacity={0.3}
        stroke={hue(KEY_HUE)}
        strokeWidth={2}
      />
      <circle cx={CELL.x} cy={VIEW.middle} r={13} fill={hue(KEY_HUE)} fillOpacity={0.6} />
    </g>
  );
}

/** Which pieces the cell's gene was put together from: the number of each, and of how many. */
function Pieces({ shown }: { shown: Cell }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const of = shown.light === "kappa" ? KAPPA : LAMBDA;
  const heavy = ["V", "D", "J"].map((name, i) => ({ name, piece: shown.heavy[i], of: HEAVY[i], x: 14 + i * 100 }));
  const light = ["V", "J"].map((name, i) => ({ name, piece: shown.light_pieces[i], of: of[i], x: 346 + i * 100 }));
  return (
    <g fontSize={15} className="fill-current">
      <text x={14} y={248}>
        {t("experiments.antibody.scene.heavy")}
      </text>
      <text x={346} y={248}>
        {`${t("experiments.antibody.scene.light")} ${shown.light === "kappa" ? "κ" : "λ"}`}
      </text>
      {[...heavy, ...light].map(({ name, piece, of: most, x }) => (
        <g key={x}>
          <rect
            x={x}
            y={256}
            width={94}
            height={28}
            rx={4}
            fill={hue(KEY_HUE)}
            fillOpacity={0.15}
            stroke={hue(KEY_HUE)}
          />
          <text x={x + 47} y={275} textAnchor="middle">
            {`${name} ${piece} / ${most}`}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The germ with its bumps on the left, the key of the cell looked at pushed against it, the cell; once a key fits, the
 * clone of its cell on the right; at the foot the pieces the cell's gene was put together from.
 */
export function SceneView({
  lock,
  shown,
  number,
  copies,
}: {
  lock: number[];
  /** The cell looked at, `null` before the first, and its number. */
  shown: Cell | null;
  number: number;
  /** The cells grown from the one that fits, naught before. */
  copies: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.antibody.scene.${key}`, values);
  const clones = s("copies", { copies: formatNumber(Math.floor(copies), 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.antibody.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Germ lock={lock} />
      <text x={GERM.x} y={22} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
        {s("germ")}
      </text>
      {shown && (
        <>
          <Key shown={shown} lock={lock} />
          <text x={290} y={22} fontSize={15} fontWeight={600} textAnchor="middle" className="fill-current">
            {s("cell", { number: formatNumber(number, 0, locale) })}
          </text>
          <Pieces shown={shown} />
        </>
      )}
      <circle
        cx={CLONE.x}
        cy={VIEW.middle}
        r={CLONE.r + 4}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="4 4"
      />
      {copies > 0 && (
        <>
          {PLACES.slice(0, Math.floor(copies)).map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r={2.9} fill={hue(KEY_HUE)} />
          ))}
          {/* Over the clone, a thousand million cells no further right than the frame. */}
          <text
            x={Math.min(CLONE.x, VIEW.width - 8 - 4.4 * clones.length)}
            y={22}
            fontSize={15}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {clones}
          </text>
        </>
      )}
    </svg>
  );
}

/** A chart's frame, in its own units. */
const CHART = { width: 360, height: 210, left: 46, right: 340, top: 46, bottom: 166 } as const;

/** A legend's stroke with its words. */
function Named({ x, tint, dash, text }: { x: number; tint: string; dash?: string; text: string }) {
  return (
    <>
      <line x1={x} y1={33} x2={x + 20} y2={33} stroke={tint} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={x + 26} y={37} fontSize={11} className="fill-current">
        {text}
      </text>
    </>
  );
}

/** Ten to the power `n`, or 1, as a chart's label. */
function Power({ x, y, n, anchor }: { x: number; y: number; n: number; anchor: "end" | "middle" }) {
  return (
    <text x={x} y={y} fontSize={11} textAnchor={anchor} className="fill-current">
      {n === 0 ? "1" : "10"}
      {n > 0 && (
        <tspan dy={-4} fontSize={8}>
          {n}
        </tspan>
      )}
    </text>
  );
}

/** The fitting cells over the days, each step up ten times as many: the first meeting from one cell, the second from
 *  those that waited, up to where there are enough; and where the clone is now. */
export function GrowthChart({ setup, shown, days }: { setup: Setup; shown: AntibodyFigures; days: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const g = (key: string) => t(`experiments.antibody.growth.${key}`);
  const { left, right, top, bottom } = CHART;
  const highest = Math.log10(setup.needed);
  const x = (day: number) => left + (day / shown.first_days) * (right - left);
  const y = (cells: number) => bottom - (Math.log10(cells) / highest) * (bottom - top);
  const powers = Array.from({ length: Math.floor(highest / 3) + 1 }, (_, i) => 3 * i);
  const ends = [{ day: shown.first_days, tint: KEY_HUE }];
  // The second meeting's end is written on the axis only where it stands clear of the first's and of naught.
  if (x(shown.first_days) - x(shown.second_days) > 34 && x(shown.second_days) - left > 24) {
    ends.push({ day: shown.second_days, tint: SECOND_HUE });
  }
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.antibody.view_growth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {g("axis")}
      </text>
      <Named x={8} tint={hue(KEY_HUE)} text={g("first")} />
      <Named x={180} tint={hue(SECOND_HUE)} dash="6 3" text={g("second")} />
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={right} y2={top} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="2 3" />
      {powers.map((n) => (
        <Power key={n} x={left - 9} y={y(10 ** n) + 4} n={n} anchor="end" />
      ))}
      <line x1={x(0)} y1={y(1)} x2={right} y2={top} stroke={hue(KEY_HUE)} strokeWidth={2.5} />
      <line
        x1={x(0)}
        y1={y(setup.memory)}
        x2={x(shown.second_days)}
        y2={top}
        stroke={hue(SECOND_HUE)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <text x={left} y={bottom + 15} fontSize={11} textAnchor="middle" className="fill-current">
        {formatNumber(0, 0, locale)}
      </text>
      {ends.map(({ day, tint }) => (
        <g key={tint}>
          <line x1={x(day)} y1={top} x2={x(day)} y2={bottom + 4} stroke={hue(tint)} strokeOpacity={0.5} />
          <text x={x(day)} y={bottom + 15} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(day, 1, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={bottom + 32} fontSize={11} textAnchor="end" className="fill-current">
        {g("days")}
      </text>
      {days !== null && (
        <circle cx={x(days)} cy={y(clone(setup, 1, days))} r={5} fill={hue(KEY_HUE)} stroke="currentColor" />
      )}
    </svg>
  );
}

/** The cuts whose curves are drawn, and the powers of ten the cells run over. */
const SHOWN_CUTS = [4, 5, 6];
const DECADES = { from: 2, to: 8 } as const;

/** How likely at least one key of so many fits, for keys of four, five and six cuts. */
export function ChanceChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.antibody.chance.${key}`);
  const { left, right, bottom } = CHART;
  const top = 32;
  const { from, to } = DECADES;
  const x = (power: number) => left + ((power - from) / (to - from)) * (right - left);
  const y = (share: number) => bottom - share * (bottom - top);
  const curve = (cuts: number) =>
    Array.from({ length: 121 }, (_, i) => from + (i / 120) * (to - from))
      .map((power) => `${x(power).toFixed(1)},${y(1 - noneChance(cuts, 10 ** power)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.antibody.view_chance")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {c("axis")}
      </text>
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={left - 6} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(100 * share, 0, locale)}
        </text>
      ))}
      {[2, 3, 4, 5, 6, 7, 8].map((power) => (
        <Power key={power} x={x(power)} y={bottom + 16} n={power} anchor="middle" />
      ))}
      {SHOWN_CUTS.map((cuts) => (
        <g key={cuts}>
          <polyline
            points={curve(cuts)}
            fill="none"
            stroke={hue(KEY_HUE)}
            strokeWidth={cuts === 5 ? 3 : 1.8}
            strokeDasharray={cuts === 5 ? undefined : "6 3"}
          />
          {/* Beside the curve's steepest part, where the next one is still a decade off. */}
          <text x={x(cuts + 0.12)} y={y(0.5) + 8} fontSize={12} fontWeight={600} className="fill-current">
            {cuts}
          </text>
        </g>
      ))}
      <text x={right} y={bottom + 34} fontSize={11} textAnchor="end" className="fill-current">
        {c("cells")}
      </text>
    </svg>
  );
}
