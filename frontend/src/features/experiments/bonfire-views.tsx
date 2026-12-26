/**
 * The drawings of the bonfire's page: `BonfireView` (the fire and somebody before it from the side, and the body from above with
 * what each of its sides gains or loses), `DistanceChart` (gain and loss over the way from the fire) and `RoundChart` (the same all
 * round the body).
 *
 * Apart from `bonfire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `bonfire-sections.tsx` the text. Every number drawn is the port's (`simulate/bonfire.ts`); the flame's outline and the body are
 * the picture's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DISTANCE_M, takenWM2, type BonfireFigures, type Setup } from "./simulate/bonfire";
import { STAGE, VIEW_FRAME } from "./stage";

/** A night in the light appearance too. */
const NIGHT = "rgb(12 14 24)";
const PALE = "rgb(222 224 232)";
const FAINT = "rgb(120 126 146)";
const WARM = "rgb(255 150 60)";
const COLD = "rgb(110 170 255)";
const WOOD = "rgb(140 96 62)";

/** The page's words, the language numbers are written in, and a flux with its sign. */
export function useBonfireWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.bonfire.${key}`, values);
  const whole = (value: number) => formatNumber(Math.abs(value) < 0.5 ? 0 : value, 0, locale);
  const signed = (value: number) => (value >= 0.5 ? `+${whole(value)}` : whole(value).replace("-", "−"));
  return { say, locale, whole, signed };
}

/** The scene from the side: the ground's line, the room for it, px, and the least heights it holds, m. */
const SIDE_VIEW = { left: 14, wide: 332, ground: 112, tall: 98 } as const;
const PERSON_M = 1.75;
const BOARD_M = 2;
/** The room left of the fire and right of the person's front, m. */
const MARGIN_M = { fire: 0.4, person: 0.9 } as const;

/** The flame's outline over its foot's middle, `w` wide and `h` tall, px. */
const flamePath = (x: number, w: number, h: number) => {
  const y = SIDE_VIEW.ground;
  const half = w / 2;
  return (
    `M${x - half} ${y}C${x - 1.15 * half} ${y - 0.45 * h} ${x - 0.35 * half} ${y - 0.55 * h} ${x} ${y - h}` +
    `C${x + 0.35 * half} ${y - 0.55 * h} ${x + 1.15 * half} ${y - 0.45 * h} ${x + half} ${y}Z`
  );
};

/** Somebody who faces the fire at `x`, the front in the front's colour, the back in the back's. */
function Person({ x, scale, front }: { x: number; scale: number; front: string }) {
  const y = (metres: number) => SIDE_VIEW.ground - metres * scale;
  const deep = 0.26 * scale;
  return (
    <g strokeLinecap="round">
      <rect x={x} y={y(1.45)} width={deep} height={1.45 * scale} rx={deep / 2.5} fill={FAINT} />
      <circle cx={x + deep / 2} cy={y(1.6)} r={0.15 * scale} fill={FAINT} />
      <line x1={x} y1={y(1.4)} x2={x} y2={y(0.05)} stroke={front} strokeWidth={2.5} />
      <line x1={x + deep} y1={y(1.4)} x2={x + deep} y2={y(0.05)} stroke={COLD} strokeWidth={2.5} />
    </g>
  );
}

/** The fire, the way, the body and, if it stands, the board, all to one scale. */
function FromTheSide({ setup, f }: { setup: Setup; f: BonfireFigures }) {
  const { locale } = useBonfireWords();
  const metres = MARGIN_M.fire + setup.width_m + setup.distance_m + MARGIN_M.person;
  const tallest = Math.max(BOARD_M, f.fire.flame_m);
  const scale = Math.min(SIDE_VIEW.wide / metres, SIDE_VIEW.tall / tallest);
  const left = SIDE_VIEW.left + (SIDE_VIEW.wide - metres * scale) / 2 + MARGIN_M.fire * scale;
  const edge = left + setup.width_m * scale;
  const front = edge + setup.distance_m * scale;
  const middle = (left + edge) / 2;
  const spotY = SIDE_VIEW.ground - setup.height_m * scale;
  const boardX = (edge + front) / 2;
  const stop = setup.board ? boardX : front;
  const flame = f.fire.flame_m * scale;
  return (
    <g>
      <line x1={8} y1={SIDE_VIEW.ground} x2={352} y2={SIDE_VIEW.ground} stroke={FAINT} />
      {[0.15, 0.4, 0.65].map((share) => {
        const from = SIDE_VIEW.ground - share * flame;
        const part = (stop - middle) / (front - middle);
        return (
          <line
            key={share}
            x1={middle}
            y1={from}
            x2={stop}
            y2={from + part * (spotY - from)}
            stroke={WARM}
            strokeOpacity={0.6}
            strokeDasharray="4 3"
          />
        );
      })}
      <path d={flamePath(middle, edge - left, flame)} fill={WARM} data-part="flame" />
      <path d={flamePath(middle, 0.5 * (edge - left), 0.55 * flame)} fill="rgb(255 226 140)" />
      <line x1={left} y1={SIDE_VIEW.ground} x2={edge} y2={SIDE_VIEW.ground} stroke={WOOD} strokeWidth={4} />
      {setup.board && (
        <rect
          x={boardX - 2}
          y={SIDE_VIEW.ground - BOARD_M * scale}
          width={4}
          height={BOARD_M * scale}
          fill={WOOD}
          data-part="board"
        />
      )}
      <Person x={front} scale={scale} front={f.front_w_m2 > 0 ? WARM : COLD} />
      <circle cx={front} cy={spotY} r={3} fill={PALE} />
      <path d={`M${edge} 117V123M${front} 117V123M${edge} 120H${front}`} stroke={PALE} fill="none" />
      <text x={(edge + front) / 2} y={134} fontSize={11.5} fill={PALE} textAnchor="middle">
        {`${formatNumber(setup.distance_m, 1, locale)}\u00a0m`}
      </text>
    </g>
  );
}

/** The body from above: its middle, its radius, the longest bar and the shortest that is still seen, px. */
const ROUND = { x: 180, y: 218, r: 26, bar: 24, least: 2 } as const;
/** Bars all round, one every this many degrees. */
const EVERY_DEG = 6;
const RAYS = [172, 184, 252, 264] as const;

/** What each side of the body gains or loses, a bar a side, the longest always as long. */
function FromAbove({ setup, f }: { setup: Setup; f: BonfireFigures }) {
  const { say, signed } = useBonfireWords();
  const bars = useMemo(() => {
    const half = Array.from({ length: 180 / EVERY_DEG + 1 }, (_, k) => {
      const deg = k * EVERY_DEG;
      return { deg, net: takenWM2(setup, (deg * Math.PI) / 180) - f.loss_w_m2 };
    });
    return half.flatMap(({ deg, net }) =>
      deg === 0 || deg === 180 ? [{ deg, net }] : [deg, -deg].map((d) => ({ deg: d, net })),
    );
  }, [setup, f.loss_w_m2]);
  const most = Math.max(Math.abs(f.front_w_m2), f.loss_w_m2);
  return (
    <g>
      {!setup.board &&
        RAYS.map((y) => (
          <path
            key={y}
            d={`M14 ${y}H104M98 ${y - 3}L104 ${y}L98 ${y + 3}`}
            stroke={WARM}
            fill="none"
            strokeOpacity={0.8}
          />
        ))}
      <circle cx={ROUND.x} cy={ROUND.y} r={ROUND.r} fill={FAINT} />
      <path d={`M${ROUND.x - ROUND.r - 1} ${ROUND.y}l8 -5v10z`} fill={NIGHT} />
      {bars.map(({ deg, net }) => {
        const angle = Math.PI - (deg * Math.PI) / 180;
        const from = ROUND.r + 2;
        const to = from + Math.max(ROUND.least, (ROUND.bar * Math.abs(net)) / most);
        return (
          <line
            key={deg}
            x1={ROUND.x + from * Math.cos(angle)}
            y1={ROUND.y - from * Math.sin(angle)}
            x2={ROUND.x + to * Math.cos(angle)}
            y2={ROUND.y - to * Math.sin(angle)}
            stroke={net > 0 ? WARM : COLD}
            strokeWidth={2.6}
          />
        );
      })}
      <g fill={PALE} textAnchor="middle">
        <text x={62} y={208} fontSize={12}>
          {say("view.front")}
        </text>
        <text x={62} y={227} fontSize={16} fontWeight={600} fill={f.front_w_m2 > 0 ? WARM : COLD}>
          {signed(f.front_w_m2)}
        </text>
        <text x={62} y={240} fontSize={11}>
          W/m²
        </text>
        <text x={298} y={208} fontSize={12}>
          {say("view.back")}
        </text>
        <text x={298} y={227} fontSize={16} fontWeight={600} fill={COLD}>
          {signed(f.back_w_m2)}
        </text>
        <text x={298} y={240} fontSize={11}>
          W/m²
        </text>
      </g>
    </g>
  );
}

/** The fire from the side, the body from above. */
export function BonfireView({ setup, f }: { setup: Setup; f: BonfireFigures }) {
  const { say } = useBonfireWords();
  return (
    <svg viewBox="0 0 360 302" role="img" aria-label={say("view_fire")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <rect width={360} height={302} rx={8} fill={NIGHT} />
      <FromTheSide setup={setup} f={f} />
      <line x1={8} y1={142} x2={352} y2={142} stroke={FAINT} strokeOpacity={0.5} />
      <text x={12} y={158} fontSize={11.5} fill={PALE}>
        {say("view.above")}
      </text>
      <FromAbove setup={setup} f={f} />
      {(["gains", "loses"] as const).map((key, i) => (
        <g key={key}>
          <rect x={12 + 180 * i} y={284} width={10} height={10} fill={i === 0 ? WARM : COLD} />
          <text x={27 + 180 * i} y={293} fontSize={11.5} fill={PALE}>
            {say(`view.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 330, height: 218, left: 44, right: 316, top: 54, base: 176 } as const;
