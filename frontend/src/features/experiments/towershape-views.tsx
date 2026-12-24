/**
 * The drawings of the wind-drawn tower's page: `TowerView`, `ProfileView`, `TrickView`.
 *
 * Apart from `towershape-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `towershape-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/towershape.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DEPTHS_M,
  HEIGHT_M,
  halfWidth,
  pressurePa,
  profile,
  windBow,
  type Tower,
  type TowerFigures,
} from "./simulate/towershape";
import { STAGE, VIEW_FRAME } from "./stage";

const WIND_HUE = 0;
const TRELLIS_HUE = 4;
const LEG_HUE = 2;

/** The tower's drawing in its own units: the ground's line, the tower's middle, units a metre, and the wind's column. */
const VIEW = { width: 400, height: 400, ground: 386, cx: 200, perM: 0.95, wind: 10, perPa: 0.0085 } as const;
/** The levels the wind's arrows are drawn at, m, and those of the missing part above the top. */
const GUSTS = Array.from({ length: 9 }, (_, i) => 15 + 30 * i);
const TIP_GUSTS = [300, 330, 360, 390];

const up = (level: number) => VIEW.ground - VIEW.perM * level;

/** Both sides of a tower from its top down to `from` m above the foot, as one closed path. */
function outline(tower: Tower, from: number): string {
  const depths = [...DEPTHS_M.filter((x) => x < HEIGHT_M - from), HEIGHT_M - from];
  const side = (sign: 1 | -1) =>
    depths.map(
      (x) => `${(VIEW.cx + sign * VIEW.perM * halfWidth(tower, x)).toFixed(1)},${up(HEIGHT_M - x).toFixed(1)}`,
    );
  return `M${side(-1).join(" L")} L${side(1).reverse().join(" L")} Z`;
}

/** The lattice, thin: a crossbar and a cross in every one of the real tower's 29 panels. */
function Lattice({ tower }: { tower: Tower }) {
  const at = DEPTHS_M.map((x) => ({ half: VIEW.perM * halfWidth(tower, x), y: up(HEIGHT_M - x) }));
  const path = at.slice(1).map(({ half, y }, i) => {
    const above = at[i];
    const [l, r, al, ar] = [VIEW.cx - half, VIEW.cx + half, VIEW.cx - above.half, VIEW.cx + above.half].map((v) =>
      v.toFixed(1),
    );
    return `M${l},${y.toFixed(1)} H${r} M${l},${y.toFixed(1)} L${ar},${above.y.toFixed(1)} M${r},${y.toFixed(1)} L${al},${above.y.toFixed(1)}`;
  });
  return <path d={path.join(" ")} fill="none" stroke="currentColor" strokeWidth={0.8} strokeOpacity={0.35} />;
}

