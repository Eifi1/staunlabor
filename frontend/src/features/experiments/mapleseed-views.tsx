/**
 * The drawings of the maple seed's page: `FallView`, `WingView`, `StartChart`, `TrickView`.
 *
 * Apart from `mapleseed-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `mapleseed-sections.tsx` the text below it, and this file the drawings. Every way, speed and share is the
 * port's (`simulate/mapleseed.ts`); the seeds and the tree are drawn for the eye, not to scale.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  along,
  CENTRE,
  flatAt,
  spinningAt,
  type MapleseedFigures,
  type Seed,
  type SeedMoment,
} from "./simulate/mapleseed";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the turning seed and the flat one, what drives the wing and what holds it back. */
const SPIN_HUE = 2;
const FLAT_HUE = 1;
const DRIVE_HUE = 4;
const HOLD_HUE = 3;

/** The turning is drawn so many times too slow: ten turns a second are only a flicker. */
const SLOWER = 10;
const f1 = (v: number) => v.toFixed(1);

/** How far the drawn wing has turned, radians, `t` seconds after the start. */
const angleAt = (figures: MapleseedFigures, t: number) => (2 * Math.PI * figures.turns_s * t) / SLOWER;

/** The scene: the tree at the left, the two let go side by side, the ground; the least width it shows, metres. */
const SCENE = { width: 560, height: 304, top: 40, ground: 252, flat: 92, spin: 132, right: 524, least: 10 } as const;
/** The drawn seed: from the axis to the tip and to the nut, and how flat the tip's circle looks from the side. */
const SEED = { wing: 30, nut: 11, tilt: 0.22 } as const;

/** A seed from the side at (x, y): the wing from the axis to the tip, the nut on the other side. */
function SideSeed({ x, y, angle, hue, circle }: { x: number; y: number; angle: number; hue: string; circle: boolean }) {
  const [c, s] = [Math.cos(angle), Math.sin(angle) * SEED.tilt];
  return (
    <g aria-hidden>
      {circle && (
        <ellipse cx={f1(x)} cy={f1(y)} rx={SEED.wing} ry={SEED.wing * SEED.tilt} fill={hue} fillOpacity={0.18} />
      )}
      <line
        x1={f1(x - SEED.nut * c)}
        y1={f1(y - SEED.nut * s)}
        x2={f1(x + SEED.wing * c)}
        y2={f1(y + SEED.wing * s)}
        stroke={hue}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={f1(x - SEED.nut * c)} cy={f1(y - SEED.nut * s)} r={5} fill={hue} />
    </g>
  );
}

function Tree() {
  return (
    <g aria-hidden stroke="currentColor" fill="none">
      <path d={`M34,${SCENE.ground} L34,120`} strokeWidth={9} />
      <path d="M34,170 L58,132 M34,150 L14,118" strokeWidth={4} />
      <path
        d="M34,34 C62,30 74,52 66,74 C80,92 70,124 46,124 C38,134 18,132 14,120 C2,108 4,86 10,76 C2,54 14,34 34,34 Z"
        fill="currentColor"
        fillOpacity={0.25}
        strokeWidth={1.5}
      />
    </g>
  );
}

/** The ways of both seeds down to now, dotted. */
function ways(seed: Seed, now: number, x: (from: number, m: number) => number, y: (m: number) => number) {
  const line = (at: typeof spinningAt, from: number, until: number) =>
    Array.from({ length: 61 }, (_, i) => at(seed, (until * i) / 60))
      .map((m) => `${f1(x(from, m.drift_m))},${f1(y(m.fallen_m))}`)
      .join(" ");
  return { spin: line(spinningAt, SCENE.spin, now), flat: line(flatAt, SCENE.flat, now) };
}

