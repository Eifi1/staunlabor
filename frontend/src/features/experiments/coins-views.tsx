/**
 * The drawing of the coin sorter's page: `TrackView`, the track's end from
 * above with a coin of each metal in its lane, the magnet sweeping under them,
 * and the tray beyond the track's end where they land.
 *
 * Apart from `coins-page.tsx` from the first line, as every exhibit is since
 * the size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `coins-sections.tsx` the text and the charts, this file the drawing.
 *
 * Two scales: the track is drawn enlarged, so the coins and the magnet are
 * seen (a coin 26 px across for its 21 mm); the tray to scale in metres, from
 * where the coins leave. A coin in flight casts a shadow on the tray, the
 * farther below it the higher it flies.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COIN_DIAMETER_M,
  DROP_M,
  MAGNET_DIAMETER_M,
  METALS,
  placeM,
  type CoinName,
  type Throw,
} from "./simulate/coins";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing: its size, the lanes' band, the coins' place, the track's end and the tray's metres. */
const VIEW = { width: 600, height: 300, top: 30, bottom: 34, track: 14, coinX: 150, edge: 172, right: 584 } as const;
const LANE = (VIEW.height - VIEW.top - VIEW.bottom) / METALS.length;
/** A coin's radius, px; the track's px per metre follows from it. */
const R = 14;
const TRACK_PX_M = (2 * R) / COIN_DIAMETER_M;
/** The tray: the metres it shows, its px per metre, and its marks. */
const TRAY_M = 1.0;
const TRAY_PX_M = (VIEW.right - VIEW.coinX) / TRAY_M;
const TRAY_TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
/** A flying coin's shadow, px aside per metre above the tray. */
const SHADOW_PX_M = 45;
/** The labels' size: the drawing is 600 wide, so on a phone's 345 px they stay near 9 px. */
const FONT = 16;
/** The steel coin's grey; the others take the chart's hues nearest their metal's
 *  look: copper the palette's copper brown, brass its yellow-green, aluminium
 *  and silver its two cool blues, cupronickel its plum. */
const STEEL = "#7b838c";
const HUE: Record<Exclude<CoinName, "steel">, number> = {
  aluminium: 5,
  copper: 3,
  silver: 2,
  brass: 7,
  cupronickel: 6,
};

/** A coin's colour on the drawing and in the charts. */
export function useCoinColour(): (name: CoinName) => string {
  const hue = useChartHue();
  return (name) => (name === "steel" ? STEEL : hue(HUE[name]));
}

const laneY = (i: number) => VIEW.top + (i + 0.5) * LANE;

/** What the drawing shows of one coin: thrown, with how long ago it left (null: not yet), or a steel coin. */
export interface CoinState {
  name: CoinName;
  thrown: Throw | null;
  /** Seconds since it left the track's end; null before. */
  flown: number | null;
}

