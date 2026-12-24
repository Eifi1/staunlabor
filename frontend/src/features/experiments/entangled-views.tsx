/**
 * The drawings of the page of the two coins that made no agreement: `SceneView`,
 * `CardsView`, `ShareChart`, `PlansView`, `DialChart`, `LabsView`.
 *
 * Apart from `entangled-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `entangled-sections.tsx` the text
 * below it, and this file the drawings. Every share and every coin drawn is the port's
 * (`simulate/entangled.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CARDS,
  HEADS,
  labWin,
  LABS,
  MOST_DEG,
  MOST_ROUNDS,
  noteSame,
  PLAN_WIN,
  PLANS,
  planWins,
  sameChance,
  type Game,
  type Lab,
  type Round,
  type Tally,
} from "./simulate/entangled";
import { STAGE, VIEW_FRAME } from "./stage";

const LEFT_HUE = 0;
const RIGHT_HUE = 1;
const PAIR_HUE = 2;
/** The most a pair wins, at the best filters. */
const PAIR_WIN = sameChance(22.5);

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 0.42 : 1;
  const a = (Math.PI * i) / 5;
  return [r * Math.sin(a), -r * Math.cos(a)];
});

/** A card's sign, `r` in radius: the circle an open ring, the star filled. */
function Sign({ card, x, y, r }: { card: number; x: number; y: number; r: number }) {
  if (card === 0) return <circle cx={x} cy={y} r={r * 0.82} fill="none" stroke="currentColor" strokeWidth={r / 5} />;
  return (
    <polygon points={STAR.map(([u, v]) => `${x + r * u},${y + r * v}`).join(" ")} fill="currentColor" stroke="none" />
  );
}

/** The scene in its own units: a booth on each side, 180 wide, and the wall's gap between. */
const SCENE = { width: 560, height: 300, booth: 180, top: 42, bottom: 252 };
const DIAL_R = 34;