/** Both falls at one moment: from the tree to the ground, and how far the wind has taken each. */
export function FallView({
  seed,
  figures,
  now,
  spinning,
  flat,
  pace,
}: {
  seed: Seed;
  figures: MapleseedFigures;
  now: number;
  spinning: SeedMoment;
  flat: SeedMoment;
  pace: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, ground, right } = SCENE;
  const s = (key: string, o?: Record<string, string>) => t(`experiments.mapleseed.scene.${key}`, o);
  const across = (right - SCENE.spin) / Math.max(SCENE.least, figures.drift_m, figures.flat_drift_m);
  const x = (from: number, m: number) => from + m * across;
  const y = (m: number) => top + (m / seed.height_m) * (ground - 8 - top);
  const drawn = ways(seed, now, x, y);
  const seeds = [
    { key: "flat", at: flat, from: SCENE.flat, line: drawn.flat, tint: hue(FLAT_HUE), down: figures.flat_time_s },
    { key: "spinning", at: spinning, from: SCENE.spin, line: drawn.spin, tint: hue(SPIN_HUE), down: figures.time_s },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mapleseed.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Tree />
      <line x1={8} y1={ground} x2={552} y2={ground} stroke="currentColor" strokeWidth={2} />
      <text x={8} y={20} fontSize={14} className="fill-current">
        {`${formatNumber(seed.height_m, 0, locale)} m`}
      </text>
      <text x={92} y={20} fontSize={14} className="fill-current">
        {s("time", { t: formatNumber(now, 1, locale), pace: formatNumber(pace, 1, locale) })}
      </text>
      {seeds.map(({ key, at, from, line, tint, down }, i) => (
        <g key={key}>
          <polyline points={line} fill="none" stroke={tint} strokeWidth={2} strokeDasharray="2 5" />
          <SideSeed
            x={x(from, at.drift_m)}
            y={y(at.fallen_m)}
            angle={key === "flat" ? 0 : angleAt(figures, at.t_s)}
            hue={tint}
            circle={key === "spinning" && at.t_s < down}
          />
          <text x={546} y={22 + 20 * i} fontSize={15} fontWeight={600} textAnchor="end" fill={tint}>
            {`${s(key)} ${formatNumber(at.sink_m_s, 2, locale)} m/s`}
          </text>
          {now >= down && (
            <text
              x={f1(Math.min(482, x(from, at.drift_m)))}
              y={ground + 20 + 20 * i}
              fontSize={15}
              fontWeight={600}
              textAnchor="middle"
              fill={tint}
            >
              {`${s(key)} ${formatNumber(at.drift_m, 0, locale)} m`}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

const WING = { width: 340, height: 250, x: 170, y: 145, tip: 90, half: 13 } as const;

/** The seed from above: the tip's circle, the part of the wing the air drives and the part it holds back. */
export function WingView({ figures, at }: { figures: MapleseedFigures; at: SeedMoment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, tip, half } = WING;
  const change = tip * figures.drives_to;
  const nut = (tip * CENTRE) / (1 - CENTRE);
  const turned = (angleAt(figures, at.t_s) * 180) / Math.PI;
  const words = [
    { key: "drives", tint: hue(DRIVE_HUE) },
    { key: "holds", tint: hue(HOLD_HUE) },
  ];
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${WING.width} ${WING.height}`}
      role="img"
      aria-label={t("experiments.mapleseed.view_wing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {words.map(({ key, tint }, i) => (
        <text key={key} x={10} y={19 + 17 * i} fontSize={13} fontWeight={600} fill={tint}>
          {t(`experiments.mapleseed.wing.${key}`)}
        </text>
      ))}
      <circle cx={x} cy={y} r={tip} fill="none" stroke="currentColor" strokeDasharray="3 4" />
      <g transform={`rotate(${f1(turned % 360)} ${x} ${y})`} aria-hidden>
        <rect x={x - nut} y={y - 5} width={nut} height={10} fill="currentColor" />
        <rect x={x} y={y - half} width={change} height={2 * half} fill={hue(DRIVE_HUE)} />
        <path
          d={`M${f1(x + change)},${y - half} L${x + tip - 12},${y - half} Q${x + tip},${y - half} ${x + tip},${y} Q${x + tip},${y + half} ${x + tip - 12},${y + half} L${f1(x + change)},${y + half} Z`}
          fill={hue(HOLD_HUE)}
        />
        <circle cx={x - nut} cy={y} r={12} fill="currentColor" />
        <circle cx={x} cy={y} r={3.5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      </g>
    </svg>
  );
}

const CHART = { width: 340, height: 250, left: 40, right: 326, top: 62, base: 204 } as const;

/** A round step so that at most `most` of them make `span`. */
function stepFor(span: number, most: number): number {
  const ten = 10 ** Math.floor(Math.log10(span / most));
  return [1, 2, 5, 10].map((k) => k * ten).find((step) => span / step <= most) ?? 10 * ten;
}

/** The marks from naught to `span`, a round step apart. */
const ticks = (span: number, step: number) =>
  Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, i) => i * step);

/** The first moments of both falls: how fast each sinks. */
export function StartChart({ seed, figures, now }: { seed: Seed; figures: MapleseedFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const span = figures.settled_s * 2.4;
  const high = Math.max(figures.peak_m_s, figures.flat_m_s) * 1.1;
  const x = (s: number) => left + (s / span) * (right - left);
  const y = (v: number) => base - (v / high) * (base - top);
  const lines = useMemo(() => {
    const line = (at: typeof spinningAt, down: number) => {
      const until = Math.min(span, down);
      return Array.from({ length: 121 }, (_, i) => (until * i) / 120)
        .map(
          (s) => `${f1(left + (s / span) * (right - left))},${f1(base - (at(seed, s).sink_m_s / high) * (base - top))}`,
        )
        .join(" ");
    };
    return { spinning: line(spinningAt, figures.time_s), flat: line(flatAt, figures.flat_time_s) };
  }, [seed, figures, span, high, left, right, top, base]);
  const up = stepFor(high, 4);
  const over = stepFor(span, 5);
  const digits = (step: number) => (step < 1 ? 1 : 0);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mapleseed.view_start")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={19} fontSize={13} className="fill-current">
        {t("experiments.mapleseed.chart.speed")}
      </text>
      {(["spinning", "flat"] as const).map((key, i) => (
        <text
          key={key}
          x={10 + 150 * i}
          y={40}
          fontSize={13}
          fontWeight={600}
          fill={hue(key === "flat" ? FLAT_HUE : SPIN_HUE)}
        >
          {t(`experiments.mapleseed.scene.${key}`)}
        </text>
      ))}
      {ticks(high, up).map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, digits(up), locale)}
          </text>
        </g>
      ))}
      {ticks(span, over).map((s) => (
        <text key={s} x={x(s)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(s, digits(over), locale)}
        </text>
      ))}
      <polyline points={lines.flat} fill="none" stroke={hue(FLAT_HUE)} strokeWidth={2.2} />
      <polyline points={lines.spinning} fill="none" stroke={hue(SPIN_HUE)} strokeWidth={2.2} />
      {now <= span && <line x1={x(now)} y1={top} x2={x(now)} y2={base} stroke="currentColor" strokeOpacity={0.5} />}
      <text x={(left + right) / 2} y={CHART.height - 9} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.mapleseed.chart.foot")}
      </text>
    </svg>
  );
}

/** The trick's drawing: the wing across, the turning effect of the air up, from `low` to `high`. */
const TRICK = { width: 440, height: 270, left: 24, right: 416, top: 48, base: 214, low: -0.32, high: 0.12 } as const;

/** Where on the wing the air drives and where it holds back: two equal areas. The same for every seed of the model. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, low, high } = TRICK;
  const x = (share: number) => left + share * (right - left);
  const y = (turn: number) => base - ((turn - low) / (high - low)) * (base - top);
  const places = Array.from({ length: 101 }, (_, i) => ({ share: i / 100, turn: along(i / 100)[1] }));
  const area = (part: typeof places) =>
    `M${f1(x(part[0].share))},${f1(y(0))} ` +
    part.map(({ share, turn }) => `L${f1(x(share))},${f1(y(turn))}`).join(" ") +
    ` L${f1(x(part[part.length - 1].share))},${f1(y(0))} Z`;
  const c = (key: string) => t(`experiments.mapleseed.trick.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.mapleseed.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={area(places.filter(({ turn }) => turn >= 0))} fill={hue(DRIVE_HUE)} fillOpacity={0.55} />
      <path d={area(places.filter(({ turn }) => turn < 0))} fill={hue(HOLD_HUE)} fillOpacity={0.55} />
      <line x1={left} y1={y(0)} x2={right} y2={y(0)} stroke="currentColor" strokeWidth={1.5} />
      <text x={10} y={20} fontSize={14} className="fill-current">
        {c("up")}
      </text>
      <text x={x(0.42)} y={y(0) + 22} fontSize={15} fontWeight={600} textAnchor="middle" fill={hue(DRIVE_HUE)}>
        {c("drives")}
      </text>
      <text x={x(0.8)} y={y(-0.2)} fontSize={15} fontWeight={600} textAnchor="end" fill={hue(HOLD_HUE)}>
        {c("holds")}
      </text>
      {[0, 25, 50, 75, 100].map((share) => (
        <text key={share} x={x(share / 100)} y={base + 22} fontSize={13} textAnchor="middle" className="fill-current">
          {formatNumber(share, 0, locale)}
        </text>
      ))}
      <text x={TRICK.width / 2} y={TRICK.height - 10} fontSize={12} textAnchor="middle" className="fill-current">
        {c("foot")}
      </text>
    </svg>
  );
}