const tall = CHART.base - CHART.top;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two curves' names above a chart, and what stands along its axes. */
function ChartWords({ along }: { along: string }) {
  const { say } = useBonfireWords();
  const hue = useChartHue();
  return (
    <g className="fill-current" fontSize={11}>
      <line x1={10} y1={13} x2={30} y2={13} stroke={hue(1)} strokeWidth={2.5} />
      <text x={36} y={17}>
        {say("chart.gain")}
      </text>
      <line x1={10} y1={28} x2={30} y2={28} stroke={hue(0)} strokeWidth={2.5} strokeDasharray="6 3" />
      <text x={36} y={32}>
        {say("chart.loss")}
      </text>
      <text x={8} y={47}>
        W/m²
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 34} textAnchor="middle">
        {along}
      </text>
      <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} stroke="currentColor" fill="none" />
    </g>
  );
}

const wayX = (m: number) =>
  CHART.left + ((m - DISTANCE_M[0]) / (DISTANCE_M[1] - DISTANCE_M[0])) * (CHART.right - CHART.left);
/** The upright scale goes in decades, from 5 to 50 000 W/m². */
const DECADES = { from: Math.log10(5), to: Math.log10(50_000) } as const;
const fluxY = (flux: number) =>
  CHART.base - (tall * (Math.log10(Math.max(5, flux)) - DECADES.from)) / (DECADES.to - DECADES.from);
