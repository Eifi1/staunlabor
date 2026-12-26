/**
 * The drawings of the page of the finger made of points: `FingerView`, `ErrorsChart`, `StrangersChart`.
 *
 * Apart from `fingerprint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fingerprint-sections.tsx` the text below it. Every number drawn is the port's (`simulate/fingerprint.ts`), the lines
 * are `fingerprint-ridges.ts`'s.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { ridgePath } from "./fingerprint-ridges";
import { POINTS, REACH_MM, type Attempt, type Finger } from "./simulate/fingerprint";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { right: 0, wrong: 2 } as const;

/** Two pictures of the sensor side by side, each as many millimetres as a turned and shifted finger needs. */
const VIEW = { width: 340, height: 216, top: 21, left: [2, 173], pane: 165, tall: 191 };
/** Units of the drawing per millimetre. */
const SCALE = VIEW.pane / 15.2;
/** How wide a smudge over a point that was not read is, and how long a point's direction is drawn, mm. */
const SMUDGE_MM = 0.95;
const TAIL_MM = 0.75;

const cosOf = (deg: number) => Math.cos((deg * Math.PI) / 180);
const sinOf = (deg: number) => Math.sin((deg * Math.PI) / 180);

/** The finger as it lies on the sensor, its read points marked, those not read smudged. */
function OnTheSensor({ finger, tried }: { finger: Finger; tried: Attempt }) {
  const hue = useChartHue();
  const lines = useMemo(() => ridgePath(finger), [finger]);
  const { placed } = tried;
  const read = new Set(placed.which);
  return (
    <>
      <g transform={`translate(${placed.x_mm} ${placed.y_mm}) rotate(${placed.turn_deg})`}>
        <path d={lines} fill="currentColor" fillRule="evenodd" />
        {finger.points.map(
          (p, k) =>
            !read.has(k) && (
              <circle key={k} cx={p.x_mm} cy={p.y_mm} r={SMUDGE_MM} fill="var(--bg-surface-2)" fillOpacity={0.88} />
            ),
        )}
      </g>
      <g fill="none" stroke={hue(HUE.wrong)} strokeWidth={0.17}>
        {placed.seen.map(([x, y], j) =>
          finger.points[placed.which[j]].fork ? (
            <rect key={j} x={x - 0.42} y={y - 0.42} width={0.84} height={0.84} />
          ) : (
            <circle key={j} cx={x} cy={y} r={0.47} />
          ),
        )}
      </g>
    </>
  );
}

/** The stored points, as rings as wide as the tolerance, laid on the read ones; the pairs that agree are filled. */
function Compared({ owner, tried }: { owner: Finger; tried: Attempt }) {
  const hue = useChartHue();
  const { match, placed } = tried;
  const stored = new Set(match.pairs.map(([i]) => i));
  const found = new Set(match.pairs.map(([, j]) => j));
  return (
    <>
      <g
        className="motion-safe:transition-transform motion-safe:duration-300"
        style={{ transform: `translate(${match.x_mm}px, ${match.y_mm}px) rotate(${match.turn_deg}deg)` }}
      >
        {owner.points.map((p, i) => {
          const agrees = stored.has(i);
          const ink = agrees ? hue(HUE.right) : "currentColor";
          return (
            <g key={i} stroke={ink} strokeWidth={0.09} strokeOpacity={agrees ? 1 : 0.65}>
              <circle
                cx={p.x_mm}
                cy={p.y_mm}
                r={REACH_MM}
                fill={agrees ? ink : "none"}
                fillOpacity={0.28}
                strokeDasharray={agrees ? undefined : "0.3 0.2"}
              />
              <line
                x1={p.x_mm}
                y1={p.y_mm}
                x2={p.x_mm + REACH_MM * cosOf(p.deg)}
                y2={p.y_mm + REACH_MM * sinOf(p.deg)}
              />
            </g>
          );
        })}
      </g>
      {placed.seen.map(([x, y, deg], j) => {
        const ink = found.has(j) ? "currentColor" : hue(HUE.wrong);
        return (
          <g key={j} stroke={ink} strokeWidth={0.14}>
            <line x1={x} y1={y} x2={x + TAIL_MM * cosOf(deg)} y2={y + TAIL_MM * sinOf(deg)} />
            <circle cx={x} cy={y} r={0.2} fill={ink} stroke="none" />
          </g>
        );
      })}
    </>
  );
}

/** The finger on the sensor, and beside it the stored points laid on the read ones. */
export function FingerView({ owner, finger, tried }: { owner: Finger; finger: Finger; tried: Attempt }) {
  const { t } = useTranslation();
  const panes = [
    { key: "sensor", content: <OnTheSensor finger={finger} tried={tried} /> },
    { key: "compared", content: <Compared owner={owner} tried={tried} /> },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.fingerprint.view_finger")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panes.map(({ key, content }, k) => (
        <g key={key}>
          <text x={VIEW.left[k] + VIEW.pane / 2} y={14} fontSize={11} textAnchor="middle" className="fill-current">
            {t(`experiments.fingerprint.finger.${key}`)}
          </text>
          <rect
            x={VIEW.left[k]}
            y={VIEW.top}
            width={VIEW.pane}
            height={VIEW.tall}
            rx={8}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.4}
          />
          <clipPath id={`fingerprint-${key}`}>
            <rect x={VIEW.left[k]} y={VIEW.top} width={VIEW.pane} height={VIEW.tall} rx={8} />
          </clipPath>
          <g clipPath={`url(#fingerprint-${key})`}>
            <g
              transform={`translate(${VIEW.left[k] + VIEW.pane / 2} ${VIEW.top + VIEW.tall / 2}) scale(${SCALE.toFixed(4)})`}
            >
              {content}
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 340, height: 216, left: 10, right: 330, tall: 64, lanes: [22, 112], ticks: 192, title: 208 };
/** A lane is at least so many tries high, so that the first few do not fill it. */
const LEAST_HIGH = 8;

