/**
 * The drawings of the page of the picture one can look round: `SceneView`, `EyeView`, `StripesView`,
 * `TrickView`.
 *
 * Apart from `hologram-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `hologram-sections.tsx` the text below it. Each view's own comment says what it
 * shows. Every place drawn is the port's (`simulate/hologram.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, onScreen } from "./simulate/colour";
import {
  BALL_HALF_MM,
  BALL_MM,
  CARD_HALF_MM,
  CARD_MM,
  deepMm,
  FILM_MM,
  intensity,
  LASER_NM,
  NM_FROM,
  NM_TO,
  placeMm,
  stripesPerMm,
  type HologramFigures,
  type Setup,
} from "./simulate/hologram";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

/** How many colours of white light are drawn, evenly from violet-blue to red. */
const COLOURS = 7;
/** What is seen through the film is drawn on black, in either appearance: light on a dark ground. */
const DARK = "#12100e";
const FILM_GREY = "#8d877e";

const inkOf = (nm: number) => css(onScreen(laserColour(nm)));
const halfFilm = FILM_MM / 2;

/** One thing in one colour: where on the film its middle and edges are seen, and where it then seems to be. */
interface Image {
  nm: number;
  at: number;
  left: number;
  right: number;
  deep: number;
  aside: number;
}

function imageOf(setup: Setup, behind: number, half: number, nm: number): Image {
  const place = (from: number) => placeMm(setup.eye_mm, setup.away_mm, from, behind, setup.beam_deg, nm);
  const at = place(0);
  const deep = deepMm(at, 0, behind, setup.beam_deg, nm);
  // Back along the eye's line, beyond the film.
  const aside = at - (deep * (setup.eye_mm - at)) / setup.away_mm;
  return { nm, at, left: place(-half), right: place(half), deep, aside };
}

/** The colours a light shows the things in: the laser's one, several of white light, none without light. */
function coloursOf(setup: Setup): number[] {
  if (setup.light === "off") return [];
  if (setup.light === "laser") return [setup.nm];
  return Array.from({ length: COLOURS }, (_, i) => NM_FROM + ((NM_TO - NM_FROM) * i) / (COLOURS - 1));
}

/** The scene from above in its own units: across 1.7 a millimetre, in depth 0.56, so that violet-blue light
 *  shows the ball, some 260 mm deep, inside the drawing. */
const SCENE = { width: 560, height: 346, cx: 280, film: 160, across: 1.7, deep: 0.56, left: 8 };
/** The beam is drawn at three places of the film, from this far behind it to this far before it, mm. */
const BEAMS = { at: [-40, 0, 40], behind: 35, before: 70 };
const sx = (mm: number) => SCENE.cx + SCENE.across * mm;
/** `z` counts from the film towards the eye. */
const sy = (z: number) => SCENE.film + SCENE.deep * z;

/** The slanting beam on its way to the film, and what of it goes straight on. */
function Beam({ setup, name }: { setup: Setup; name: string }) {
  const slope = Math.tan((setup.beam_deg * Math.PI) / 180);
  const ink = setup.light === "laser" ? inkOf(setup.nm) : "currentColor";
  const start = sx(BEAMS.at[0] - BEAMS.behind * slope);
  return (
    <g stroke={ink} data-part="beam">
      {BEAMS.at.map((x) => (
        <g key={x}>
          <line
            x1={sx(x - BEAMS.behind * slope)}
            y1={sy(-BEAMS.behind)}
            x2={sx(x)}
            y2={sy(0) - 3}
            strokeWidth={2}
            markerEnd="url(#hologram-head)"
          />
          <line
            x1={sx(x)}
            y1={sy(0)}
            x2={sx(x + BEAMS.before * slope)}
            y2={sy(BEAMS.before)}
            strokeWidth={1.5}
            strokeOpacity={0.35}
          />
        </g>
      ))}
      <text
        x={Math.max(start - 8, 108)}
        y={sy(-BEAMS.behind) - 2}
        fontSize={16}
        textAnchor="end"
        stroke="none"
        className="fill-current"
      >
        {name}
      </text>
    </g>
  );
}

