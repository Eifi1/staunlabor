/**
 * The drawings of the page of the pendulum that always takes the same time: `SceneView`, `RateChart`, `PullView`.
 *
 * Apart from `cycloidpendulum-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `cycloidpendulum-sections.tsx` the text below it. Every line drawn is the port's
 * (`simulate/cycloidpendulum.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { angleDeg, place, rateSDay, WIDE_DEG, type Setup } from "./simulate/cycloidpendulum";
import { STAGE, VIEW_FRAME } from "./stage";

const WIDE_HUE = 4;
const NARROW_HUE = 2;

/** The scene: the point both strings hang from, the drawn length of a string, the lines of words. */
const SCENE = { width: 640, height: 396, cx: 320, cy: 40, string: 290, bob: 12, foot: 384 };
/** The cheeks are drawn as far as a string at this angle would lie on them, a little beyond the widest swing. */
const CHEEK_DEG = 75;

/** `count` + 1 angles from one to the other. */
const between = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

/** The way from a length in metres to the scene. */
function scaleOf(setup: Setup) {
  const per = SCENE.string / setup.length_m;
  return (x: number, y: number) => `${(SCENE.cx + x * per).toFixed(1)},${(SCENE.cy + y * per).toFixed(1)}`;
}

/** Both cheeks: the curve the string lies against, filled up to the beam. */
function Cheeks({ setup }: { setup: Setup }) {
  const at = scaleOf(setup);
  return [-1, 1].map((side) => {
    const curve = between(0, side * CHEEK_DEG, 24).map((angle) => place(setup, angle));
    const end = curve[curve.length - 1];
    const points = [...curve.map((p) => at(p.touch_x, p.touch_y)), at(end.touch_x, 0)].join(" ");
    return (
      <polygon
        key={side}
        points={points}
        className="fill-current"
        fillOpacity={0.22}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
    );
  });
}

/** One pendulum: its string along the cheek and straight on, and its bob. */
function Pendulum({ setup, angle, colour, bob }: { setup: Setup; angle: number; colour: string; bob: number }) {
  const at = scaleOf(setup);
  const now = place(setup, angle);
  const along = between(0, angle, 16).map((a) => place(setup, a));
  const points = [...along.map((p) => at(p.touch_x, p.touch_y)), at(now.bob_x, now.bob_y)].join(" ");
  const [x, y] = at(now.bob_x, now.bob_y).split(",");
  return (
    <g>
      <polyline points={points} fill="none" stroke={colour} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={x} cy={y} r={bob} fill={colour} />
    </g>
  );
}

/** A path from one side to the other, dashed. */
function Path({ setup, deg, heavy }: { setup: Setup; deg: number; heavy: boolean }) {
  const at = scaleOf(setup);
  const points = between(-deg, deg, 60).map((angle) => {
    const p = place(setup, angle);
    return at(p.bob_x, p.bob_y);
  });
  return (
    <polyline
      points={points.join(" ")}
      fill="none"
      stroke="currentColor"
      strokeOpacity={heavy ? 0.75 : 0.45}
      strokeWidth={heavy ? 2.5 : 1.2}
      strokeDasharray={heavy ? "9 6" : "3 5"}
    />
  );
}

