/**
 * The drawings of the skin as a screen: `SkinView` (a square millimetre of skin from near, the whole animal from afar on its
 * ground) and `SacView` (one dot at rest and pulled open, with its muscles).
 *
 * Apart from `camouflage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `camouflage-sections.tsx` the text. Every size and colour drawn is the port's (`simulate/camouflage.ts`); the
 * places of the dots are this file's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { DOTS, LAYER, PIGMENTS, figures, type CamouflageFigures } from "./simulate/camouflage";
import { css, onScreen, type Rgb } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

const ink = (colour: Rgb) => css(onScreen(colour));

/** The scene in its own units: two squares, 180 a millimetre in the left one. */
const SCENE = { width: 400, height: 238, near: 12, far: 208, top: 30, side: 180 } as const;

/**
 * Where the dots lie, in millimetres, and their kind: 0 yellow, 1 red, 2 brown, the kinds mixed. Always the same throw
 * (Mulberry32), and not any: spread evenly, the dots covered all the skin wide open where the tile says 95 %, and a chance throw
 * of only 42 can be as far off. With this seed the cover drawn is within about a percentage point of the engine's, from slack
 * to wide open.
 */
const PLACES = (() => {
  const all = DOTS[0] + DOTS[1] + DOTS[2];
  const left: number[] = [...DOTS];
  let state = 2352;
  const chance = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: all }, () => {
    // The kind that lags furthest behind its share comes next.
    const lag = left.map((rest, k) => rest / DOTS[k]);
    const kind = lag.indexOf(Math.max(...lag));
    left[kind] -= 1;
    return { x: chance(), y: chance(), kind };
  });
})();

/** A dot and, where it hangs over an edge, itself coming in on the other side. */
function copies(x: number, y: number, r: number) {
  const reach = (v: number) => [v, v - 1, v + 1].filter((at) => at > -r && at < 1 + r);
  return reach(x).flatMap((cx) => reach(y).map((cy) => ({ cx, cy })));
}

/** The square millimetre: the layer that throws light back and the dots over it, each a filter for the light. */
function Near({ shown }: { shown: CamouflageFigures }) {
  const { near, top, side } = SCENE;
  return (
    <g clipPath="url(#camouflage-near)" style={{ isolation: "isolate" }}>
      <rect x={near} y={top} width={side} height={side} fill={ink([LAYER, LAYER, LAYER])} />
      {PLACES.map(({ x, y, kind }, i) => {
        const r = shown.wide_um[kind] / 2000;
        return copies(x, y, r).map(({ cx, cy }) => (
          <circle
            key={`${i} ${cx} ${cy}`}
            cx={near + cx * side}
            cy={top + cy * side}
            r={r * side}
            fill={ink(PIGMENTS[kind])}
            style={{ mixBlendMode: "multiply" }}
          />
        ));
      })}
    </g>
  );
}

/** The animal from above on its ground, its skin one even colour: the dots are too small to be told apart. */
function Far({ shown }: { shown: CamouflageFigures }) {
  const { far, top, side } = SCENE;
  const skin = ink(shown.skin);
  return (
    <g>
      <rect x={far} y={top} width={side} height={side} fill={ink(shown.ground)} />
      <g fill={skin} stroke="black" strokeOpacity={0.18} strokeWidth={0.8}>
        <ellipse cx={278} cy={120} rx={62} ry={39} />
        <path d="M344,106 C360,107 372,113 382,120 C372,127 360,133 344,134 Z" />
        <ellipse cx={341} cy={120} rx={18} ry={16} />
        <ellipse cx={278} cy={120} rx={57} ry={28} />
      </g>
      <circle cx={343} cy={107} r={3} fill="#111111" />
      <circle cx={343} cy={133} r={3} fill="#111111" />
    </g>
  );
}

/**
 * On the left a square millimetre of the skin, on the right the animal from afar on its ground. The dots are the port's sizes
 * and colours, multiplied where they lie over each other; the even colour on the right is the port's mixture.
 */