/** The card or the ball where it seems to be, and the eye's line to it: light up to the film, none behind it. */
function Seeming({ setup, image, half, line }: { setup: Setup; image: Image; half: number; line: boolean }) {
  const ink = inkOf(image.nm);
  const [x, y] = [sx(image.aside), sy(-image.deep)];
  return (
    <g>
      {line && (
        <g stroke={ink} strokeWidth={1.8}>
          <line x1={sx(setup.eye_mm)} y1={sy(setup.away_mm)} x2={sx(image.at)} y2={sy(0)} />
          <line x1={sx(image.at)} y1={sy(0)} x2={x} y2={y} strokeDasharray="5 4" />
        </g>
      )}
      {half === CARD_HALF_MM ? (
        <rect x={x - half * SCENE.across} y={y - 3} width={2 * half * SCENE.across} height={6} fill={ink} />
      ) : (
        <circle cx={x} cy={y} r={half * SCENE.across} fill={ink} />
      )}
    </g>
  );
}

/** What stands in the left margin beside its row, a thin line leading to it. */
function RowName({ y, to, name }: { y: number; to: number; name: string }) {
  // A Chinese character is as wide as it is high.
  const width = [...name].reduce((sum, c) => sum + (c > "\u2e80" ? 16 : 8.6), 0);
  return (
    <g>
      <line x1={SCENE.left + width + 8} y1={y} x2={to} y2={y} stroke="currentColor" strokeOpacity={0.25} />
      <text x={SCENE.left} y={y + 5} fontSize={16} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/**
 * The film from above: behind it (top) the dashed places where the card and the ball stood when it was
 * taken, and where they now seem to stand; the slanting beam; before it the eye with its lines to the two.
 * Depth is drawn shorter than breadth.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: HologramFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hologram.play.${key}`);
  const [low, high] = [setup.middle_mm - setup.piece_mm / 2, setup.middle_mm + setup.piece_mm / 2];
  const single = setup.light === "laser";
  const lit = coloursOf(setup);
  const through = (image: Image) => low <= image.at && image.at <= high;
  const [ex, ey] = [sx(setup.eye_mm), sy(setup.away_mm)];
  const inner = setup.eye_mm >= 0 ? -1 : 1;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hologram.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="hologram-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={single ? inkOf(setup.nm) : "currentColor"} />
        </marker>
      </defs>
      <RowName y={sy(-BALL_MM)} to={sx(-BALL_HALF_MM) - 8} name={p("ball")} />
      <RowName y={sy(-CARD_MM)} to={sx(-CARD_HALF_MM) - 8} name={p("card")} />
      <RowName y={sy(0)} to={sx(-halfFilm) - 6} name={p("film")} />
      <g fill="none" stroke="currentColor" strokeDasharray="3 3">
        <circle cx={sx(0)} cy={sy(-BALL_MM)} r={BALL_HALF_MM * SCENE.across + 2} />
        <rect x={sx(-CARD_HALF_MM) - 2} y={sy(-CARD_MM) - 5} width={2 * CARD_HALF_MM * SCENE.across + 4} height={10} />
      </g>
      {setup.light !== "off" && <Beam setup={setup} name={p(`lamps.${setup.light}`)} />}
      {lit.map((nm) => {
        const [ball, card] = [imageOf(setup, BALL_MM, BALL_HALF_MM, nm), imageOf(setup, CARD_MM, CARD_HALF_MM, nm)];
        return (
          <g key={nm}>
            {/* The ball's middle is out from behind the card once half of it is. */}
            <Seeming
              setup={setup}
              image={ball}
              half={BALL_HALF_MM}
              line={single && shown.ball.share >= 0.5 && through(ball)}
            />
            <Seeming setup={setup} image={card} half={CARD_HALF_MM} line={single && through(card)} />
          </g>
        );
      })}
      <line x1={sx(-halfFilm)} y1={sy(0)} x2={sx(halfFilm)} y2={sy(0)} stroke="currentColor" strokeDasharray="2 5" />
      <line x1={sx(low)} y1={sy(0)} x2={sx(high)} y2={sy(0)} stroke="currentColor" strokeWidth={6} data-part="piece" />
      <g data-part="eye">
        <ellipse cx={ex} cy={ey} rx={12} ry={8} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
        <circle cx={ex} cy={ey} r={4} className="fill-current" />
        <text
          x={ex + inner * 18}
          y={ey + 5}
          fontSize={16}
          textAnchor={inner < 0 ? "end" : "start"}
          className="fill-current"
        >
          {p("eye_short")}
        </text>
      </g>
    </svg>
  );
}

