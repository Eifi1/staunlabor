/**
 * The drawings of the page of falling light: `TowerView`, `CountChart`, `FlankView`, and the speed axis both the chart and the slider use.
 *
 * Apart from `fallinglight-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `fallinglight-sections.tsx` the text below it, and this file the drawings. Every shift and count is the port's
 * (`simulate/fallinglight.ts`); only the two hands' difference is drawn far too large, which the caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { doppler, imbalance, taken, HEIGHT_M, type FallinglightFigures, type Setup } from "./simulate/fallinglight";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's purple for the light's crests, blue for too blue and the source, red for too red. */
const LIGHT_HUE = 1;
const BLUE_HUE = 2;
const RED_HUE = 4;

/** Decimals that leave a number three digits, or all of its whole ones. */
export const threeDigits = (v: number) =>
  v === 0 ? 0 : Math.min(6, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v)) + 1e-9)));
export const shortNumber = (v: number, locale: string) => formatNumber(v, threeDigits(v), locale);

/** How far the speed's axis reaches either way, µm/s: a round number a good way beyond the speed that undoes the shift. */
const REACHES = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 25] as const;
export const reachOf = (undo_um_s: number) =>
  REACHES.find((reach) => reach >= 1.4 * Math.abs(undo_um_s)) ?? REACHES[REACHES.length - 1];

/** The tower in its own units. */
const TOWER = { width: 480, height: 292, left: 58, right: 148, top: 30, ground: 268, high: 54, low: 232 } as const;
const MIDDLE = (TOWER.left + TOWER.right) / 2;
const CREST = { apart: 22, a_second: 1.2, half: 28 } as const;
/** Crests a turn of the upper hand, and how much slower the lower one is drawn in the tallest tower. */
const CRESTS_A_TURN = 4;
const SLOWER = 0.3;
const DIAL = { x: 186, r: 21, words: 216 } as const;
const GAUGE = { left: 262, right: 462, y: 138, most: 5 } as const;

/** A nucleus's beat as the hand of a dial, after `turns` turns. */
function Dial({ y, turns, words }: { y: number; turns: number; words: string }) {
  const angle = 2 * Math.PI * turns;
  return (
    <g>
      <circle cx={DIAL.x} cy={y} r={DIAL.r} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <line x1={DIAL.x} y1={y - DIAL.r} x2={DIAL.x} y2={y - DIAL.r + 5} stroke="currentColor" />
      <line
        x1={DIAL.x}
        y1={y}
        x2={DIAL.x + 15 * Math.sin(angle)}
        y2={y - 15 * Math.cos(angle)}
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      <text x={DIAL.words} y={y + 4} fontSize={13} className="fill-current">
        {words}
      </text>
    </g>
  );
}

