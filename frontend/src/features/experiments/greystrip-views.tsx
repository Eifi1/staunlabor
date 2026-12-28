/**
 * The drawings of "One colour, two colours": `SceneView`, `TintRamp`, `PlaneView`, `SwatchView`.
 *
 * Apart from `greystrip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `greystrip-sections.tsx` the text below it, and this file the drawings. Every colour is the port's, the same in light
 * and dark, and no word stands on the scene: the colours are the exhibit.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { figures, nameOf, RIGHT, type Colour, type GreystripFigures, type Setup } from "./simulate/greystrip";
import { STAGE, VIEW_FRAME } from "./stage";

/** What lies on the grounds: a plain strip, or the same grey as the body of a drawn car. */
export type Shape = "strip" | "car";

const css = ([red, green, blue]: Colour["rgb"]) => `rgb(${red} ${green} ${blue})`;

const VIEW = { width: 360, height: 210 } as const;
const HALF = VIEW.width / 2;
const MIDDLE = VIEW.height / 2;
const STRIP = { width: 40, height: 150 } as const;
/** The neutral sheet over the grounds, and how tall the band is that joins the two strips across it. */
const SHEET = "rgb(225 225 225)";
const BRIDGE = 26;
/** The car's parts that are not its body: greys, so that no colour but the grounds' is in the scene. */
const GLASS = "rgb(52 52 52)";
const HUB = "rgb(190 190 190)";

/** A car from the side, its middle at naught, 140 wide: this page's own drawing. */
function Car({ fill }: { fill: string }) {
  return (
    <>
      <path
        d="M-70,22 V2 Q-68,-6 -52,-9 L-38,-12 L-20,-34 Q-17,-38 -11,-38 H18 Q24,-38 28,-34 L46,-12 L60,-9 Q70,-6 70,4 V22 Z"
        fill={fill}
      />
      <path d="M-27,-12 L-13,-30 H0 V-12 Z M6,-12 V-30 H19 L34,-12 Z" fill={GLASS} />
      <path d="M-70,8 h9 M61,8 h9 M8,-4 h9" stroke={HUB} strokeWidth={4} />
      {[-40, 40].map((x) => (
        <g key={x}>
          <circle cx={x} cy={22} r={15} fill={GLASS} />
          <circle cx={x} cy={22} r={7} fill={HUB} />
        </g>
      ))}
    </>
  );
}

/**
 * The two grounds with a strip or a car on each. `covered` (0 to 1) is how much of a neutral sheet lies over the grounds; a band
 * across it, its left half the left strip's colour and its right half the right one's, brings the two together.
 */
export function SceneView({ shown, shape, covered }: { shown: GreystripFigures; shape: Shape; covered: number }) {
  const { t } = useTranslation();
  const [left, right] = [css(shown.strip_left.rgb), css(shown.strip_right.rgb)];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.greystrip.view_${covered > 0.5 ? "covered" : shape}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <g shapeRendering="crispEdges">
        <rect width={HALF} height={VIEW.height} fill={css(shown.ground_left.rgb)} />
        <rect x={HALF} width={HALF} height={VIEW.height} fill={css(shown.ground_right.rgb)} />
        {covered > 0 && (
          <g opacity={covered}>
            <rect width={VIEW.width} height={VIEW.height} fill={SHEET} />
            <rect x={HALF / 2} y={MIDDLE - BRIDGE / 2} width={HALF / 2} height={BRIDGE} fill={left} />
            <rect x={HALF} y={MIDDLE - BRIDGE / 2} width={HALF / 2} height={BRIDGE} fill={right} />
          </g>
        )}
      </g>
      {[left, right].map((fill, side) => (
        <g key={side} transform={`translate(${HALF / 2 + side * HALF} ${MIDDLE})`}>
          {shape === "car" ? (
            <Car fill={fill} />
          ) : (
            <rect x={-STRIP.width / 2} y={-STRIP.height / 2} width={STRIP.width} height={STRIP.height} fill={fill} />
          )}
        </g>
      ))}
    </svg>
  );
}

/** The ramp: the tints the right strip can take, and the rows of its labels. */
const RAMP = { width: 360, height: 112, x: 20, length: 320, top: 28, bottom: 52, right: 74, model: 100 } as const;
const PIECES = 40;
/** How far a label's middle stays from the drawing's ends. */
const LABEL_ROOM = 104;
const FONT = 12.5;
const rampX = (tint: number) => RAMP.x + (RAMP.length * (tint - RIGHT[0])) / (RIGHT[1] - RIGHT[0]);
const inside = (x: number) => Math.min(RAMP.width - LABEL_ROOM, Math.max(LABEL_ROOM, x));

/**
 * Where the two strips lie between the grounds' colours: the left one's tint above the bar, the right one's and the one with
 * which the model sees both alike under it. While a match is on (`hidden`) only the right one's.
 */