export function SkinView({ shown }: { shown: CamouflageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { near, far, top, side } = SCENE;
  const foot = top + side + 12;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.camouflage.view_skin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="camouflage-near">
          <rect x={near} y={top} width={side} height={side} />
        </clipPath>
      </defs>
      <text x={near} y={20} fontSize={12} className="fill-current">
        {t("experiments.camouflage.scene.near")}
      </text>
      <text x={far} y={20} fontSize={12} className="fill-current">
        {t("experiments.camouflage.scene.far")}
      </text>
      <Near shown={shown} />
      <Far shown={shown} />
      <rect x={near} y={top} width={side} height={side} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <rect x={far} y={top} width={side} height={side} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      <path d={`M${near},${foot - 4} v8 m0,-4 h${0.2 * side} m0,-4 v8`} fill="none" stroke="currentColor" />
      <text x={near + 0.2 * side + 6} y={foot + 4} fontSize={12} className="fill-current">
        {`${formatNumber(0.2, 1, locale)} mm`}
      </text>
    </svg>
  );
}

/** The trick's frame in its own units; a hundred micrometres are `SAC.scale`, the muscles reach from the sac to `SAC.hold`. */
const SAC = { width: 360, height: 222, y: 92, hold: 80, scale: 42 } as const;
const MUSCLES = Array.from({ length: 15 }, (_, i) => (i * 2 * Math.PI) / 15);
/** The same grains in both sacs, at the same places as shares of its radius. */
const GRAINS = Array.from({ length: 70 }, (_, i) => {
  const r = 0.92 * Math.sqrt((i + 0.5) / 70);
  return { x: r * Math.cos(i * 2.399963), y: r * Math.sin(i * 2.399963) };
});

function Sac({ x, wideUm, pulled, says }: { x: number; wideUm: number; pulled: boolean; says: string }) {
  const locale = useLocale();
  const r = (wideUm / 200) * SAC.scale;
  const at = (angle: number, far: number) =>
    `${(far * Math.cos(angle)).toFixed(1)},${(far * Math.sin(angle)).toFixed(1)}`;
  return (
    <g transform={`translate(${x} ${SAC.y})`}>
      <circle r={SAC.hold} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeDasharray="3 3" />
      {MUSCLES.map((angle) => (
        <path
          key={angle}
          d={`M${at(angle, r)} L${at(angle, SAC.hold)}`}
          stroke="#c2554d"
          strokeWidth={pulled ? 6 : 2}
          strokeLinecap="butt"
        />
      ))}
      <circle r={r} fill={ink(PIGMENTS[1])} fillOpacity={0.35} stroke={ink(PIGMENTS[1])} strokeWidth={1.2} />
      {GRAINS.map((grain, i) => (
        <circle key={i} cx={grain.x * r} cy={grain.y * r} r={1.7} fill="#7a2a1c" />
      ))}
      <text y={SAC.hold + 21} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(wideUm, 0, locale)} µm`}
      </text>
      <text y={SAC.hold + 40} fontSize={12} textAnchor="middle" className="fill-current">
        {says}
      </text>
    </g>
  );
}

/** One dot twice, to scale: small with its muscles slack, wide with its muscles pulled short, the same grains of pigment in both. */
export function SacView() {
  const { t } = useTranslation();
  const wide = (share: number) => figures({ yellow: 0, red: share, brown: 0, ground: "gravel" }).wide_um[1];
  return (
    <svg
      viewBox={`0 0 ${SAC.width} ${SAC.height}`}
      role="img"
      aria-label={t("experiments.camouflage.view_sac")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Sac x={92} wideUm={wide(0)} pulled={false} says={t("experiments.camouflage.scene.slack")} />
      <Sac x={268} wideUm={wide(100)} pulled says={t("experiments.camouflage.scene.pulled")} />
    </svg>
  );
}
