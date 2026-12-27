/**
 * The drawings of the page "The picture that keeps looking": `FacesView` (the portrait and the head of clay as the visitor
 * sees them), `RoomView` (both from above, their gazes and the visitor) and `GazeChart` (where each seems to look, over the
 * visitor's place).
 *
 * Apart from `followinggaze-page.tsx` from the first line (the size limits, Marcel, 2026-12-11); the face itself is
 * `followinggaze-face.tsx`. The wall and its words keep their colours in light and dark, as a painted face does.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { Shapes } from "./followinggaze-face";
import {
  ANGLE_DEG,
  CONE_DEG,
  figures,
  project,
  type GazeFigures,
  type Place,
  type Visit,
} from "./simulate/followinggaze";
import { STAGE, VIEW_FRAME } from "./stage";

const ROOM = {
  wall: "#4d5661",
  floor: "#3a424c",
  frame: "#c9a24b",
  canvas: "#b9c4b4",
  words: "#ffffff",
  gaze: "#ffd27a",
};

const PICTURE_HUE = 1;
const HEAD_HUE = 3;

const WIDTH = 420;
/** The middles of the two halves: the picture's and the head's. */
const HALF = { picture: 105, head: 315 } as const;

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {children}
    </svg>
  );
}

/** The canvas in its frame, millimetres from the middle between the eyes: to either side, up and down. */
const CANVAS = { side: 118, up: 112, down: 152, rim: 10 } as const;
const FACES = { height: 288, eyes: 128, scale: 0.64, names: 19, words: 276 } as const;

function rectangle(rim: number): Place[] {
  const { side, up, down } = CANVAS;
  return [
    [-side - rim, up + rim, 0],
    [side + rim, up + rim, 0],
    [side + rim, -down - rim, 0],
    [-side - rim, -down - rim, 0],
  ];
}

/** Whether a gaze is felt as meeting the visitor's eye, or how far past it goes, in the drawing's few words. */
function useWhere() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (deg: number) =>
    Math.abs(deg) <= CONE_DEG
      ? t("experiments.followinggaze.view.meets")
      : t("experiments.followinggaze.view.past", { deg: formatNumber(Math.abs(deg), 1, locale) });
}

/** What the visitor sees: on the left the portrait, squeezed, on the right the head of clay, turned. */
export function FacesView({ visit, shown }: { visit: Visit; shown: GazeFigures }) {
  const { t } = useTranslation();
  const where = useWhere();
  const v = (key: string) => t(`experiments.followinggaze.view.${key}`);
  const { height, eyes, scale, names, words } = FACES;
  const path = (rim: number) =>
    `M${rectangle(rim)
      .map((corner) => project(corner, visit))
      .map(([across, up]) => `${(HALF.picture + scale * across).toFixed(2)},${(eyes - scale * up).toFixed(2)}`)
      .join("L")}Z`;
  return (
    <Frame label={v("faces")} height={height}>
      <rect width={WIDTH} height={height} fill={ROOM.wall} />
      <path data-testid="frame" d={path(CANVAS.rim)} fill={ROOM.frame} />
      <path d={path(0)} fill={ROOM.canvas} />
      <Shapes visit={visit} solid={false} x={HALF.picture} y={eyes} scale={scale} />
      <Shapes visit={visit} solid x={HALF.head} y={eyes} scale={scale} />
      <g fill={ROOM.words} fontSize={14} textAnchor="middle">
        <text x={HALF.picture} y={names}>
          {v("picture")}
        </text>
        <text x={HALF.head} y={names}>
          {v("head")}
        </text>
        <text x={HALF.picture} y={words}>
          {where(shown.picture_deg)}
        </text>
        <text x={HALF.head} y={words}>
          {where(shown.head_deg)}
        </text>
      </g>
    </Frame>
  );
}

const PLAN = { height: 172, wall: 44, away: 100, long: 104, names: 17, visitor: 7 } as const;

/** Both from above: the wall at the top, the gaze as a wedge as wide as it is felt to meet one, and the visitor. */
export function RoomView({ visit, shown }: { visit: Visit; shown: GazeFigures }) {
  const { t } = useTranslation();
  const v = (key: string) => t(`experiments.followinggaze.view.${key}`);
  const { height, wall, away, long, names, visitor } = PLAN;
  /** A place so many degrees round from straight out of the wall. */
  const at = (x: number, deg: number, far: number) => {
    const turn = (deg * Math.PI) / 180;
    return [x + far * Math.sin(turn), wall + far * Math.cos(turn)] as const;
  };
  const sides = [
    { key: "picture", x: HALF.picture, deg: shown.picture_deg },
    { key: "head", x: HALF.head, deg: shown.head_deg },
  ] as const;
  return (
    <Frame label={v("room")} height={height}>
      <rect width={WIDTH} height={height} fill={ROOM.floor} />
      <rect width={WIDTH} height={wall} fill={ROOM.wall} />
      {sides.map(({ key, x, deg }) => {
        const gaze = visit.angle_deg + deg;
        const ends = [at(x, gaze - CONE_DEG, long), at(x, gaze + CONE_DEG, long)];
        const [px, py] = at(x, visit.angle_deg, away);
        const meets = Math.abs(deg) <= CONE_DEG;
        return (
          <g key={key} data-testid={`gaze-${key}`}>
            <path
              d={`M${x},${wall} L${ends.map((end) => end.map((n) => n.toFixed(2)).join(",")).join(" L")} Z`}
              fill={ROOM.gaze}
              fillOpacity={meets ? 0.75 : 0.35}
            />
            {key === "picture" ? (
              <rect x={x - 22} y={wall - 4} width={44} height={6} fill={ROOM.frame} />
            ) : (
              <path d={`M${x - 11},${wall - 9} a11,11 0 1 1 22,0 L${x},${wall + 4} Z`} fill="#b98a6d" />
            )}
            <circle cx={px} cy={py} r={visitor} fill={ROOM.words} stroke={ROOM.floor} strokeWidth={1.5} />
            <text x={x} y={names} fill={ROOM.words} fontSize={14} textAnchor="middle">
              {v(key)}
            </text>
          </g>
        );
      })}
    </Frame>
  );
}

const CHART_STEP_DEG = 2;

/** Where each seems to look, over the visitor's place; between the two dashed lines one feels looked at. */
export function GazeChart({ visit }: { visit: Visit }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.followinggaze.chart.${key}`);
  const whole = (v: number) => formatNumber(v, 0, locale);
  const [from, to] = ANGLE_DEG;
  const rows = Array.from({ length: (to - from) / CHART_STEP_DEG + 1 }, (_, k) => {
    const angle = from + k * CHART_STEP_DEG;
    const { picture_deg, head_deg } = figures({ ...visit, angle_deg: angle });
    return { angle, picture: picture_deg, head: head_deg };
  });
  const series = [
    { key: "picture", label: c("picture"), color: hue(PICTURE_HUE) },
    { key: "head", label: c("head"), color: hue(HEAD_HUE) },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[{ id: "y", title: c("gaze"), format: whole }]}
        x={{ key: "angle", title: c("angle"), format: whole }}
        references={[
          { key: "high", axis: "y", value: CONE_DEG },
          { key: "low", axis: "y", value: -CONE_DEG },
          { key: "here", axis: "x", value: visit.angle_deg },
        ]}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