/** How many tries ended with each number of points, the owner's above, the strangers' below; the mistakes in their own colour. */
export function ErrorsChart({
  needed,
  owner,
  strangers,
  mistakes,
}: {
  needed: number;
  owner: readonly number[];
  strangers: readonly number[];
  /** The strangers let in, and the owner's tries turned away. */
  mistakes: readonly [number, number];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, tall, lanes, ticks, title } = CHART;
  const step = (right - left) / (POINTS + 1);
  const x = (agree: number) => left + agree * step;
  const tries = String(owner.length);
  const rows = [
    {
      key: "owner",
      says: t("experiments.fingerprint.errors.owner", { out: String(mistakes[1]), tries }),
      scores: owner,
      wrong: (agree: number) => agree < needed,
    },
    {
      key: "strangers",
      says: t("experiments.fingerprint.errors.strangers", { let_in: String(mistakes[0]), tries }),
      scores: strangers,
      wrong: (agree: number) => agree >= needed,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fingerprint.view_errors")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row, k) => {
        const many = Array.from({ length: POINTS + 1 }, (_, agree) => row.scores.filter((n) => n === agree).length);
        const most = Math.max(LEAST_HIGH, ...many);
        const base = lanes[k] + tall;
        return (
          <g key={row.key}>
            <text x={left} y={lanes[k] - 8} fontSize={11} className="fill-current">
              {row.says}
            </text>
            {many.map(
              (count, agree) =>
                count > 0 && (
                  <rect
                    key={agree}
                    x={x(agree) + 0.8}
                    y={base - (count / most) * tall}
                    width={step - 1.6}
                    height={(count / most) * tall}
                    fill={hue(row.wrong(agree) ? HUE.wrong : HUE.right)}
                  />
                ),
            )}
            <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
            <line
              x1={x(needed)}
              y1={lanes[k] - 3}
              x2={x(needed)}
              y2={base + 5}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          </g>
        );
      })}
      {[0, 10, 20, 30].map((agree) => (
        <text key={agree} x={x(agree + 0.5)} y={ticks} fontSize={10.5} textAnchor="middle" className="fill-current">
          {agree}
        </text>
      ))}
      <text x={(left + right) / 2} y={title} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.fingerprint.errors.axis")}
      </text>
    </svg>
  );
}

const SHARES = { width: 340, height: 222, left: 38, right: 330, top: 46, base: 176, columns: 17, most: 40 };

/** How many points of a stranger's finger agree: laid down once, by the paper's formula, and in the best of many positions. */
export function StrangersChart({ fixed, strangers }: { fixed: readonly number[]; strangers: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base, columns, most } = SHARES;
  const step = (right - left) / columns;
  const y = (percent: number) => base - (percent / most) * (base - top);
  const counts = Array.from({ length: columns }, (_, agree) => agree);
  const line = counts.map((agree) => ({ x: left + (agree + 0.5) * step, y: y(100 * (fixed[agree] ?? 0)) }));
  return (
    <svg
      viewBox={`0 0 ${SHARES.width} ${SHARES.height}`}
      role="img"
      aria-label={t("experiments.fingerprint.view_strangers")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {counts.map((agree) => {
        const percent = (100 * strangers.filter((n) => n === agree).length) / strangers.length;
        return (
          percent > 0 && (
            <rect
              key={agree}
              x={left + agree * step + 1.5}
              y={y(percent)}
              width={step - 3}
              height={base - y(percent)}
              fill={hue(HUE.wrong)}
            />
          )
        );
      })}
      <polyline
        points={line.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {line.map((p) => (
        <circle key={p.x} cx={p.x} cy={p.y} r={2.5} fill="currentColor" />
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line x1={10} y1={13} x2={26} y2={13} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={18} cy={13} r={2.5} fill="currentColor" />
      <text x={32} y={16.5} fontSize={10.5} className="fill-current">
        {t("experiments.fingerprint.strangers.once")}
      </text>
      <rect x={13} y={24} width={10} height={10} fill={hue(HUE.wrong)} />
      <text x={32} y={32.5} fontSize={10.5} className="fill-current">
        {t("experiments.fingerprint.strangers.best")}
      </text>
      {[0, 20, 40].map((percent) => (
        <text key={percent} x={left - 5} y={y(percent) + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
          {`${percent}\u00a0%`}
        </text>
      ))}
      {[0, 4, 8, 12, 16].map((agree) => (
        <text
          key={agree}
          x={left + (agree + 0.5) * step}
          y={base + 16}
          fontSize={10.5}
          textAnchor="middle"
          className="fill-current"
        >
          {agree}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 34} fontSize={10.5} textAnchor="middle" className="fill-current">
        {t("experiments.fingerprint.errors.axis")}
      </text>
    </svg>
  );
}