/** What the absorber finds: the light's own shift less the one its movement makes, five times the tower's shift at either end. */
function Gauge({ shown }: { shown: FallinglightFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.fallinglight.scene.${key}`);
  const { left, right, y, most } = GAUGE;
  const middle = (left + right) / 2;
  const at = middle + ((shown.net / Math.abs(shown.shift)) * (right - left)) / 2 / most;
  return (
    <g>
      <text x={middle} y={y - 22} fontSize={13} textAnchor="middle" className="fill-current">
        {s("arrives")}
      </text>
      <rect x={left} y={y - 5} width={middle - left} height={10} fill={hue(RED_HUE)} fillOpacity={0.55} />
      <rect x={middle} y={y - 5} width={right - middle} height={10} fill={hue(BLUE_HUE)} fillOpacity={0.55} />
      <line x1={middle} y1={y - 9} x2={middle} y2={y + 9} stroke="currentColor" />
      <path d={`M${at.toFixed(1)},${y - 3} l-6,-11 h12 Z`} fill="currentColor" stroke="var(--bg-surface-2)" />
      <text x={left} y={y + 24} fontSize={13} className="fill-current">
        {s("red")}
      </text>
      <text x={middle} y={y + 24} fontSize={13} textAnchor="middle" className="fill-current">
        {s("fits")}
      </text>
      <text x={right} y={y + 24} fontSize={13} textAnchor="end" className="fill-current">
        {s("blue")}
      </text>
    </g>
  );
}

/** The crests under way, evenly apart; those about to leave or arrive fade at the plates. */
function Crests({ falls, clock }: { falls: boolean; clock: number }) {
  const hue = useChartHue();
  const { high, low } = TOWER;
  const phase = (clock * CREST.a_second) % 1;
  const count = Math.floor((low - high) / CREST.apart);
  return Array.from({ length: count + 1 }, (_, k) => {
    const way = (k + phase) * CREST.apart;
    if (way < 5 || way > low - high - 5) return null;
    const y = falls ? high + way : low - way;
    return (
      <path
        key={k}
        d={`M${MIDDLE - CREST.half},${y.toFixed(1)} q${CREST.half / 2},-7 ${CREST.half},0 t${CREST.half},0`}
        fill="none"
        stroke={hue(LIGHT_HUE)}
        strokeWidth={2.6}
      />
    );
  });
}

/** Which way the absorber moves: beside its plate, always as long. */
function Movement({ y, down }: { y: number; down: boolean }) {
  const x = TOWER.left - 18;
  const way = down ? 1 : -1;
  return (
    <path
      d={`M${x},${y - 11 * way} V${y + 11 * way} m-5,${-6 * way} l5,${6 * way} l5,${-6 * way}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/**
 * The tower with iron nuclei at its top and its foot, the light's crests between them and the two nuclei's beats as hands; at the right
 * what the absorber finds. `clock` is the drawing's own time, s.
 */
export function TowerView({ setup, shown, clock }: { setup: Setup; shown: FallinglightFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.fallinglight.scene.${key}`);
  const falls = setup.light === "falls";
  const { left, right, top, ground, high, low } = TOWER;
  const turns = (clock * CREST.a_second) / CRESTS_A_TURN;
  const slower = SLOWER * Math.sqrt(setup.height_m / HEIGHT_M[1]);
  // Away from the source is down for an absorber at the foot, up for one at the top.
  const down = setup.speed_um_s > 0 === falls;
  return (
    <svg
      viewBox={`0 0 ${TOWER.width} ${TOWER.height}`}
      role="img"
      aria-label={t("experiments.fallinglight.view_tower")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={12} y1={ground} x2={468} y2={ground} stroke="currentColor" strokeOpacity={0.5} />
      <path
        d={`M${left},${ground} V${top} L${MIDDLE},${top - 18} L${right},${top} V${ground}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={2}
      />
      {[high, low].map((y) => (
        <rect
          key={y}
          x={left + 10}
          y={y - 4}
          width={right - left - 20}
          height={8}
          fill={(y === high) === falls ? hue(BLUE_HUE) : "currentColor"}
          fillOpacity={0.85}
        />
      ))}
      <Crests falls={falls} clock={clock} />
      <Dial y={high} turns={turns} words={s(falls ? "top_sends" : "top_takes")} />
      <Dial y={low} turns={turns * (1 - slower)} words={s(falls ? "foot_takes" : "foot_sends")} />
      <path d={`M160,${high + 34} v${low - high - 68}`} stroke="currentColor" strokeOpacity={0.6} />
      <path d={`M155,${high + 34} h10 M155,${low - 34} h10`} stroke="currentColor" strokeOpacity={0.6} />
      <text x={168} y={(high + low) / 2 + 4} fontSize={14} fontWeight={600} className="fill-current">
        {`${shortNumber(setup.height_m, locale)}\u00a0m`}
      </text>
      {setup.speed_um_s !== 0 && <Movement y={falls ? low : high} down={down} />}
      <Gauge shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 230, left: 54, right: 346, top: 28, base: 188 } as const;
const HALF = (CHART.base - CHART.top) / 2;
const NAUGHT = CHART.top + HALF;

/** The largest 1, 2 or 5 with naughts that is at most four fifths of `most`. */
function tickOf(most: number): number {
  const power = 10 ** Math.floor(Math.log10(0.8 * most));
  return power * ([5, 2, 1].find((n) => n * power <= 0.8 * most) ?? 1);
}

/**
 * How far the two counters differ at every speed of the absorber: naught only where its movement undoes the shift; the band is what
 * chance makes with the rays counted, the dot the setting.
 */
export function CountChart({ setup, shown }: { setup: Setup; shown: FallinglightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fallinglight.chart.${key}`);
  const reach = reachOf(shown.undo_um_s);
  const at = (speed: number) => 1e6 * imbalance(doppler((shown.undo_um_s - speed) / 1e6));
  const most = 1.1 * Math.max(Math.abs(at(-reach)), Math.abs(at(reach)));
  const x = (speed: number) => (CHART.left + CHART.right) / 2 + (speed / reach) * ((CHART.right - CHART.left) / 2);
  const y = (more: number) => NAUGHT - (more / most) * HALF;
  const band = Math.min(1, shown.chance_ppm / most) * HALF;
  const tick = tickOf(most);
  const line = Array.from({ length: 41 }, (_, i) => reach * (i / 20 - 1));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fallinglight.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("more")}
      </text>
      <rect
        x={CHART.left}
        y={NAUGHT - band}
        width={CHART.right - CHART.left}
        height={2 * band}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <line x1={CHART.left} y1={NAUGHT} x2={CHART.right} y2={NAUGHT} stroke="currentColor" strokeOpacity={0.5} />
      {[tick, 0, -tick].map((more) => (
        <text key={more} x={CHART.left - 6} y={y(more) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(more, 0, locale)}
        </text>
      ))}
      {[-reach / 2, 0, reach / 2].map((speed) => (
        <g key={speed}>
          <line x1={x(speed)} y1={CHART.base} x2={x(speed)} y2={CHART.base + 4} stroke="currentColor" />
          <text x={x(speed)} y={CHART.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(speed, speed === 0 ? 0 : reach < 0.1 ? 3 : reach < 1 ? 2 : 1, locale)}
          </text>
        </g>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={222} fontSize={11} textAnchor="middle" className="fill-current">
        {c("speed")}
      </text>
      <polyline
        points={line.map((speed) => `${x(speed).toFixed(1)},${y(at(speed)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LIGHT_HUE)}
        strokeWidth={2.4}
      />
      {Math.abs(setup.speed_um_s) <= reach && (
        <circle
          cx={x(setup.speed_um_s)}
          cy={y(shown.more_ppm)}
          r={5.5}
          fill={hue(LIGHT_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

/** The trick's line, in its own units: speeds in mm/s to the right, the share that gets through upwards. */
const FLANK = { width: 360, height: 214, left: 44, right: 346, top: 24, base: 172, most: 0.6, shaken: 0.1 } as const;
const flankX = (speed: number) =>
  (FLANK.left + FLANK.right) / 2 + (speed / FLANK.most) * ((FLANK.right - FLANK.left) / 2);
/** From 60 % at the foot to all of it at the top. */
const flankY = (through: number) => FLANK.base - ((through - 0.6) / 0.4) * (FLANK.base - FLANK.top);
const through = (speed: number) => 1 - taken(doppler(speed / 1000));

/** The iron line as the counter sees it, with the bottom of the dip and the two places on its flanks where the counting is done. */
export function FlankView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fallinglight.trick.${key}`);
  const curve = Array.from({ length: 121 }, (_, i) => FLANK.most * (i / 60 - 1));
  return (
    <svg
      viewBox={`0 0 ${FLANK.width} ${FLANK.height}`}
      role="img"
      aria-label={t("experiments.fallinglight.view_flank")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={14} fontSize={11} className="fill-current">
        {c("through")}
      </text>
      <path d={`M${FLANK.left},${FLANK.top} V${FLANK.base} H${FLANK.right}`} fill="none" stroke="currentColor" />
      {[0.7, 0.8, 0.9, 1].map((share) => (
        <text
          key={share}
          x={FLANK.left - 5}
          y={flankY(share) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {`${formatNumber(100 * share, 0, locale)}\u00a0%`}
        </text>
      ))}
      {[-0.4, 0, 0.4].map((speed) => (
        <g key={speed}>
          <line x1={flankX(speed)} y1={FLANK.base} x2={flankX(speed)} y2={FLANK.base + 4} stroke="currentColor" />
          <text x={flankX(speed)} y={FLANK.base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(speed, speed === 0 ? 0 : 1, locale)}
          </text>
        </g>
      ))}
      <text x={(FLANK.left + FLANK.right) / 2} y={206} fontSize={11} textAnchor="middle" className="fill-current">
        {c("speed")}
      </text>
      <polyline
        points={curve.map((v) => `${flankX(v).toFixed(1)},${flankY(through(v)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LIGHT_HUE)}
        strokeWidth={2.4}
      />
      <circle cx={flankX(0)} cy={flankY(through(0))} r={4.5} fill="none" stroke="currentColor" strokeWidth={2} />
      {[-FLANK.shaken, FLANK.shaken].map((speed) => (
        <circle
          key={speed}
          cx={flankX(speed)}
          cy={flankY(through(speed))}
          r={5.5}
          fill={hue(speed < 0 ? RED_HUE : BLUE_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      ))}
    </svg>
  );
}
