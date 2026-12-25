/**
 * The drawings of the molecules' doorman: `DemonView` (the two boxes, the door and the notes), `AccountView` (what the sorting
 * is worth beside what the notes cost) and `CourseChart`. The page (`maxwelldemon-page.tsx`) holds the state and the play,
 * `maxwelldemon-sections.tsx` the text below it. Every number drawn is the port's (`simulate/maxwelldemon.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  course,
  DOOR,
  HALF_WIDTH,
  type DemonFigures,
  type Gas,
  type Keeper,
  type Molecule,
  type Setup,
} from "./simulate/maxwelldemon";
import { STAGE, VIEW_FRAME } from "./stage";

const COLD_HUE = 0;
const HOT_HUE = 2;

/** The boxes in the scene's units; `scale` is a box's height. */
const SCENE = { width: 560, height: 296, centre: 280, top: 40, scale: 216, title: 27, notes: 270, square: 9 };
/** As many notes as the port keeps. */
const NOTES = 40;

const sceneX = (x: number) => SCENE.centre + SCENE.scale * x;
const sceneY = (y: number) => SCENE.top + SCENE.scale * (1 - y);

/** A side: its frame, tinted the more the further it is from the start's temperature, and what the thermometer says. */
function Side({ side, kelvin, start }: { side: -1 | 1; kelvin: number | null; start: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = SCENE.scale * HALF_WIDTH;
  const x = side < 0 ? SCENE.centre - width : SCENE.centre;
  const off = kelvin === null ? 0 : kelvin / start - 1;
  return (
    <g>
      <rect
        x={x}
        y={SCENE.top}
        width={width}
        height={SCENE.scale}
        fill={hue(off > 0 ? HOT_HUE : COLD_HUE)}
        fillOpacity={Math.min(0.22, 0.22 * Math.abs(off))}
      />
      <text
        x={x + width / 2}
        y={SCENE.title}
        fontSize={18}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {t(`experiments.maxwelldemon.scene.${side < 0 ? "left" : "right"}`, {
          t: kelvin === null ? "–" : formatNumber(kelvin, 0, locale),
        })}
      </text>
    </g>
  );
}

/** The outer walls, the partition, and the door: shut, watched (broken) or open (nothing). */
function Walls({ door }: { door: "shut" | "watched" | "open" }) {
  const width = SCENE.scale * HALF_WIDTH;
  const [high, low] = [sceneY(0.5 + DOOR / 2), sceneY(0.5 - DOOR / 2)];
  return (
    <g stroke="currentColor" fill="none">
      <rect x={SCENE.centre - width} y={SCENE.top} width={2 * width} height={SCENE.scale} strokeWidth={2} />
      <path
        d={`M${SCENE.centre},${SCENE.top} V${high} M${SCENE.centre},${low} V${SCENE.top + SCENE.scale}`}
        strokeWidth={4}
      />
      {door !== "open" && (
        <line
          x1={SCENE.centre}
          y1={high + 2}
          x2={SCENE.centre}
          y2={low - 2}
          strokeWidth={door === "shut" ? 8 : 3}
          strokeDasharray={door === "shut" ? undefined : "4 5"}
        />
      )}
    </g>
  );
}

/** A fast molecule is a full dot, a slow one a ring: told apart without the colour too. */
function Dot({ molecule, threshold }: { molecule: Molecule; threshold: number }) {
  const hue = useChartHue();
  const at = { cx: sceneX(molecule.x), cy: sceneY(molecule.y) };
  if (molecule.energy > threshold) return <circle {...at} r={5.5} fill={hue(HOT_HUE)} />;
  return <circle {...at} r={4.5} fill="var(--bg-surface-2)" stroke={hue(COLD_HUE)} strokeWidth={2} />;
}

/** The last forty notes, full for let through, empty for turned away. */
function Notes({ notes }: { notes: readonly number[] }) {
  const width = 2 * SCENE.scale * HALF_WIDTH;
  const pitch = width / NOTES;
  return (
    <g stroke="currentColor">
      {notes.map((note, i) => (
        <rect
          key={i}
          x={SCENE.centre - width / 2 + i * pitch + (pitch - SCENE.square) / 2}
          y={SCENE.notes}
          width={SCENE.square}
          height={SCENE.square}
          fill={note === 1 ? "currentColor" : "none"}
        />
      ))}
    </g>
  );
}

/** The two boxes, sixty molecules, the door as it is kept, and the doorman's last notes. */
export function DemonView({
  gas,
  setup,
  now,
  keeper,
  held,
}: {
  gas: Gas;
  setup: Setup;
  now: DemonFigures;
  keeper: Keeper;
  held: boolean;
}) {
  const { t } = useTranslation();
  const watched = keeper === "demon" && now.astray > 0;
  const open = keeper === "open" || (keeper === "you" && held);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.maxwelldemon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Side side={-1} kelvin={now.left_k} start={setup.temperature_k} />
      <Side side={1} kelvin={now.right_k} start={setup.temperature_k} />
      <Walls door={open ? "open" : watched ? "watched" : "shut"} />
      {gas.molecules.map((molecule, i) => (
        <Dot key={i} molecule={molecule} threshold={setup.threshold} />
      ))}
      <Notes notes={gas.notes} />
    </svg>
  );
}

