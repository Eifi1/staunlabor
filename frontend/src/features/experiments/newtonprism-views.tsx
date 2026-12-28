/**
 * The drawings of the page of white that is not a pure light: `SceneView`, `StripView` and `TurnChart`.
 *
 * Apart from `newtonprism-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `newtonprism-sections.tsx` the text below it, and this file the drawings. Every place and colour is the port's (`simulate/newtonprism.ts`).
 * In the scene the green ray's bends are true and the fan is drawn much wider than it is: 1.6° would be a line.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, onScreen } from "./simulate/colour";
import {
  APEX_DEG,
  BEAM_MM,
  boardMm,
  carriedMm,
  LIGHT_NM,
  MIDDLE_NM,
  turnedDeg,
  type PrismFigures,
  type Setup,
} from "./simulate/newtonprism";
import { laserColour } from "./simulate/slits";
import { STAGE, VIEW_FRAME } from "./stage";

/** A dark room in both themes, so that the colours show. */
const ROOM = { background: "#0f172a", color: "#e2e8f0" } as const;
const GLASS = { fill: "#7dd3fc", fillOpacity: 0.2, stroke: "#e0f2fe", strokeWidth: 1.5 } as const;
const WHITE = "#ffffff";

const spectral = (nm: number) => css(onScreen(laserColour(nm)));
/** `count` + 1 wavelengths from the first to the last. */
const between = ([from, to]: readonly [number, number], count: number) =>
  Array.from({ length: count + 1 }, (_, k) => from + ((to - from) * k) / count);
const FAN = between(LIGHT_NM, 30).map((nm) => ({ nm, at: boardMm(nm), colour: spectral(nm) }));

type Point = readonly [number, number];
const list = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** So far from a point under an angle, degrees, counted from the right and upwards. */
const from = ([x, y]: Point, degrees: number, far: number): Point => [
  x + far * Math.cos((degrees * Math.PI) / 180),
  y - far * Math.sin((degrees * Math.PI) / 180),
];

/** A prism's tip and its two other corners, the left one first. */
const corners = (middle: Point, tipDeg: number, side: number): [Point, Point, Point] => {
  const far = side / Math.sqrt(3);
  return [from(middle, tipDeg, far), from(middle, tipDeg + 120, far), from(middle, tipDeg - 120, far)];
};

/** Where the ray from `at` under an angle meets the line through two points. */
function meets(at: Point, degrees: number, [ax, ay]: Point, [bx, by]: Point): Point {
  const [dx, dy] = [Math.cos((degrees * Math.PI) / 180), -Math.sin((degrees * Math.PI) / 180)];
  const far = ((ax - at[0]) * (by - ay) - (ay - at[1]) * (bx - ax)) / (dx * (by - ay) - dy * (bx - ax));
  return [at[0] + far * dx, at[1] + far * dy];
}

/** The scene's places, px; `perMm` for the light on the board and on the wall alike. */
const SCENE = { width: 360, height: 262, axis: 78, board: 140, perMm: 0.8, paper: 322 } as const;
const BEND = turnedDeg(MIDDLE_NM);
const FIRST = { middle: [50, SCENE.axis + 6] as Point, side: 54 };
const FIRST_CORNERS = corners(FIRST.middle, 90 + BEND / 2, FIRST.side);
const ENTERS = from(FIRST.middle, 180 + BEND / 2, FIRST.side / 3);
const LEAVES = from(FIRST.middle, BEND / 2, FIRST.side / 3);
const SECOND = corners([SCENE.board + 58, SCENE.axis + 23], 90 - BEND / 2, 90);
/** The green's place on the wall, which stands across its way. */
const WALL: Point = [304, SCENE.axis + 79];
const onBoard = (mm: number) => LEAVES[1] + SCENE.perMm * mm;
const onWall = (mm: number) => from(WALL, -90 - BEND, SCENE.perMm * mm);

/** The way of a colour from the slit through the second prism to the wall, given where it leaves the slit, mm. */
function wayOn(nm: number, mm: number): Point[] {
  const [tip, left, right] = SECOND;
  const slit: Point = [SCENE.board, onBoard(mm)];
  const enters = meets(slit, 0, tip, left);
  return [slit, enters, meets(enters, -BEND / 2, tip, right), onWall(mm + carriedMm(nm))];
}