/** A filter's dial: a tick at each card's angle, the angle at the card dealt drawn through. */
function Dial({
  x,
  y,
  angles,
  card,
  colour,
}: {
  x: number;
  y: number;
  angles: number[];
  card: number;
  colour: string;
}) {
  const through = (deg: number, r: number) => {
    const a = (deg * Math.PI) / 180;
    return { x1: x - r * Math.cos(a), y1: y + r * Math.sin(a), x2: x + r * Math.cos(a), y2: y - r * Math.sin(a) };
  };
  return (
    <>
      <circle cx={x} cy={y} r={DIAL_R} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <line {...through(angles[1 - card], DIAL_R)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 4" />
      <line {...through(angles[card], DIAL_R)} stroke={colour} strokeWidth={5} strokeLinecap="round" />
    </>
  );
}

/** A plan's slip of paper: which coin at the circle, which at the star. */
function Slip({ x, y, coins, card }: { x: number; y: number; coins: string; card: number | null }) {
  const { t } = useTranslation();
  return (
    <>
      <rect x={x - 34} y={y - 36} width={68} height={72} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      {[0, 1].map((k) => (
        <g key={k} fontWeight={card === k ? 700 : 400}>
          <Sign card={k} x={x - 16} y={y - 16 + 32 * k} r={9} />
          <text x={x + 16} y={y - 10 + 32 * k} fontSize={18} textAnchor="middle" className="fill-current">
            {t(`experiments.entangled.coin.${coins[k]}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/** One partner's booth: the name, the card dealt, the slip or the filter, the coin laid. */
function Booth({ side, game, round }: { side: "left" | "right"; game: Game; round: Round | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const left = side === "left";
  const colour = hue(left ? LEFT_HUE : RIGHT_HUE);
  const at = left ? 12 : SCENE.width - 12 - SCENE.booth;
  const card = round && (left ? round.left_card : round.right_card);
  const coin = round && (left ? round.left_coin : round.right_coin);
  const angles = left ? [game.left_circle_deg, game.left_star_deg] : [game.right_circle_deg, game.right_star_deg];
  const middle = at + SCENE.booth / 2;
  return (
    <>
      <text x={middle} y={28} fontSize={18} textAnchor="middle" className="fill-current">
        {t(`experiments.entangled.scene.${side}`)}
      </text>
      <rect
        x={at}
        y={SCENE.top}
        width={SCENE.booth}
        height={SCENE.bottom - SCENE.top}
        rx={8}
        fill={colour}
        fillOpacity={0.08}
        stroke={colour}
        strokeWidth={2}
      />
      <rect x={at + 20} y={58} width={56} height={76} rx={6} fill="none" stroke="currentColor" strokeWidth={2} />
      {card === null ? (
        <text x={at + 48} y={106} fontSize={28} textAnchor="middle" className="fill-current">
          ?
        </text>
      ) : (
        <Sign card={card} x={at + 48} y={96} r={18} />
      )}
      {game.partners === "plan" ? (
        <Slip x={at + 130} y={96} coins={left ? game.plan.slice(0, 2) : game.plan.slice(2)} card={card} />
      ) : (
        <Dial x={at + 130} y={96} angles={angles} card={card ?? 0} colour={colour} />
      )}
      <circle
        cx={middle}
        cy={198}
        r={34}
        fill={coin === HEADS ? colour : "none"}
        fillOpacity={0.3}
        stroke={colour}
        strokeWidth={3}
        strokeDasharray={coin ? undefined : "5 5"}
      />
      {coin && (
        <text x={middle} y={208} fontSize={28} fontWeight={700} textAnchor="middle" className="fill-current">
          {t(`experiments.entangled.coin.${coin}`)}
        </text>
      )}
    </>
  );
}

/**
 * The two booths and what passes between them: nothing with a plan, a pair of particles from
 * the middle otherwise. Under them the last round's verdict and the count so far.
 */
export function SceneView({
  game,
  round,
  count,
  won,
}: {
  game: Game;
  round: Round | null;
  count: number;
  won: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.entangled.scene.${key}`, o);
  const mid = SCENE.width / 2;
  const differ = round?.left_card === 1 && round.right_card === 1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.entangled.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Booth side="left" game={game} round={round} />
      <Booth side="right" game={game} round={round} />
      {game.partners === "pair" ? (
        <>
          <line x1={194} y1={96} x2={366} y2={96} stroke={hue(PAIR_HUE)} strokeWidth={2} strokeDasharray="2 7" />
          <circle cx={mid} cy={96} r={9} fill={hue(PAIR_HUE)} />
          {[-46, 46].map((x) => (
            <circle key={x} cx={mid + x} cy={96} r={6} fill={hue(PAIR_HUE)} stroke="currentColor" />
          ))}
        </>
      ) : (
        <line x1={mid} y1={54} x2={mid} y2={136} stroke="currentColor" strokeWidth={4} strokeOpacity={0.5} />
      )}
      {round && (
        <>
          <text x={mid} y={164} fontSize={17} textAnchor="middle" className="fill-current">
            {s("wanted")}
          </text>
          <text x={mid} y={184} fontSize={17} textAnchor="middle" className="fill-current">
            {s(differ ? "differ" : "same")}
          </text>
          <text x={mid} y={216} fontSize={20} fontWeight={700} textAnchor="middle" className="fill-current">
            {`${round.won ? "✓" : "✗"} ${s(round.won ? "won" : "lost")}`}
          </text>
        </>
      )}
      {count > 0 && (
        <text x={mid} y={284} fontSize={18} textAnchor="middle" className="fill-current">
          {s("count", { won: formatNumber(won, 0, locale), n: formatNumber(count, 0, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The four pairs of cards: a line each, its bar from 0 to 100 %. */
const ROWS = { width: 320, height: 150, left: 58, right: 226, top: 14, step: 34 };

/** At each pair of cards the share won so far as a bar, and the chance as a mark: a plan loses
 *  one pair of cards always, the entangled pair loses a little at each. */
export function CardsView({ tally, wins }: { tally: Tally; wins: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (share: number) => ROWS.left + share * (ROWS.right - ROWS.left);
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.height}`}
      role="img"
      aria-label={t("experiments.entangled.view_cards")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {CARDS.map(([x, y], i) => {
        const top = ROWS.top + ROWS.step * i;
        const share = tally.played[i] ? tally.won[i] / tally.played[i] : 0;
        return (
          <g key={i}>
            <Sign card={x} x={18} y={top + 9} r={8} />
            <Sign card={y} x={40} y={top + 9} r={8} />
            <rect
              x={ROWS.left}
              y={top}
              width={ROWS.right - ROWS.left}
              height={18}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <rect x={ROWS.left} y={top} width={at(share) - ROWS.left} height={18} fill={hue(PAIR_HUE)} />
            <line x1={at(wins[i])} y1={top - 4} x2={at(wins[i])} y2={top + 22} stroke="currentColor" strokeWidth={2} />
            <text x={ROWS.right + 8} y={top + 13} fontSize={10} className="fill-current">
              {tally.played[i] > 0 &&
                t("experiments.entangled.cards.of", { won: n(tally.won[i]), n: n(tally.played[i]) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The share won over the rounds, powers of ten to the right. */
const SHARE = { width: 320, height: 190, left: 34, right: 310, base: 160, top: 14 };
const shareX = (n: number) => SHARE.left + (Math.log10(n) / Math.log10(MOST_ROUNDS)) * (SHARE.right - SHARE.left);
const shareY = (share: number) => SHARE.base - share * (SHARE.base - SHARE.top);

/** The share won after each round, with the best plan's and the pair's most as lines. */
export function ShareChart({ running }: { running: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rounds = running.length;
  // Every round at first, then so many that no two fall on one place of the drawing.
  const places = new Set<number>();
  for (let n = 1; n <= rounds; n = Math.max(n + 1, Math.floor(n * 1.02))) places.add(n);
  if (rounds) places.add(rounds);
  const line = [...places].map((n) => `${shareX(n).toFixed(1)},${shareY(running[n - 1] / n).toFixed(1)}`).join(" ");
  const levels = [
    { key: "pair", at: PAIR_WIN, dy: -4, hue: PAIR_HUE },
    { key: "plan", at: PLAN_WIN, dy: 11, hue: RIGHT_HUE },
  ];
  return (
    <svg
      viewBox={`0 0 ${SHARE.width} ${SHARE.height}`}
      role="img"
      aria-label={t("experiments.entangled.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={SHARE.left} y1={SHARE.base} x2={SHARE.right} y2={SHARE.base} stroke="currentColor" />
      <line x1={SHARE.left} y1={SHARE.top} x2={SHARE.left} y2={SHARE.base} stroke="currentColor" />
      {[0, 0.25, 0.5, 0.75, 1].map((share) => (
        <text
          key={share}
          x={SHARE.left - 4}
          y={shareY(share) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      {[1, 10, 100, 1000, MOST_ROUNDS].map((n) => (
        <text
          key={n}
          x={shareX(n)}
          y={SHARE.base + 12}
          fontSize={9}
          textAnchor={n === MOST_ROUNDS ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      {levels.map(({ key, at, hue: colour }) => (
        <line
          key={key}
          x1={SHARE.left}
          y1={shareY(at)}
          x2={SHARE.right}
          y2={shareY(at)}
          stroke={hue(colour)}
          strokeDasharray="5 4"
        />
      ))}
      <polyline points={line} fill="none" stroke={hue(LEFT_HUE)} strokeWidth={2} strokeLinejoin="round" />
      {rounds > 0 && (
        <circle cx={shareX(rounds)} cy={shareY(running[rounds - 1] / rounds)} r={3.5} fill={hue(LEFT_HUE)} />
      )}
      {/* The lines' names below the curve's reach, beside a sample of each. */}
      {levels.map(({ key, hue: colour }, i) => (
        <g key={key}>
          <line
            x1={150}
            y1={SHARE.base - 26 + 14 * i}
            x2={168}
            y2={SHARE.base - 26 + 14 * i}
            stroke={hue(colour)}
            strokeDasharray="5 4"
          />
          <text x={173} y={SHARE.base - 23 + 14 * i} fontSize={9} className="fill-current">
            {t(`experiments.entangled.share.${key}`)}
          </text>
        </g>
      ))}
      <text x={SHARE.right} y={SHARE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.entangled.share.axis")}
      </text>
    </svg>
  );
}

/** The sixteen pairs of plans: the left partner's four down, the right one's across. */
const GRID = { width: 320, height: 210, left: 92, top: 50, cellX: 54, cellY: 36 };

/** Two coins as a plan's slip has them: at the circle, at the star. */
function PlanLabel({ plan, x, y }: { plan: string; x: number; y: number }) {
  const { t } = useTranslation();
  return (
    <>
      {[0, 1].map((k) => (
        <g key={k}>
          <Sign card={k} x={x - 17 + 24 * k} y={y - 4} r={5} />
          <text x={x - 7 + 24 * k} y={y} fontSize={11} textAnchor="middle" className="fill-current">
            {t(`experiments.entangled.coin.${plan[k]}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/** Every pair of plans with the pairs of cards it wins, three or one of four: never all. */
export function PlansView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const cell = (i: number, j: number) => ({ x: GRID.left + GRID.cellX * j, y: GRID.top + GRID.cellY * i });
  return (
    <svg
      viewBox={`0 0 ${GRID.width} ${GRID.height}`}
      role="img"
      aria-label={t("experiments.entangled.view_plans")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={GRID.left + 2 * GRID.cellX} y={18} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.entangled.scene.right")}
      </text>
      <text x={8} y={GRID.top - 10} fontSize={11} className="fill-current">
        {t("experiments.entangled.scene.left")}
      </text>
      {[0, 1, 2, 3].map((k) => (
        <g key={k}>
          <PlanLabel plan={PLANS[k].slice(2)} x={cell(0, k).x + GRID.cellX / 2} y={GRID.top - 10} />
          <PlanLabel plan={PLANS[4 * k].slice(0, 2)} x={44} y={cell(k, 0).y + GRID.cellY / 2 + 4} />
        </g>
      ))}
      {PLANS.map((plan, k) => {
        const { x, y } = cell(Math.floor(k / 4), k % 4);
        const won = planWins(plan);
        return (
          <g key={plan}>
            <rect
              x={x + 2}
              y={y + 2}
              width={GRID.cellX - 4}
              height={GRID.cellY - 4}
              rx={4}
              fill={hue(PAIR_HUE)}
              fillOpacity={won === 3 ? 0.35 : 0.05}
              stroke="currentColor"
              strokeOpacity={0.4}
            />
            <text
              x={x + GRID.cellX / 2}
              y={y + GRID.cellY / 2 + 4}
              fontSize={13}
              textAnchor="middle"
              className="fill-current"
            >
              {`${won}/4`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** How often the coins are the same over the angle between the filters. */
const DIALS = { width: 320, height: 200, left: 36, right: 304, base: 168, top: 16 };
const dialX = (deg: number) => DIALS.left + (deg / MOST_DEG) * (DIALS.right - DIALS.left);
const dialY = (share: number) => DIALS.base - share * (DIALS.base - DIALS.top);

/** The pair's curve and the notes' straight line: at one step of 22.5° the curve has hardly
 *  fallen, at three it lies far down. */
export function DialChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = [
    { key: "pair", hue: PAIR_HUE, share: (deg: number) => sameChance(deg) },
    { key: "note", hue: RIGHT_HUE, share: noteSame },
  ];
  const steps = Array.from({ length: 46 }, (_, i) => 2 * i);
  return (
    <svg
      viewBox={`0 0 ${DIALS.width} ${DIALS.height}`}
      role="img"
      aria-label={t("experiments.entangled.view_dial")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={DIALS.left} y1={DIALS.base} x2={DIALS.right} y2={DIALS.base} stroke="currentColor" />
      <line x1={DIALS.left} y1={DIALS.top} x2={DIALS.left} y2={DIALS.base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={DIALS.left - 4}
          y={dialY(share) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      {[0, 22.5, 45, 67.5, 90].map((deg) => (
        <text key={deg} x={dialX(deg)} y={DIALS.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, Number.isInteger(deg) ? 0 : 1, locale)}°`}
        </text>
      ))}
      {[22.5, 67.5].map((deg) => (
        <line
          key={deg}
          x1={dialX(deg)}
          y1={dialY(Math.max(sameChance(deg), noteSame(deg)))}
          x2={dialX(deg)}
          y2={DIALS.base}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="3 4"
        />
      ))}
      {curves.map(({ key, hue: colour, share }, i) => (
        <g key={key}>
          <polyline
            points={steps.map((deg) => `${dialX(deg).toFixed(1)},${dialY(share(deg)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(colour)}
            strokeWidth={2}
          />
          {[22.5, 67.5].map((deg) => (
            <circle key={deg} cx={dialX(deg)} cy={dialY(share(deg))} r={3.5} fill={hue(colour)} />
          ))}
          <line x1={176} y1={22 + 14 * i} x2={192} y2={22 + 14 * i} stroke={hue(colour)} strokeWidth={3} />
          <text x={197} y={25 + 14 * i} fontSize={10} className="fill-current">
            {t(`experiments.entangled.dial.${key}`)}
          </text>
        </g>
      ))}
      <text x={DIALS.right} y={DIALS.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.entangled.dial.axis")}
      </text>
    </svg>
  );
}

/** The laboratories' shares, 74 to 87 %. */
const LAB = { width: 320, height: 130, left: 16, right: 304, base: 100, low: 0.74, high: 0.87 };
const labX = (share: number) => LAB.left + ((share - LAB.low) / (LAB.high - LAB.low)) * (LAB.right - LAB.left);

/** What the two laboratories won, with their standard errors, between the best plan and the
 *  most an entangled pair allows. */
export function LabsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const percent = (share: number, digits: number) => `${formatNumber(100 * share, digits, locale)} %`;
  return (
    <svg
      viewBox={`0 0 ${LAB.width} ${LAB.height}`}
      role="img"
      aria-label={t("experiments.entangled.view_labs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={LAB.left} y1={LAB.base} x2={LAB.right} y2={LAB.base} stroke="currentColor" />
      {(
        [
          ["plan", PLAN_WIN, 0],
          ["pair", PAIR_WIN, 1],
        ] as const
      ).map(([key, share, digits]) => (
        <g key={key}>
          <line
            x1={labX(share)}
            y1={12}
            x2={labX(share)}
            y2={LAB.base}
            stroke={hue(key === "plan" ? RIGHT_HUE : PAIR_HUE)}
            strokeDasharray="5 4"
          />
          <text
            x={labX(share)}
            y={LAB.base + 12}
            fontSize={9}
            textAnchor={key === "plan" ? "start" : "end"}
            className="fill-current"
          >
            {percent(share, digits)}
          </text>
          <text
            x={labX(share)}
            y={LAB.base + 24}
            fontSize={9}
            textAnchor={key === "plan" ? "start" : "end"}
            className="fill-current"
          >
            {t(`experiments.entangled.share.${key}`)}
          </text>
        </g>
      ))}
      {(Object.keys(LABS) as Lab[]).map((lab, i) => {
        const [share, error] = labWin(lab);
        const y = 34 + 40 * i;
        return (
          <g key={lab}>
            <line
              x1={labX(share - error)}
              y1={y}
              x2={labX(share + error)}
              y2={y}
              stroke={hue(LEFT_HUE)}
              strokeWidth={3}
            />
            <circle cx={labX(share)} cy={y} r={4} fill={hue(LEFT_HUE)} />
            <text
              x={lab === "delft" ? labX(share) : labX(share) + 10}
              y={lab === "delft" ? y - 9 : y + 3}
              fontSize={10}
              textAnchor={lab === "delft" ? "middle" : "start"}
              className="fill-current"
            >
              {`${t(`experiments.entangled.labs.${lab}`)}: ${percent(share, 1)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