export function TintRamp({ setup, asked, hidden }: { setup: Setup; asked: number; hidden: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const r = (key: string, tint: number) =>
    t(`experiments.greystrip.ramp.${key}`, { tint: formatNumber(100 * tint, 1, locale) });
  const [left, right, model] = [setup.left, setup.right, asked].map(rampX);
  const piece = RAMP.length / PIECES;
  return (
    <svg
      viewBox={`0 0 ${RAMP.width} ${RAMP.height}`}
      role="img"
      aria-label={t("experiments.greystrip.view_ramp")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g shapeRendering="crispEdges">
        {Array.from({ length: PIECES }, (_, k) => {
          const tint = RIGHT[0] + ((k + 0.5) / PIECES) * (RIGHT[1] - RIGHT[0]);
          return (
            <rect
              key={k}
              x={RAMP.x + k * piece}
              y={RAMP.top}
              width={piece}
              height={RAMP.bottom - RAMP.top}
              fill={css(figures({ ...setup, right: tint }).strip_right.rgb)}
            />
          );
        })}
      </g>
      <g className="fill-current" fontSize={FONT} textAnchor="middle">
        {!hidden && (
          <>
            <path d={`M${left},${RAMP.top} l-5,-8 h10 z`} />
            <text x={inside(left)} y={14}>
              {r("left", setup.left)}
            </text>
            <line
              x1={model}
              x2={model}
              y1={RAMP.bottom}
              y2={RAMP.model - 13}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text x={inside(model)} y={RAMP.model}>
              {r("model", asked)}
            </text>
          </>
        )}
        <path d={`M${right},${RAMP.bottom} l-5,8 h10 z`} />
        {/* A ground of its own behind the words: the model's dashed line may run there. */}
        <text x={inside(right)} y={RAMP.right} stroke="var(--bg-surface-2)" strokeWidth={5} paintOrder="stroke">
          {r("right", setup.right)}
        </text>
      </g>
    </svg>
  );
}

/** The plane of the colours of one lightness: grey in the middle, one unit of CIELAB as wide as this. */
const PLANE = { width: 360, height: 215, x: 180, y: 105, unit: 1.2 } as const;
const RING = Array.from({ length: 18 }, (_, k) => 10 * k);
const planeX = (colour: Colour) => PLANE.x + PLANE.unit * colour.a;
const planeY = (colour: Colour) => PLANE.y - PLANE.unit * colour.b;

/** The start's two grounds in the plane of the colours, and where the model puts the grey on each: beyond grey, opposite. */
export function PlaneView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.greystrip.names.${key}`);
  const shown = figures(setup);
  const ring = RING.map((hue) => figures({ ...setup, hue_left: hue, hue_right: hue + 180, strength: 1 }));
  const sides = [
    { key: "left", ground: shown.ground_left, seen: shown.car_left, words: 14, anchor: "start" },
    { key: "right", ground: shown.ground_right, seen: shown.car_right, words: -14, anchor: "end" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${PLANE.width} ${PLANE.height}`}
      role="img"
      aria-label={t("experiments.greystrip.view_plane")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {ring.flatMap(({ ground_left, ground_right }, k) =>
        [ground_left, ground_right].map((colour, side) => (
          <circle key={`${k}-${side}`} cx={planeX(colour)} cy={planeY(colour)} r={4} fill={css(colour.rgb)} />
        )),
      )}
      {sides.map(({ key, ground, seen, words, anchor }) => (
        <g key={key}>
          <line
            x1={planeX(ground)}
            y1={planeY(ground)}
            x2={PLANE.x}
            y2={PLANE.y}
            stroke="currentColor"
            strokeDasharray="4 4"
          />
          <line
            x1={PLANE.x}
            y1={PLANE.y}
            x2={planeX(seen)}
            y2={planeY(seen)}
            stroke="var(--text-primary)"
            strokeWidth={2}
          />
          <circle cx={planeX(ground)} cy={planeY(ground)} r={9} fill={css(ground.rgb)} stroke="var(--text-primary)" />
          <circle cx={planeX(seen)} cy={planeY(seen)} r={5} fill={css(seen.rgb)} stroke="var(--text-primary)" />
          <text
            x={planeX(ground) + words}
            y={planeY(ground) + 4}
            textAnchor={anchor}
            fontSize={FONT}
            className="fill-current"
          >
            {n(nameOf(ground.hue))}
          </text>
        </g>
      ))}
      <circle cx={PLANE.x} cy={PLANE.y} r={4} fill={css(shown.strip_left.rgb)} stroke="var(--text-primary)" />
      <text x={PLANE.x} y={PLANE.y + 32} textAnchor="middle" fontSize={FONT} className="fill-current">
        {n("grey")}
      </text>
    </svg>
  );
}

const SWATCH = { width: 360, height: 176, x: 204, size: 72, top: 28, row: 46, tall: 40 } as const;

/** The grey as the screen shows it, and as the model says it looks on either ground, for plain squares and for drawn cars. */
export function SwatchView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.greystrip.swatch.${key}`);
  const shown = figures(setup);
  const rows = [
    { key: "screen", pair: [shown.strip_left, shown.strip_right] },
    { key: "plain", pair: [shown.seen_left, shown.seen_right] },
    { key: "car", pair: [shown.car_left, shown.car_right] },
  ];
  return (
    <svg
      viewBox={`0 0 ${SWATCH.width} ${SWATCH.height}`}
      role="img"
      aria-label={t("experiments.greystrip.view_swatch")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g className="fill-current" fontSize={FONT}>
        {["on_left", "on_right"].map((key, side) => (
          <text key={key} x={SWATCH.x + (side + 0.5) * SWATCH.size} y={19} textAnchor="middle">
            {w(key)}
          </text>
        ))}
        {rows.map(({ key, pair }, row) => (
          <g key={key} transform={`translate(0 ${SWATCH.top + row * SWATCH.row})`}>
            <text x={10} y={SWATCH.tall / 2 + 4}>
              {w(key)}
            </text>
            {pair.map((colour, side) => (
              <rect
                key={side}
                x={SWATCH.x + side * SWATCH.size}
                width={SWATCH.size}
                height={SWATCH.tall}
                fill={css(colour.rgb)}
                shapeRendering="crispEdges"
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