/** Both pendulums at one point, `seconds` after they were let go together, with the cheeks as they are set. */
export function SceneView({ setup, seconds }: { setup: Setup; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, cx, cy, foot, bob } = SCENE;
  const names = [
    { key: "wide", deg: setup.wide_deg, hue: WIDE_HUE, x: width * 0.25 },
    { key: "narrow", deg: setup.narrow_deg, hue: NARROW_HUE, x: width * 0.75 },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.cycloidpendulum.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Path setup={{ ...setup, cheeks: 0 }} deg={setup.wide_deg} heavy={false} />
      <Path setup={setup} deg={setup.wide_deg} heavy />
      {setup.cheeks > 0 && <Cheeks setup={setup} />}
      <line x1={cx - 250} y1={cy} x2={cx + 250} y2={cy} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <Pendulum setup={setup} angle={angleDeg(setup, setup.wide_deg, seconds)} colour={hue(WIDE_HUE)} bob={bob} />
      <Pendulum
        setup={setup}
        angle={angleDeg(setup, setup.narrow_deg, seconds)}
        colour={hue(NARROW_HUE)}
        bob={bob * 0.75}
      />
      {names.map((name) => (
        <g key={name.key}>
          <circle cx={name.x - 62} cy={foot - 7} r={8} fill={hue(name.hue)} />
          <text x={name.x - 46} y={foot} fontSize={20} className="fill-current">
            {`${t(`experiments.cycloidpendulum.names.${name.key}`)}, ${formatNumber(name.deg, 0, locale)}°`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The clock's chart: its frame, the minutes a day at its top and foot, the levels named and the angles named. */
const RATE = { width: 340, height: 210, left: 40, right: 326, top: 28, base: 170, most: 45, least: -140 };
const LEVELS = [0, -60, -120];
const DEGREES = [0, 20, 40, 60];

/** What a clock gains a day over the swing: on a free string, with the cheeks as they are set, and both pendulums. */
export function RateChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, most, least } = RATE;
  const word = (key: string) => t(`experiments.cycloidpendulum.rate.${key}`);
  const x = (deg: number) => left + (deg / WIDE_DEG[1]) * (right - left);
  const y = (minutes: number) => top + ((most - minutes) / (most - least)) * (base - top);
  const minutes = (cheeks: number, deg: number) => rateSDay({ ...setup, cheeks }, deg) / 60;
  const line = (cheeks: number) =>
    between(1, WIDE_DEG[1], 46)
      .map((deg) => `${x(deg).toFixed(1)},${y(minutes(cheeks, deg)).toFixed(1)}`)
      .join(" ");
  const legend = [
    { key: "free", dash: "4 3", colour: "currentColor", at: base - 44 },
    { key: "yours", dash: undefined, colour: hue(1), at: base - 29 },
  ];
  return (
    <svg
      viewBox={`0 0 ${RATE.width} ${RATE.height}`}
      role="img"
      aria-label={t("experiments.cycloidpendulum.view_rate")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {LEVELS.map((level) => (
        <g key={level}>
          <line x1={left} y1={y(level)} x2={right} y2={y(level)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={left - 6} y={y(level) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(level, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={line(setup.cheeks)} fill="none" stroke={hue(1)} strokeWidth={2.5} />
      <polyline points={line(0)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="4 3" />
      {(
        [
          [setup.wide_deg, WIDE_HUE],
          [setup.narrow_deg, NARROW_HUE],
        ] as const
      ).map(([deg, colour]) => (
        <circle key={colour} cx={x(deg)} cy={y(minutes(setup.cheeks, deg))} r={4.5} fill={hue(colour)} />
      ))}
      {legend.map((entry) => (
        <g key={entry.key}>
          <line
            x1={left + 8}
            y1={entry.at - 3}
            x2={left + 26}
            y2={entry.at - 3}
            stroke={entry.colour}
            strokeWidth={2}
            strokeDasharray={entry.dash}
          />
          <text x={left + 31} y={entry.at} fontSize={9} className="fill-current">
            {word(entry.key)}
          </text>
        </g>
      ))}
      {DEGREES.map((deg) => (
        <text key={deg} x={x(deg)} y={base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text x={6} y={14} fontSize={9} className="fill-current">
        {word("up")}
      </text>
      <text x={right} y={RATE.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {word("along")}
      </text>
    </svg>
  );
}

/** The trick's chart: its frame, and the longest way and strongest pull it holds, in strings and in weights. */
const PULL = { width: 340, height: 200, left: 24, right: 326, top: 28, base: 172, way: 1.3, pull: 1.05 };

/** The pull back along the path over the way from the middle, up to 70 degrees: bent on a free string, straight between
 *  Huygens' cheeks. */
export function PullView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base } = PULL;
  const word = (key: string) => t(`experiments.cycloidpendulum.pull.${key}`);
  const at = (way: number, pull: number) =>
    `${(left + (way / PULL.way) * (right - left)).toFixed(1)},${(base - (pull / PULL.pull) * (base - top)).toFixed(1)}`;
  const angles = between(0, (WIDE_DEG[1] * Math.PI) / 180, 40);
  return (
    <svg
      viewBox={`0 0 ${PULL.width} ${PULL.height}`}
      role="img"
      aria-label={t("experiments.cycloidpendulum.view_pull")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <polyline
        points={angles.map((a) => at(a, Math.sin(a))).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline
        points={angles.map((a) => at(Math.sin(a), Math.sin(a))).join(" ")}
        fill="none"
        stroke={hue(1)}
        strokeWidth={3}
      />
      <text x={176} y={66} fontSize={11} textAnchor="end" className="fill-current">
        {word("cheeks")}
      </text>
      <text x={right - 4} y={112} fontSize={11} textAnchor="end" className="fill-current">
        {word("free")}
      </text>
      <text x={6} y={14} fontSize={10} className="fill-current">
        {word("up")}
      </text>
      <text x={right} y={PULL.height - 9} fontSize={10} textAnchor="end" className="fill-current">
        {word("along")}
      </text>
    </svg>
  );
}
