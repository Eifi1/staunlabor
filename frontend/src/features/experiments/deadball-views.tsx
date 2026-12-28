/**
 * The drawings of the page of the two equal balls: `SceneView`, `BalanceView`, `NeedChart`.
 *
 * Apart from `deadball-page.tsx` (the size limits): the page holds the state and the play, `deadball-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/deadball.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BLOCK_M, STRING_M, type Ball, type DeadballFigures, type Film, type Setup } from "./simulate/deadball";
import { STAGE, VIEW_FRAME } from "./stage";

const BALLS: readonly Ball[] = ["live", "dead"];
const BALL_HUE = 0;
const BLOCK_HUE = 1;
const NBSP = "\u00a0";

/** The scene in its own units: half of it for each ball; the block's near face within its half, and units to the metre. */
const SCENE = { width: 400, height: 212, half: 200, face: 108, floor: 184, perM: 300 } as const;

const degrees = (radians: number) => (radians * 180) / Math.PI;

/** One ball on its string and its block, at one step of its film. */
function Pair({
  ball,
  setup,
  shown,
  film,
  step,
}: {
  ball: Ball;
  setup: Setup;
  shown: DeadballFigures;
  film: Film;
  step: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { half, face, floor, perM } = SCENE;
  const now = Math.min(step, film.ball.length - 1);
  const ended = now === film.ball.length - 1;
  const radius = (shown.radius_cm / 100) * perM;
  const string = STRING_M * perM;
  const hang = { x: face - radius, y: floor - (shown.strike_cm / 100) * perM - string };
  const at = (angle: number) => ({ x: hang.x + string * Math.sin(angle), y: hang.y + string * Math.cos(angle) });
  const [here, start] = [at(film.ball[now]), at(film.ball[0])];
  const width = (setup.width_cm / 100) * perM;
  const high = BLOCK_M * perM;
  return (
    <g transform={`translate(${ball === "live" ? 0 : half},0)`}>
      <text x={half / 2} y={20} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {t(`experiments.deadball.scene.${ball}`)}
      </text>
      <line x1={hang.x - 12} y1={hang.y} x2={hang.x + 12} y2={hang.y} stroke="currentColor" strokeWidth={3} />
      <circle
        cx={start.x}
        cy={start.y}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="2 2"
      />
      <rect
        data-testid={`block-${ball}`}
        x={face}
        y={floor - high}
        width={width}
        height={high}
        transform={`rotate(${degrees(film.block[now]).toFixed(3)} ${face + width} ${floor})`}
        fill={hue(BLOCK_HUE)}
        stroke="currentColor"
      />
      <line x1={hang.x} y1={hang.y} x2={here.x} y2={here.y} stroke="currentColor" />
      <circle data-testid={`ball-${ball}`} cx={here.x} cy={here.y} r={radius} fill="currentColor" />
      {ended && (
        <text x={half / 2} y={floor + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {t(`experiments.deadball.scene.${shown[ball].tips ? "tips" : "stands"}`)}
        </text>
      )}
    </g>
  );
}

/** Both balls and their blocks to one scale, side by side; dashed, where each ball started. */
export function SceneView({
  setup,
  shown,
  films,
  step,
}: {
  setup: Setup;
  shown: DeadballFigures;
  films: Record<Ball, Film>;
  /** The step of the films that is shown. */
  step: number;
}) {
  const { t } = useTranslation();
  const { width, height, half, floor } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.deadball.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={floor} x2={width} y2={floor} stroke="currentColor" />
      <line x1={half} y1={8} x2={half} y2={floor} stroke="currentColor" strokeOpacity={0.3} />
      {BALLS.map((ball) => (
        <Pair key={ball} ball={ball} setup={setup} shown={shown} film={films[ball]} step={step} />
      ))}
    </svg>
  );
}

/** The balance in its own units: a column for each ball; the arrows' naught, the length of the momentum before the hit, the energy's bar. */
const BALANCE = { width: 400, height: 260, column: 200, edge: 10, naught: 66, unit: 54 } as const;
const ROWS = { before: 40, after: 78, block: 116 } as const;
const BAR = { heading: 162, top: 170, height: 14, legend: 202, line: 18, long: 180 } as const;
/** A momentum below this share of the first is drawn as a dot. */
const RESTS = 0.04;

/** A momentum: its words and its size, and under them an arrow, to the right for forwards. */
function Momentum({
  y,
  label,
  value,
  share,
  ink,
}: {
  y: number;
  label: string;
  value: number;
  share: number;
  ink: string;
}) {
  const locale = useLocale();
  const { edge, naught, unit } = BALANCE;
  const line = y + 13;
  const tip = naught + share * unit;
  const back = share > 0 ? tip - 6 : tip + 6;
  return (
    <g>
      <text x={edge} y={y} fontSize={12} className="fill-current">
        {label} <tspan fontWeight={600}>{`${formatNumber(Math.abs(value), 1, locale)}${NBSP}mN·s`}</tspan>
      </text>
      {Math.abs(share) < RESTS ? (
        <circle cx={naught} cy={line} r={3} fill={ink} />
      ) : (
        <path
          d={`M${naught},${line} H${tip} M${back},${line - 4} L${tip},${line} L${back},${line + 4}`}
          fill="none"
          stroke={ink}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/** What each ball does with its momentum, as arrows, and with its energy, as a bar. */
export function BalanceView({ setup, shown }: { setup: Setup; shown: DeadballFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string) => t(`experiments.deadball.balance.${key}`);
  return (
    <svg
      viewBox={`0 0 ${BALANCE.width} ${BALANCE.height}`}
      role="img"
      aria-label={t("experiments.deadball.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={BALANCE.column} y1={8} x2={BALANCE.column} y2={252} stroke="currentColor" strokeOpacity={0.3} />
      {BALLS.map((ball) => {
        const own = shown[ball];
        const after = setup.ball_g * own.after_m_s;
        const parts = [
          { key: "in_ball", pct: own.ball_pct, fill: hue(BALL_HUE), opacity: 1 },
          { key: "in_block", pct: own.block_pct, fill: hue(BLOCK_HUE), opacity: 1 },
          { key: "lost", pct: own.lost_pct, fill: "currentColor", opacity: 0.35 },
        ];
        const starts = [0, own.ball_pct, own.ball_pct + own.block_pct];
        const units = BAR.long / 100;
        return (
          <g key={ball} transform={`translate(${ball === "live" ? 0 : BALANCE.column},0)`}>
            <text x={BALANCE.edge} y={20} fontSize={13} fontWeight={600} className="fill-current">
              {t(`experiments.deadball.scene.${ball}`)}
            </text>
            <Momentum y={ROWS.before} label={b("before")} value={shown.before_mns} share={1} ink={hue(BALL_HUE)} />
            <Momentum
              y={ROWS.after}
              label={b("after")}
              value={after}
              share={after / shown.before_mns}
              ink={hue(BALL_HUE)}
            />
            <Momentum
              y={ROWS.block}
              label={b("block")}
              value={own.push_mns}
              share={own.push_mns / shown.before_mns}
              ink={hue(BLOCK_HUE)}
            />
            <text x={BALANCE.edge} y={BAR.heading} fontSize={12} className="fill-current">
              {b("energy")}
            </text>
            {parts.map(({ key, pct, fill, opacity }, i) => (
              <g key={key} fill={fill} fillOpacity={opacity}>
                <rect x={BALANCE.edge + starts[i] * units} y={BAR.top} width={pct * units} height={BAR.height} />
                <rect x={BALANCE.edge} y={BAR.legend + i * BAR.line - 9} width={10} height={10} />
              </g>
            ))}
            {parts.map(({ key, pct }, i) => (
              <text
                key={key}
                x={BALANCE.edge + 16}
                y={BAR.legend + i * BAR.line}
                fontSize={12}
                className="fill-current"
              >
                {`${b(key)} ${formatNumber(pct, 1, locale)}${NBSP}%`}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 400, height: 250, left: 52, right: 384, top: 32, base: 200 } as const;
const BOUNCES = [0, 0.2, 0.4, 0.6, 0.8, 1] as const;
const POINTS = 60;

const across = (bounce: number) => CHART.left + bounce * (CHART.right - CHART.left);

/** The round step nearest under `most`: 1, 2 or 5 times a power of ten. */
function roundUnder(most: number): number {
  const power = 10 ** Math.floor(Math.log10(most) + 1e-9);
  const lead = most / power;
  return (lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power;
}

/** Words with a ground of the frame's colour, so that a line behind them does not cross them out. */
const GROUND = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** The start it takes to tip the block over the ball's bounce; the reader's two balls as rings, his start as a dashed line. */
export function NeedChart({ setup, shown }: { setup: Setup; shown: DeadballFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.deadball.chart.${key}`, values);
  // The need falls as 1/(1 + e)²: from the lively ball's own the whole curve.
  const need = (bounce: number) => shown.live.needed_cm * ((1 + setup.live) / (1 + bounce)) ** 2;
  const most = 1.12 * Math.max(need(0), setup.drop_cm);
  const up = (cm: number) => CHART.base - (cm / most) * (CHART.base - CHART.top);
  const step = roundUnder(most / 3);
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
  const curve = Array.from({ length: POINTS + 1 }, (_, i) => {
    const bounce = i / POINTS;
    return `${i ? "L" : "M"}${across(bounce).toFixed(1)},${up(need(bounce)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.deadball.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={18} fontSize={12} className="fill-current">
        {c("need")}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {ticks.map((cm) => (
        <g key={cm}>
          <line x1={CHART.left - 4} y1={up(cm)} x2={CHART.left} y2={up(cm)} stroke="currentColor" />
          <text x={CHART.left - 7} y={up(cm) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(cm, step < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {BOUNCES.map((bounce) => (
        <g key={bounce}>
          <line x1={across(bounce)} y1={CHART.base} x2={across(bounce)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={across(bounce)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
            {formatNumber(bounce, 1, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 38} fontSize={12} textAnchor="end" className="fill-current">
        {c("bounce")}
      </text>
      <path d={curve} fill="none" stroke={hue(BLOCK_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <line
        data-testid="start-line"
        x1={CHART.left}
        y1={up(setup.drop_cm)}
        x2={CHART.right}
        y2={up(setup.drop_cm)}
        stroke="currentColor"
        strokeDasharray="5 4"
      />
      <text
        x={across(0.5)}
        y={up(setup.drop_cm) - 6}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
        {...GROUND}
      >
        {c("start", { drop: `${formatNumber(setup.drop_cm, 0, locale)}${NBSP}cm` })}
      </text>
      {BALLS.map((ball) => (
        <circle
          key={ball}
          data-testid={`need-${ball}`}
          cx={across(setup[ball])}
          cy={up(shown[ball].needed_cm)}
          r={6}
          fill="none"
          stroke={hue(BALL_HUE)}
          strokeWidth={2.5}
        />
      ))}
    </svg>
  );
}