/** The slit's or the stick's two edges on the board, mm. */
function edges(setup: Setup): [number, number] {
  const middle = boardMm(setup.nm);
  return [middle - setup.width_mm / 2, middle + setup.width_mm / 2];
}
/** The stick stands so far before the lens; there the fan is this much narrower than on it. */
const STICK_X = SCENE.board - 12;
const NARROWER = (STICK_X - LEAVES[0]) / (SCENE.board - LEAVES[0]);
const atStick = (mm: number) => LEAVES[1] + NARROWER * SCENE.perMm * mm;
/** What the stick stops, if there is one. */
const stopped = (setup: Setup, mm: number) =>
  setup.arrangement === "without" && Math.abs(mm - boardMm(setup.nm)) <= setup.width_mm / 2;
const kept = (mm: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, mm));

/** The board, whole or with its slit, and the wall behind the second prism: what falls on both. */
function SlitAndWall({ setup, shown }: { setup: Setup; shown: PrismFigures }) {
  const gap = edges(setup);
  const [top, foot] = gap.map(onBoard);
  const middle = (top + foot) / 2;
  const half = Math.max(1.2, (foot - top) / 2);
  return (
    <>
      <polygon points={list(SECOND)} {...GLASS} />
      <polyline points={list([onWall(-62), onWall(124)])} stroke="currentColor" strokeWidth={3} />
      {between(shown.band_nm, 12).map((nm) => {
        const way = wayOn(nm, kept(boardMm(nm), gap));
        const lands = way[way.length - 1];
        return (
          <g key={nm} stroke={spectral(nm)} fill="none">
            <polyline points={list(way)} strokeWidth={1.4} />
            <circle cx={lands[0]} cy={lands[1]} r={2} fill={spectral(nm)} />
          </g>
        );
      })}
      <g stroke="currentColor" strokeWidth={4}>
        <line x1={SCENE.board} x2={SCENE.board} y1={SCENE.axis - 46} y2={middle - half} />
        <line x1={SCENE.board} x2={SCENE.board} y1={middle + half} y2={SCENE.axis + 62} />
      </g>
    </>
  );
}

/** The lens and the paper where all colours meet; the stick takes some of them out before the lens. */
function LensAndPaper({ setup, shown }: { setup: Setup; shown: PrismFigures }) {
  const taken = setup.arrangement === "without";
  const middle = atStick(boardMm(setup.nm));
  const half = Math.max(1.2, (NARROWER * SCENE.perMm * setup.width_mm) / 2);
  const spot: Point = [SCENE.paper, LEAVES[1]];
  return (
    <>
      {FAN.filter(({ at }) => !stopped(setup, at)).map(({ nm, at, colour }) => (
        <polyline
          key={nm}
          points={list([[SCENE.board, onBoard(at)], spot])}
          stroke={colour}
          strokeWidth={1.4}
          fill="none"
        />
      ))}
      <ellipse cx={SCENE.board} cy={onBoard(9)} rx={6} ry={42} {...GLASS} />
      <line x1={spot[0]} x2={spot[0]} y1={spot[1] - 42} y2={spot[1] + 42} stroke="currentColor" strokeWidth={3} />
      <circle cx={spot[0]} cy={spot[1]} r={4} fill={css(taken ? shown.rest_rgb : [1, 1, 1])} />
      {taken && (
        <line x1={STICK_X} x2={STICK_X} y1={middle - half} y2={middle + half} stroke="currentColor" strokeWidth={6} />
      )}
    </>
  );
}