function TrayAxis() {
  const locale = useLocale();
  return (
    <g fontSize={FONT} fill="currentColor">
      <rect
        x={VIEW.edge}
        y={VIEW.top - 6}
        width={VIEW.right + 10 - VIEW.edge}
        height={VIEW.height - VIEW.top - VIEW.bottom + 12}
        fill="currentColor"
        opacity={0.06}
        rx={6}
      />
      {TRAY_TICKS.map((m) => {
        const x = VIEW.coinX + m * TRAY_PX_M;
        return (
          <g key={m}>
            {m > 0 && (
              <line
                x1={x}
                y1={VIEW.top - 6}
                x2={x}
                y2={VIEW.height - VIEW.bottom + 6}
                stroke="currentColor"
                strokeOpacity={0.15}
              />
            )}
            {m > 0 && (
              // The last mark stands left of its line, inside the drawing.
              <text x={x} y={VIEW.height - 10} textAnchor={m === TRAY_M ? "end" : "middle"}>
                {`${formatNumber(m, 1, locale)} m`}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The track: its band, each lane's name. */
function Track({ names }: { names: string[] }) {
  return (
    <g fontSize={FONT} fill="currentColor">
      <rect
        x={VIEW.track}
        y={VIEW.top - 6}
        width={VIEW.edge - VIEW.track}
        height={VIEW.height - VIEW.top - VIEW.bottom + 12}
        fill="currentColor"
        opacity={0.14}
        rx={4}
      />
      {names.map((name, i) => (
        <text key={name} x={VIEW.track + 6} y={laneY(i) + 5}>
          {name}
        </text>
      ))}
    </g>
  );
}

/** The magnet under the track, `ahead` metres past the coins' middles; not drawn past the track's end. */
function Magnet({ ahead }: { ahead: number }) {
  const x = VIEW.coinX + ahead * TRACK_PX_M;
  const width = MAGNET_DIAMETER_M * TRACK_PX_M;
  if (x - width / 2 > VIEW.edge || x + width / 2 < VIEW.track) return null;
  return (
    <rect
      x={x - width / 2}
      y={VIEW.top - 4}
      width={width}
      height={VIEW.height - VIEW.top - VIEW.bottom + 8}
      rx={3}
      fill="currentColor"
      opacity={0.35}
      strokeDasharray="4 3"
      stroke="currentColor"
    />
  );
}

function Coin({ state, i, label }: { state: CoinState; i: number; label: string }) {
  const locale = useLocale();
  const colour = useCoinColour()(state.name);
  const y = laneY(i);
  let x = VIEW.coinX;
  let above = DROP_M;
  const landed =
    state.thrown !== null && state.flown !== null && state.thrown.speed_m_s * state.flown >= state.thrown.landing_m;
  if (state.thrown && state.flown !== null) {
    const [ahead, z] = placeM(state.thrown, state.flown);
    x = VIEW.coinX + ahead * TRAY_PX_M;
    above = z + DROP_M;
  }
  const off = x > VIEW.edge ? above * SHADOW_PX_M : 0;
  return (
    <g>
      {off > 0 && <ellipse cx={x + off} cy={y + off / 2} rx={R} ry={R * 0.8} fill="currentColor" opacity={0.2} />}
      <circle cx={x} cy={y} r={R} fill={colour} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
      {landed && state.thrown && (
        <text
          // Near the tray's far end the distance stands left of the coin, inside the drawing.
          x={x > VIEW.right - 60 ? x - R - 5 : x + R + 5}
          textAnchor={x > VIEW.right - 60 ? "end" : "start"}
          y={y + 5}
          fontSize={FONT}
          fill="currentColor"
          stroke="var(--bg-surface-2)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {`${formatNumber(state.thrown.landing_m * 100, state.thrown.landing_m < 0.1 ? 1 : 0, locale)} cm`}
        </text>
      )}
      {state.thrown === null && state.flown !== null && (
        <text x={x + R + 5} y={y + 5} fontSize={FONT} fill="currentColor">
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * The track's end from above: a coin of each metal in its lane, the magnet
 * `ahead` metres past their middles (none when null), each coin where its
 * flight has taken it, the distance it landed at once it is down, and the
 * steel coin held, with `pulled` beside it once the magnet has passed.
 */
export function TrackView({
  coins,
  ahead,
  names,
  pulled,
  label,
}: {
  coins: CoinState[];
  ahead: number | null;
  names: string[];
  pulled: string;
  label: string;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <TrayAxis />
      <Track names={names} />
      <text x={VIEW.track} y={VIEW.top - 12} fontSize={FONT} fill="currentColor">
        {t("experiments.coins.play.track")}
      </text>
      <text x={VIEW.right} y={VIEW.top - 12} fontSize={FONT} fill="currentColor" textAnchor="end">
        {t("experiments.coins.play.tray")}
      </text>
      {ahead !== null && <Magnet ahead={ahead} />}
      {coins.map((state, i) => (
        <Coin key={state.name} state={state} i={i} label={pulled} />
      ))}
    </svg>
  );
}