/** The film as the eye sees it, in its own units: 4.8 a millimetre of the film. */
const FACE = { width: 560, height: 240, cx: 280, cy: 120, scale: 4.8, high: 216, card: 26 };
const fx = (mm: number) => FACE.cx + FACE.scale * mm;

/** The card and the ball in one colour, the card before the ball. */
function Things({ setup, nm }: { setup: Setup; nm: number }) {
  const ink = inkOf(nm);
  const ball = imageOf(setup, BALL_MM, BALL_HALF_MM, nm);
  const card = imageOf(setup, CARD_MM, CARD_HALF_MM, nm);
  const tall = (image: Image, mm: number) => (FACE.scale * mm * setup.away_mm) / (setup.away_mm + image.deep);
  const height = tall(card, FACE.card);
  const [x, width] = [fx(card.left), FACE.scale * (card.right - card.left)];
  const middle = fx(card.left) + width / 2;
  const [w, h] = [width * 0.26, height * 0.24];
  return (
    <g>
      <ellipse
        data-part="ball"
        cx={(fx(ball.left) + fx(ball.right)) / 2}
        cy={FACE.cy}
        rx={(FACE.scale * (ball.right - ball.left)) / 2}
        ry={tall(ball, BALL_HALF_MM)}
        fill={ink}
      />
      <rect data-part="card" x={x} y={FACE.cy - height / 2} width={width} height={height} rx={2} fill={ink} />
      <path
        d={`M${middle},${FACE.cy - h} L${middle + w},${FACE.cy} L${middle},${FACE.cy + h} L${middle - w},${FACE.cy} Z`}
        fill={DARK}
      />
    </g>
  );
}

/**
 * What the eye gets: the whole film as a dashed frame, the piece of it as a window, and through it the
 * card and the ball in the light's colour or colours; the straight beam as a dazzling spot where it meets
 * the eye; without light a grey film and nothing else.
 */
export function EyeView({ setup, shown }: { setup: Setup; shown: HologramFigures }) {
  const { t } = useTranslation();
  const low = setup.middle_mm - setup.piece_mm / 2;
  const top = FACE.cy - FACE.high / 2;
  const pane = { x: fx(low), y: top, width: FACE.scale * setup.piece_mm, height: FACE.high };
  return (
    <svg
      viewBox={`0 0 ${FACE.width} ${FACE.height}`}
      role="img"
      aria-label={t("experiments.hologram.view_eye")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="hologram-window">
          <rect {...pane} />
        </clipPath>
        <radialGradient id="hologram-glare">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.9} />
          <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect
        x={fx(-halfFilm)}
        y={top}
        width={FACE.scale * FILM_MM}
        height={FACE.high}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 5"
      />
      <rect {...pane} fill={setup.light === "off" ? FILM_GREY : DARK} data-part="window" />
      <g clipPath="url(#hologram-window)">
        <g style={{ isolation: "isolate" }}>
          {coloursOf(setup).map((nm) => (
            <g key={nm} style={{ mixBlendMode: "screen" }}>
              <Things setup={setup} nm={nm} />
            </g>
          ))}
        </g>
        {setup.light !== "off" && shown.glare && (
          <circle data-part="glare" cx={fx(shown.beam_mm)} cy={FACE.cy} r={46} fill="url(#hologram-glare)" />
        )}
      </g>
    </svg>
  );
}

/** The magnified stripes: ten thousandths of a millimetre across the drawing. */
const ZOOM = { width: 560, height: 96, um: 10, bars: 280, high: 62 };

/**
 * The film under a strong microscope, where the eye sees the card (or at the piece's edge nearest to it):
 * bright where much light fell on it when it was taken. A bar one micrometre long gives the size.
 */