const BARS = { width: 560, height: 124, left: 20, right: 540, thick: 18 };
/** The bars' scale begins at so many notes, so that the first few do not fill it. */
const LEAST_NOTES = 50;

/** Two bars on one scale: the work the sorting could give, and the heat of wiping the notes. */
export function AccountView({ now }: { now: DemonFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(now.worth_zj, now.price_zj, LEAST_NOTES * now.bit_zj);
  const rows = [
    { key: "worth", value: now.worth_zj, y: 24, fill: hue(COLD_HUE) },
    { key: "price", value: now.price_zj, y: 80, fill: hue(HOT_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.maxwelldemon.view_account")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, value, y, fill }) => (
        <g key={key}>
          <text x={BARS.left} y={y} fontSize={17} className="fill-current">
            {t(`experiments.maxwelldemon.account.${key}`, { e: formatNumber(value, 0, locale) })}
          </text>
          <rect
            x={BARS.left}
            y={y + 8}
            width={((BARS.right - BARS.left) * value) / most}
            height={BARS.thick}
            fill={fill}
          />
          <line x1={BARS.left} y1={y + 6} x2={BARS.left} y2={y + 10 + BARS.thick} stroke="currentColor" />
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart, in its own units; it stands at the page's start. */
const CHART = { width: 320, height: 200, left: 42, right: 306, top: 24, base: 160, looks: 420, energy: 1200 };
const START: Setup = { threshold: 1, temperature_k: 300, seed: 2 };

const chartX = (looks: number) => CHART.left + (looks / CHART.looks) * (CHART.right - CHART.left);
const chartY = (zj: number) => CHART.base - (zj / CHART.energy) * (CHART.base - CHART.top);

/** A whole run of the demon: the worth levels off, the price climbs with every look. */
export function CourseChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.maxwelldemon.chart.${key}`);
  const rows = useMemo(() => course(START), []);
  const line = (pick: 1 | 2) =>
    rows.map((row) => `${chartX(row[0]).toFixed(1)},${chartY(row[pick]).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.maxwelldemon.view_course")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={9} className="fill-current">
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0, 400, 800, 1200].map((zj) => (
          <text key={zj} x={CHART.left - 5} y={chartY(zj) + 3} textAnchor="end">
            {formatNumber(zj, 0, locale)}
          </text>
        ))}
        {[0, 100, 200, 300, 400].map((looks) => (
          <g key={looks}>
            <line x1={chartX(looks)} y1={CHART.base} x2={chartX(looks)} y2={CHART.base + 4} stroke="currentColor" />
            <text x={chartX(looks)} y={CHART.base + 15} textAnchor="middle">
              {looks}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {c("energy")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("looks")}
        </text>
        <line x1={52} y1={33} x2={68} y2={33} stroke={hue(HOT_HUE)} strokeWidth={2} />
        <text x={73} y={36}>
          {c("price")}
        </text>
        <line x1={52} y1={46} x2={68} y2={46} stroke={hue(COLD_HUE)} strokeWidth={2} strokeDasharray="5 3" />
        <text x={73} y={49}>
          {c("worth")}
        </text>
      </g>
      <polyline points={line(2)} fill="none" stroke={hue(HOT_HUE)} strokeWidth={2} />
      <polyline points={line(1)} fill="none" stroke={hue(COLD_HUE)} strokeWidth={2} strokeDasharray="5 3" />
    </svg>
  );
}