/** The white beam, the prism that fans it out, and what stands behind it; in the corner the colour of what comes to its end. */
export function SceneView({ setup, shown }: { setup: Setup; shown: PrismFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.newtonprism.scene.${key}`);
  const { arrangement } = setup;
  const ends = arrangement === "again" ? shown.band_rgb : shown.rest_rgb;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.newtonprism.view_scene.${arrangement}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={ROOM}
    >
      <polygon points={list(FIRST_CORNERS)} {...GLASS} />
      <polyline
        points={list([from(ENTERS, 180 + BEND, 60), ENTERS, LEAVES])}
        stroke={WHITE}
        strokeWidth={3}
        fill="none"
      />
      {FAN.map(({ nm, at, colour }) => (
        <line
          key={nm}
          x1={LEAVES[0]}
          y1={LEAVES[1]}
          x2={stopped(setup, at) ? STICK_X : SCENE.board}
          y2={stopped(setup, at) ? atStick(at) : onBoard(at)}
          stroke={colour}
          strokeWidth={1.4}
        />
      ))}
      {arrangement === "fan" && (
        <>
          <line
            x1={SCENE.board + 3}
            x2={SCENE.board + 3}
            y1={SCENE.axis - 46}
            y2={SCENE.axis + 62}
            stroke="currentColor"
            strokeWidth={4}
          />
          <g fontSize={14} fill="currentColor">
            <text x={SCENE.board + 14} y={onBoard(boardMm(LIGHT_NM[1])) + 1}>
              {w("red")}
            </text>
            <text x={SCENE.board + 14} y={onBoard(boardMm(LIGHT_NM[0])) + 8}>
              {w("violet")}
            </text>
          </g>
        </>
      )}
      {arrangement === "again" && <SlitAndWall setup={setup} shown={shown} />}
      {(arrangement === "joined" || arrangement === "without") && <LensAndPaper setup={setup} shown={shown} />}
      {arrangement !== "fan" && (
        <>
          <circle
            data-testid="end-colour"
            cx={70}
            cy={198}
            r={26}
            fill={css(arrangement === "joined" ? [1, 1, 1] : ends)}
            stroke="currentColor"
          />
          <text x={70} y={246} fontSize={13} textAnchor="middle" fill="currentColor">
            {w(arrangement === "again" ? "on_wall" : "on_paper")}
          </text>
        </>
      )}
    </svg>
  );
}

const STRIP = { width: 360, middle: 180, perMm: 2.4, high: 26, first: 32, second: 110 } as const;

/** Light laid out along a line, violet at the right: each colour from and to, mm. */
function Strip({
  parts,
  middle,
  top,
}: {
  parts: { nm: number; low: number; high: number }[];
  middle: number;
  top: number;
}) {
  return (
    <>
      {parts.map(({ nm, low, high }) => (
        <rect
          key={nm}
          x={STRIP.middle + STRIP.perMm * (low - middle)}
          y={top}
          width={Math.max(0.6, STRIP.perMm * (high - low))}
          height={STRIP.high}
          fill={spectral(nm)}
        />
      ))}
    </>
  );
}

const HALF_BEAM = BEAM_MM / 2;
const FULL = between(LIGHT_NM, 150).map((nm) => ({ nm, low: boardMm(nm) - HALF_BEAM, high: boardMm(nm) + HALF_BEAM }));
const FULL_MIDDLE = (FULL[0].high + FULL[FULL.length - 1].low) / 2;

function Row({ text, y, children }: { text: string; y: number; children: ReactNode }) {
  return (
    <>
      <text x={STRIP.middle} y={y - 9} fontSize={13} textAnchor="middle" fill="currentColor">
        {text}
      </text>
      {children}
    </>
  );
}

/** Seen from the front, one scale for both: the fan on the board, and what the last screen shows. */
export function StripView({ setup, shown }: { setup: Setup; shown: PrismFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, mm: number) => t(`experiments.newtonprism.strip.${key}`, { mm: formatNumber(mm, 0, locale) });
  const { arrangement } = setup;
  const cut = arrangement === "again" || arrangement === "without" ? edges(setup) : null;
  const landed = between(shown.band_nm, 80).map((nm) => {
    const at = boardMm(nm);
    const [low, high] = cut ?? [at, at];
    return {
      nm,
      low: Math.max(at - HALF_BEAM, low) + carriedMm(nm),
      high: Math.min(at + HALF_BEAM, high) + carriedMm(nm),
    };
  });
  const last = STRIP.perMm * shown.shown_mm;
  const ghost = STRIP.perMm * shown.fan_mm;
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${arrangement === "fan" ? 74 : 152}`}
      role="img"
      aria-label={t(`experiments.newtonprism.${arrangement === "fan" ? "view_strip_fan" : "view_strip"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={ROOM}
    >
      <Row text={w("board", shown.fan_mm)} y={STRIP.first}>
        <Strip parts={FULL} middle={FULL_MIDDLE} top={STRIP.first} />
        {cut && (
          <rect
            x={STRIP.middle + STRIP.perMm * (cut[0] - FULL_MIDDLE)}
            y={STRIP.first - 4}
            width={STRIP.perMm * setup.width_mm}
            height={STRIP.high + 8}
            fill={arrangement === "without" ? ROOM.background : "none"}
            stroke={WHITE}
            strokeWidth={1.5}
          />
        )}
      </Row>
      {arrangement !== "fan" && (
        <Row text={w(arrangement === "again" ? "wall" : "paper", shown.shown_mm)} y={STRIP.second}>
          {arrangement === "again" ? (
            <>
              <Strip parts={landed} middle={(landed[0].high + landed[landed.length - 1].low) / 2} top={STRIP.second} />
              {last < ghost && (
                <rect
                  x={STRIP.middle - ghost / 2}
                  y={STRIP.second}
                  width={ghost}
                  height={STRIP.high}
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="4 4"
                />
              )}
            </>
          ) : (
            <rect
              x={STRIP.middle - last / 2}
              y={STRIP.second}
              width={last}
              height={STRIP.high}
              fill={css(arrangement === "without" ? shown.rest_rgb : [1, 1, 1])}
            />
          )}
        </Row>
      )}
    </svg>
  );
}

const CHART = { width: 360, height: 236, left: 50, right: 340, top: 40, foot: 184 } as const;
/** The chart's lowest and highest turn, degrees. */
const TURNS = [38, 40] as const;
const across = (nm: number) =>
  CHART.left + ((CHART.right - CHART.left) * (nm - LIGHT_NM[0])) / (LIGHT_NM[1] - LIGHT_NM[0]);
const upTo = (degrees: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (degrees - TURNS[0])) / (TURNS[1] - TURNS[0]);
const CURVE = between(LIGHT_NM, 60).map((nm): Point => [across(nm), upTo(turnedDeg(nm))]);

/** The angle a prism turns each colour by; shaded what the slit lets through or the stick takes out. */
export function TurnChart({ setup, shown }: { setup: Setup; shown: PrismFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const picks = setup.arrangement === "again" || setup.arrangement === "without";
  const [low, high] = shown.band_nm.map(across);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.newtonprism.view_turn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {picks && (
        <rect
          x={low}
          y={CHART.top}
          width={high - low}
          height={CHART.foot - CHART.top}
          fill="currentColor"
          fillOpacity={0.15}
        />
      )}
      <g fontSize={13} className="fill-current">
        <text x={12} y={20}>
          {t("experiments.newtonprism.turn.up", { apex: formatNumber(APEX_DEG, 0, locale) })}
        </text>
        {[38, 39, 40].map((degrees) => (
          <g key={degrees}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={upTo(degrees)}
              y2={upTo(degrees)}
              stroke="currentColor"
              strokeOpacity={degrees === TURNS[0] ? 1 : 0.2}
            />
            <text x={CHART.left - 7} y={upTo(degrees) + 4} textAnchor="end">
              {`${degrees}°`}
            </text>
          </g>
        ))}
        {[400, 500, 600, 700].map((nm) => (
          <text key={nm} x={across(nm)} y={CHART.foot + 19} textAnchor="middle">
            {nm}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 10} textAnchor="middle">
          {t("experiments.newtonprism.turn.axis")}
        </text>
      </g>
      {CURVE.slice(1).map((end, k) => (
        <polyline
          key={end[0]}
          points={list([CURVE[k], end])}
          stroke={spectral(LIGHT_NM[0] + ((LIGHT_NM[1] - LIGHT_NM[0]) * (k + 0.5)) / 60)}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      {picks && (
        <circle
          cx={across(setup.nm)}
          cy={upTo(shown.turned_deg)}
          r={6}
          fill={spectral(setup.nm)}
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