export function StripesView({ setup, shown }: { setup: Setup; shown: HologramFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const half = setup.piece_mm / 2;
  const at = Math.min(Math.max(shown.card.at_mm, setup.middle_mm - half), setup.middle_mm + half);
  const lines = stripesPerMm(at, 0, CARD_MM, setup.beam_deg);
  const bar = ZOOM.width / ZOOM.bars;
  const perUm = ZOOM.width / ZOOM.um;
  return (
    <svg
      viewBox={`0 0 ${ZOOM.width} ${ZOOM.height}`}
      role="img"
      aria-label={t("experiments.hologram.view_stripes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: ZOOM.bars }, (_, i) => {
        const um = ((i + 0.5) / ZOOM.bars - 0.5) * ZOOM.um;
        const grey = Math.round(255 * Math.min(1, intensity(at + um / 1000, setup.beam_deg) / 2.25));
        return (
          <rect key={i} x={i * bar} y={0} width={bar + 0.5} height={ZOOM.high} fill={`rgb(${grey} ${grey} ${grey})`} />
        );
      })}
      <line x1={12} y1={80} x2={12 + perUm} y2={80} stroke="currentColor" strokeWidth={3} />
      <text x={20 + perUm} y={85} fontSize={16} className="fill-current">
        {`${formatNumber(1, 0, locale)} µm`}
      </text>
      <text x={ZOOM.width - 12} y={85} fontSize={16} textAnchor="end" className="fill-current">
        {t("experiments.hologram.trick.per_mm", { n: formatNumber(lines, 0, locale) })}
      </text>
    </svg>
  );
}

/** The trick's drawing: 4 units a millimetre across, 1.6 in depth, three patches of the film. */
const TRICK = { width: 560, height: 250, cx: 280, film: 190, across: 4, deep: 1.6, places: [-30, 0, 30], end: 214 };

/**
 * Three patches of the film, each with its own stripes, drawn far too large but in their true proportion:
 * the same beam falls on all three, and each sends it on along the line from the card's middle.
 */
export function TrickView({ beamDeg }: { beamDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { cx, film, across, deep, end } = TRICK;
  const card = film - deep * CARD_MM;
  const slope = Math.tan((beamDeg * Math.PI) / 180);
  const ink = inkOf(LASER_NM);
  const patch = 22;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.hologram.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        <marker
          id="hologram-trick-head"
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={5}
          markerHeight={5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
      </defs>
      <line x1={60} y1={film} x2={500} y2={film} stroke="currentColor" />
      {TRICK.places.map((mm) => {
        const x = cx + across * mm;
        const lines = stripesPerMm(mm, 0, CARD_MM, beamDeg);
        // Eight units from stripe to stripe at 1117 a millimetre.
        const gap = (8 * 1117) / lines;
        const count = Math.floor((2 * patch) / gap);
        const out = x + ((x - cx) * (end - film)) / (film - card);
        return (
          <g key={mm}>
            <line x1={cx} y1={card} x2={x} y2={film - 8} stroke={ink} strokeDasharray="5 4" />
            <line x1={x} y1={film + 8} x2={out} y2={end} stroke={ink} strokeWidth={2} />
            <line
              x1={x - across * 14 * slope}
              y1={film - 10 - deep * 14}
              x2={x - 4}
              y2={film - 10}
              stroke="currentColor"
              strokeWidth={1.5}
              markerEnd="url(#hologram-trick-head)"
            />
            <rect x={x - patch} y={film - 8} width={2 * patch} height={16} fill="var(--bg-surface-2)" />
            {Array.from({ length: count + 1 }, (_, i) => (
              <line
                key={i}
                x1={x + (i - count / 2) * gap}
                y1={film - 8}
                x2={x + (i - count / 2) * gap}
                y2={film + 8}
                stroke="currentColor"
                strokeWidth={2}
              />
            ))}
            <text x={out} y={end + 22} fontSize={14} textAnchor="middle" className="fill-current">
              {t("experiments.hologram.trick.per_mm", { n: formatNumber(lines, 0, locale) })}
            </text>
          </g>
        );
      })}
      <rect x={cx - across * CARD_HALF_MM} y={card - 4} width={2 * across * CARD_HALF_MM} height={8} fill={ink} />
      <text x={cx + across * CARD_HALF_MM + 10} y={card + 5} fontSize={14} className="fill-current">
        {t("experiments.hologram.play.card")}
      </text>
      <text x={24} y={film - 44} fontSize={14} className="fill-current">
        {t("experiments.hologram.play.lamps.laser")}
      </text>
    </svg>
  );
}