const WAYS = Array.from({ length: 77 }, (_, k) => DISTANCE_M[0] + 0.25 * k);

/** What the front takes in and what each side loses over the way from the fire, without a board; the dot is the reader's place. */
export function DistanceChart({ setup, f }: { setup: Setup; f: BonfireFigures }) {
  const { say, locale } = useBonfireWords();
  const hue = useChartHue();
  const { width_m, height_m, air_c, wind_m_s } = setup;
  const curve = useMemo(
    () =>
      WAYS.map((distance_m) => {
        const taken = takenWM2({ width_m, height_m, air_c, wind_m_s, distance_m, board: false });
        return [wayX(distance_m), fluxY(taken)] as const;
      }),
    [width_m, height_m, air_c, wind_m_s],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_distance")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartWords along={say("chart.way")} />
      <g className="fill-current" fontSize={11}>
        {[10, 100, 1000, 10_000].map((flux) => (
          <g key={flux}>
            <line
              x1={CHART.left}
              y1={fluxY(flux)}
              x2={CHART.right}
              y2={fluxY(flux)}
              stroke="currentColor"
              strokeOpacity={0.15}
            />
            <text x={CHART.left - 4} y={fluxY(flux) + 4} textAnchor="end">
              {formatNumber(flux, 0, locale)}
            </text>
          </g>
        ))}
        {[1, 5, 10, 15, 20].map((m) => (
          <text key={m} x={wayX(m)} y={CHART.base + 16} textAnchor="middle">
            {m}
          </text>
        ))}
      </g>
      <line
        x1={CHART.left}
        y1={fluxY(f.loss_w_m2)}
        x2={CHART.right}
        y2={fluxY(f.loss_w_m2)}
        stroke={hue(0)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <polyline points={points(curve)} fill="none" stroke={hue(1)} strokeWidth={2.5} />
      {!setup.board && (
        <circle cx={wayX(setup.distance_m)} cy={fluxY(f.taken_w_m2)} r={4.5} fill={hue(1)} stroke="currentColor" />
      )}
    </svg>
  );
}

const roundX = (deg: number) => CHART.left + (deg / 180) * (CHART.right - CHART.left);
const ROUND_DEG = Array.from({ length: 61 }, (_, k) => 3 * k);

/** What the skin takes in and loses, from the front over the side to the back, without a board. */
export function RoundChart({ setup, f }: { setup: Setup; f: BonfireFigures }) {
  const { say, whole } = useBonfireWords();
  const hue = useChartHue();
  const taken = useMemo(
    () => ROUND_DEG.map((deg) => ({ deg, flux: takenWM2({ ...setup, board: false }, (deg * Math.PI) / 180) })),
    [setup],
  );
  const most = Math.max(taken[0].flux, f.loss_w_m2);
  const y = (flux: number) => CHART.base - (0.94 * tall * flux) / most;
  const lossY = y(f.loss_w_m2);
  // A label that would stand on the other's place gives way to it.
  const labels = [most, Math.min(taken[0].flux, f.loss_w_m2)].filter((flux, i) => i === 0 || y(flux) - y(most) > 13);
  const ends = [
    { deg: 0, name: say("view.front") },
    { deg: 90, name: say("chart.side") },
    { deg: 180, name: say("view.back") },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_round")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartWords along={say("chart.round")} />
      <polygon
        points={points([
          [roundX(0), lossY],
          ...taken.map(({ deg, flux }) => [roundX(deg), Math.min(lossY, y(flux))] as const),
          [roundX(180), lossY],
        ])}
        fill={hue(1)}
        fillOpacity={0.25}
      />
      <g className="fill-current" fontSize={11}>
        {labels.map((flux) => (
          <text key={flux} x={CHART.left - 4} y={y(flux) + 4} textAnchor="end">
            {whole(flux)}
          </text>
        ))}
        {ends.map(({ deg, name }) => (
          <text key={deg} x={roundX(deg)} y={CHART.base + 16} textAnchor={deg === 180 ? "end" : "middle"}>
            {name}
          </text>
        ))}
      </g>
      <line
        x1={CHART.left}
        y1={lossY}
        x2={CHART.right}
        y2={lossY}
        stroke={hue(0)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <polyline
        points={points(taken.map(({ deg, flux }) => [roundX(deg), y(flux)] as const))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2.5}
      />
    </svg>
  );
}