/** The wind's arrows, as long as it presses there; pale below the cut, where they do not count. */
function Gusts({ tower }: { tower: Tower }) {
  const hue = useChartHue();
  const tip = tower.shape === "own" && tower.tip ? TIP_GUSTS : [];
  return (
    <g stroke={hue(WIND_HUE)} fill={hue(WIND_HUE)}>
      {[...GUSTS, ...tip].map((level) => {
        const end = VIEW.wind + VIEW.perPa * pressurePa(tower, Math.max(0, HEIGHT_M - level));
        const y = up(level);
        return (
          <g key={level} opacity={level < tower.level_m ? 0.25 : 1}>
            <line x1={VIEW.wind} y1={y} x2={end} y2={y} strokeWidth={1.5} />
            <path d={`M${end},${y - 3} l6,3 l-6,3 Z`} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

/** The missing part above the top: the exponential between the tower's two widths, going on. */
function Tip({ tower }: { tower: Tower }) {
  if (tower.shape !== "own" || !tower.tip) return null;
  const gamma = windBow(tower) / HEIGHT_M;
  const side = (sign: 1 | -1) =>
    Array.from({ length: 14 }, (_, i) => {
      const half = (tower.top_m / 2) * Math.exp(-gamma * 10 * i);
      return `${(VIEW.cx + sign * VIEW.perM * half).toFixed(1)},${up(HEIGHT_M + 10 * i).toFixed(1)}`;
    }).join(" ");
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="2 3">
      <polyline points={side(-1)} />
      <polyline points={side(1)} />
    </g>
  );
}

/** Where the wind's push on everything above the cut acts; an arrow in the words where that is above the drawing. */
function Resultant({ level, force }: { level: number; force: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const words = t("experiments.towershape.scene.wind", { force });
  const y = up(level);
  if (y < 22) {
    return <text x={56} y={18} fontSize={12} className="fill-current" data-testid="resultant">{`↑ ${words}`}</text>;
  }
  return (
    <g>
      <line x1={56} y1={y} x2={VIEW.cx - 9} y2={y} stroke={hue(WIND_HUE)} strokeWidth={3.5} />
      <path d={`M${VIEW.cx - 11},${y - 6} l11,6 l-11,6 Z`} fill={hue(WIND_HUE)} />
      <text
        x={56}
        y={y - 8}
        fontSize={12}
        className="fill-current"
        // A halo: with a wide foot the tower's edge runs behind the words.
        stroke="var(--bg-surface-2)"
        strokeWidth={3}
        paintOrder="stroke"
        strokeLinejoin="round"
        data-testid="resultant"
      >
        {words}
      </text>
    </g>
  );
}

/** The legs drawn on upwards from the cut to where they meet. */
function Meeting({ tower, shown }: { tower: Tower; shown: TowerFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const half = (VIEW.perM * shown.width_m) / 2;
  const cut = up(tower.level_m);
  // Upright legs go straight on, out of the drawing.
  const level = shown.apex_m === null ? null : tower.level_m + shown.apex_m;
  const [y, far] = level === null ? [-20, half] : [up(level), 0];
  // The words stand beside the tower at that height, or beside its missing part.
  const beside = level === null ? 0 : VIEW.perM * halfWidth(tower, Math.max(0, HEIGHT_M - level));
  return (
    <g>
      {([-1, 1] as const).map((sign) => (
        <line
          key={sign}
          x1={VIEW.cx + sign * half}
          y1={cut}
          x2={VIEW.cx + sign * far}
          y2={y}
          stroke={hue(LEG_HUE)}
          strokeWidth={1.8}
          strokeDasharray="6 4"
        />
      ))}
      {level !== null && y >= 14 && (
        <>
          <circle cx={VIEW.cx} cy={y} r={4.5} fill={hue(LEG_HUE)} />
          <text x={VIEW.cx + beside + 10} y={y - 5} fontSize={12} className="fill-current" data-testid="meeting">
            {t("experiments.towershape.scene.meeting")}
          </text>
        </>
      )}
    </g>
  );
}

/** The two diagonals that cross at the cut, the thicker the more of the wind they carry. */
function Trellis({ tower, shown }: { tower: Tower; shown: TowerFigures }) {
  const hue = useChartHue();
  const low = Math.max(0, tower.level_m - 12);
  const high = Math.min(HEIGHT_M, low + 24);
  const [wide, narrow] = [low, high].map((level) => VIEW.perM * halfWidth(tower, HEIGHT_M - level));
  return (
    <g
      stroke={hue(TRELLIS_HUE)}
      strokeWidth={1 + 6 * Math.min(1, Math.abs(1 - shown.lean_share))}
      strokeLinecap="round"
    >
      <line x1={VIEW.cx - wide} y1={up(low)} x2={VIEW.cx + narrow} y2={up(high)} />
      <line x1={VIEW.cx + wide} y1={up(low)} x2={VIEW.cx - narrow} y2={up(high)} />
    </g>
  );
}

/** The tower in the wind, cut: the wind above the cut as one arrow, the legs drawn on to where they meet, and the two
 *  diagonals at the cut. */
export function TowerView({ tower, shown }: { tower: Tower; shown: TowerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cut = up(tower.level_m);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.towershape.view_tower")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={VIEW.ground} x2={VIEW.width} y2={VIEW.ground} stroke="currentColor" strokeWidth={1.5} />
      <path d={outline(tower, tower.level_m)} className="fill-current" fillOpacity={0.14} />
      <Lattice tower={tower} />
      <path d={outline(tower, 0)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      <Tip tower={tower} />
      <Gusts tower={tower} />
      <line x1={56} y1={cut} x2={394} y2={cut} stroke="currentColor" strokeWidth={1.2} strokeDasharray="3 3" />
      <text x={394} y={cut - 6} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.towershape.scene.cut", { level: formatNumber(tower.level_m, 0, locale) })}
      </text>
      <Trellis tower={tower} shown={shown} />
      <Meeting tower={tower} shown={shown} />
      <Resultant level={tower.level_m + shown.centre_m} force={formatNumber(shown.force_n / 1e6, 1, locale)} />
    </svg>
  );
}

/** The whole height: the ground's line, units a metre, the tower's middle, the shares' nought and units for 100 %. */
const PROFILE = { width: 400, height: 300, ground: 262, perM: 0.84, cx: 112, zero: 232, whole: 68, most: 2.1 } as const;

/** Left the tower and the wind's moment turned on its side, right what the legs' lean carries at every height. */
export function ProfileView({ tower }: { tower: Tower }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.towershape.chart.${key}`);
  const levels = profile(tower);
  const y = (level: number) => PROFILE.ground - PROFILE.perM * level;
  const side = (sign: 1 | -1, width: (i: number) => number) =>
    levels.map(
      (l, i) => `${(PROFILE.cx + (sign * PROFILE.perM * width(i)) / 2).toFixed(1)},${y(l.level_m).toFixed(1)}`,
    );
  const wide = (i: number) => levels[i].width_m;
  const turned = (i: number) => levels[i].turned_m;
  // The middles of the panels only: at a corner the legs' lean jumps.
  const shares = levels
    .filter((_, i) => i % 2 === 1)
    .map(
      (l) =>
        `${(PROFILE.zero + PROFILE.whole * Math.min(PROFILE.most, l.lean_share)).toFixed(1)},${y(l.level_m).toFixed(1)}`,
    );
  return (
    <svg
      viewBox={`0 0 ${PROFILE.width} ${PROFILE.height}`}
      role="img"
      aria-label={t("experiments.towershape.view_profile")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 100, 200].map((level) => (
        <text key={level} x={34} y={y(level) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(level, 0, locale)}
        </text>
      ))}
      <text x={34} y={20} fontSize={12} textAnchor="end" className="fill-current">
        m
      </text>
      <line x1={38} y1={PROFILE.ground} x2={186} y2={PROFILE.ground} stroke="currentColor" />
      <path
        d={`M${side(-1, wide).join(" L")} L${side(1, wide).reverse().join(" L")} Z`}
        className="fill-current"
        fillOpacity={0.25}
      />
      {([-1, 1] as const).map((sign) => (
        <polyline
          key={sign}
          points={side(sign, turned).join(" ")}
          fill="none"
          stroke={hue(WIND_HUE)}
          strokeWidth={2.5}
        />
      ))}
      {[0, 1, 2].map((n) => (
        <g key={n}>
          <line
            x1={PROFILE.zero + n * PROFILE.whole}
            y1={y(HEIGHT_M)}
            x2={PROFILE.zero + n * PROFILE.whole}
            y2={PROFILE.ground}
            stroke="currentColor"
            strokeOpacity={n === 1 ? 1 : 0.4}
            strokeDasharray={n === 1 ? "4 3" : undefined}
          />
          <text x={PROFILE.zero + n * PROFILE.whole} y={277} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(100 * n, 0, locale)} %`}
          </text>
        </g>
      ))}
      <polyline points={shares.join(" ")} fill="none" stroke={hue(LEG_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <line
        x1={38}
        y1={y(tower.level_m)}
        x2={390}
        y2={y(tower.level_m)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <text x={PROFILE.zero + PROFILE.whole} y={20} fontSize={12} textAnchor="middle" className="fill-current">
        {c("share")}
      </text>
      <rect x={38} y={284} width={11} height={9} className="fill-current" fillOpacity={0.35} />
      <text x={53} y={293} fontSize={12} className="fill-current">
        {c("tower")}
      </text>
      <line x1={112} y1={289} x2={126} y2={289} stroke={hue(WIND_HUE)} strokeWidth={2.5} />
      <text x={130} y={293} fontSize={12} className="fill-current">
        {c("moment")}
      </text>
    </svg>
  );
}

/** The trick's two frames in their own units: the cut, the legs' feet, the wind's height, half the width at the foot. */
const TRICK = { width: 400, height: 190, cut: 130, foot: 150, wind: 62, top: 88 } as const;

/** One frame in the wind: upright legs whose diagonals carry everything, or legs that aim at the wind's line. */
function Frame({ cx, aimed }: { cx: number; aimed: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const half = (y: number) => (aimed ? (48 * (y - TRICK.wind)) / (TRICK.foot - TRICK.wind) : 26);
  const top = aimed ? TRICK.top : 34;
  const on = aimed ? TRICK.wind : 12;
  const tip = aimed ? cx : cx - half(TRICK.wind);
  return (
    <g>
      <g stroke={hue(TRELLIS_HUE)} strokeWidth={aimed ? 1 : 6} strokeLinecap="round">
        <line x1={cx - half(TRICK.foot)} y1={TRICK.foot} x2={cx + half(108)} y2={108} />
        <line x1={cx + half(TRICK.foot)} y1={TRICK.foot} x2={cx - half(108)} y2={108} />
      </g>
      {([-1, 1] as const).map((sign) => (
        <g key={sign}>
          <line
            x1={cx + sign * half(TRICK.foot)}
            y1={TRICK.foot}
            x2={cx + sign * half(top)}
            y2={top}
            stroke="currentColor"
            strokeWidth={4}
          />
          <line
            x1={cx + sign * half(top)}
            y1={top}
            x2={cx + sign * half(on)}
            y2={on}
            stroke={hue(LEG_HUE)}
            strokeWidth={1.8}
            strokeDasharray="5 4"
          />
        </g>
      ))}
      <line x1={cx - 88} y1={TRICK.wind} x2={tip - 9} y2={TRICK.wind} stroke={hue(WIND_HUE)} strokeWidth={3.5} />
      <path d={`M${tip - 11},${TRICK.wind - 6} l11,6 l-11,6 Z`} fill={hue(WIND_HUE)} />
      <line
        x1={cx - 80}
        y1={TRICK.cut}
        x2={cx + 80}
        y2={TRICK.cut}
        stroke="currentColor"
        strokeWidth={1.2}
        strokeDasharray="3 3"
      />
      <text x={cx} y={178} fontSize={12.5} textAnchor="middle" className="fill-current">
        {t("experiments.towershape.trick.trellis", { share: formatNumber(aimed ? 0 : 100, 0, locale) })}
      </text>
    </g>
  );
}

/** Why the legs must aim at the wind: beside a mast with upright legs a frame whose legs meet on the wind's line. */
export function TrickView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.towershape.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame cx={100} aimed={false} />
      <Frame cx={300} aimed />
    </svg>
  );
}
