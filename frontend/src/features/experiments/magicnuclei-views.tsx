/**
 * The drawings of the page on the numbers that nuclei like: `LadderView`, `StepChart`, `TrickView`.
 *
 * The page (`magicnuclei-page.tsx`) holds the state and the play, `magicnuclei-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/magicnuclei.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  closings,
  dropLastMev,
  fewest,
  gaps,
  lastMev,
  levels,
  MAGIC,
  most,
  STRONGEST,
  type ElementName,
  type Level,
  type Setup,
} from "./simulate/magicnuclei";
import { STAGE, VIEW_FRAME } from "./stage";

/** The spin along the orbit and against it, the neutron looked at and the next one keep a colour each on the page. */
const ALONG_HUE = 0;
const AGAINST_HUE = 1;
const LAST_HUE = 2;
const DROP_HUE = 6;

/** The places by their energy: a column for each orbit, 0 to 7, the gaps' numbers at the right. */
const LADDER = { width: 400, height: 340, left: 14, column: 40, right: 334, top: 48, base: 300 };
/** The energies drawn, ħω: from below the lowest level to over the last one the page fills. */
const ENERGY = { low: 1.2, high: 7.75 };
const BAR = { width: 17, height: 5 };
const ORBITS = [0, 1, 2, 3, 4, 5, 6, 7];

const heightOf = (energy: number) =>
  LADDER.base - ((energy - ENERGY.low) / (ENERGY.high - ENERGY.low)) * (LADDER.base - LADDER.top);

/** Every big gap of a ladder: its number and the levels under and over it. */
function openings(ladder: readonly Level[]) {
  const big = closings(ladder);
  return gaps(ladder).flatMap(([count], k) =>
    big.includes(count) ? [{ count, under: ladder[k].energy, over: ladder[k + 1].energy }] : [],
  );
}

/** How many neutrons sit in every level, filled from below, and which level takes the next one. */
function filling(ladder: readonly Level[], neutrons: number) {
  let left = neutrons;
  const taken = ladder.map((level) => {
    const here = Math.min(left, level.places);
    left -= here;
    return here;
  });
  return { taken, next: taken.findIndex((here, k) => here < ladder[k].places) };
}

/** A level as a bar in its orbit's column, the spin along the orbit at the left, against it at the right. */
function LevelBar({ level, taken, next }: { level: Level; taken: number; next: boolean }) {
  const hue = useChartHue();
  const colour = hue(level.along ? ALONG_HUE : AGAINST_HUE);
  const x = LADDER.left + LADDER.column * level.orbit + (level.along ? 2 : 21);
  const y = heightOf(level.energy) - BAR.height / 2;
  return (
    <g>
      <rect x={x} y={y.toFixed(1)} width={BAR.width} height={BAR.height} fill={colour} fillOpacity={0.25} />
      <rect
        x={x}
        y={y.toFixed(1)}
        width={((BAR.width * taken) / level.places).toFixed(1)}
        height={BAR.height}
        fill={colour}
      />
      {next && (
        <rect
          x={x - 1.5}
          y={(y - 1.5).toFixed(1)}
          width={BAR.width + 3}
          height={BAR.height + 3}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      )}
    </g>
  );
}

/** Which bars are which, over the drawing. */
function LadderHead({ name }: { name: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.magicnuclei.scene.${key}`);
  return (
    <g fontSize={12} className="fill-current">
      <text x={12} y={16} fontSize={13} fontWeight={700}>
        {name}
      </text>
      <rect x={12} y={27} width={BAR.width} height={BAR.height} fill={hue(ALONG_HUE)} />
      <text x={33} y={34}>
        {s("along")}
      </text>
      <rect x={172} y={27} width={BAR.width} height={BAR.height} fill={hue(AGAINST_HUE)} />
      <text x={193} y={34}>
        {s("against")}
      </text>
      <text x={LADDER.width - 8} y={16} textAnchor="end">
        {s("full_at")}
      </text>
    </g>
  );
}

/**
 * The model's places for neutrons: every level a bar as high as its energy, filled as far as it is taken. Where the next
 * level lies far above, a band runs across with the number of neutrons up to there: a magic one with a tick, one that
 * nature does not know with a cross.
 */
export function LadderView({ setup, name }: { setup: Setup; name: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const ladder = levels(setup.coupling, setup.well);
  const { taken, next } = filling(ladder, setup.neutrons);
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.magicnuclei.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <LadderHead name={name} />
      {openings(ladder).map(({ count, under, over }) => {
        const [high, low] = [heightOf(over) + BAR.height / 2, heightOf(under) - BAR.height / 2];
        const real = MAGIC.includes(count);
        return (
          <g key={count} className="fill-current">
            <rect
              x={LADDER.left - 6}
              y={high.toFixed(1)}
              width={LADDER.right - LADDER.left + 6}
              height={Math.max(0, low - high).toFixed(1)}
              fillOpacity={real ? 0.16 : 0.06}
            />
            <text
              x={LADDER.width - 8}
              y={((high + low) / 2 + 4.5).toFixed(1)}
              fontSize={13}
              fontWeight={real ? 700 : 400}
              textAnchor="end"
            >
              {`${real ? "✓" : "✗"} ${formatNumber(count, 0, locale)}`}
            </text>
          </g>
        );
      })}
      {ladder.map((level, k) =>
        level.energy > ENERGY.high ? null : (
          <LevelBar
            key={`${level.group}-${level.orbit}-${level.along}`}
            level={level}
            taken={taken[k]}
            next={k === next}
          />
        ),
      )}
      <g fontSize={12} className="fill-current">
        <path
          d={`M4,${LADDER.base}V${LADDER.top + 4}M1,${LADDER.top + 10}L4,${LADDER.top + 3}L7,${LADDER.top + 10}`}
          fill="none"
          stroke="currentColor"
        />
        {ORBITS.map((orbit) => (
          <text key={orbit} x={LADDER.left + LADDER.column * (orbit + 0.5)} y={LADDER.base + 16} textAnchor="middle">
            {formatNumber(orbit, 0, locale)}
          </text>
        ))}
        <text x={(LADDER.left + LADDER.right) / 2} y={LADDER.base + 33} textAnchor="middle">
          {t("experiments.magicnuclei.scene.orbit")}
        </text>
      </g>
    </svg>
  );
}

/** The measured chart: its frame, and how high it goes for each element, MeV. */
const STEPS = { width: 400, height: 220, left: 32, right: 392, top: 32, base: 176 };
const TOP_MEV: Readonly<Record<ElementName, number>> = { oxygen: 25, calcium: 20, zirconium: 16, tin: 16, lead: 16 };

/**
 * What the last neutron costs, measured, for every nucleus of the element: a bar for each number of neutrons, the
 * reader's in full colour and the next one framed. The dashed line is what a drop without places would need.
 */
export function StepChart({ element, neutrons }: { element: ElementName; neutrons: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.magicnuclei.chart.${key}`);
  const from = fewest(element);
  const all = Array.from({ length: most(element) + 2 - from }, (_, k) => from + k);
  const each = (STEPS.right - STEPS.left) / all.length;
  const top = TOP_MEV[element];
  const x = (n: number) => STEPS.left + (n - from + 0.5) * each;
  const y = (mev: number) => STEPS.base - (mev / top) * (STEPS.base - STEPS.top);
  const wide = each * 0.72;
  const magic = MAGIC.filter((n) => all.includes(n));
  // The row's ends too, where they do not run into a magic number's.
  const ends = [from, all[all.length - 1]].filter((n) => magic.every((m) => Math.abs(x(m) - x(n)) > 26));
  return (
    <svg
      viewBox={`0 0 ${STEPS.width} ${STEPS.height}`}
      role="img"
      aria-label={t("experiments.magicnuclei.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {all.map((n) => {
        const high = y(lastMev(element, n));
        const [here, after] = [n === neutrons, n === neutrons + 1];
        return (
          <rect
            key={n}
            x={(x(n) - wide / 2).toFixed(1)}
            y={high.toFixed(1)}
            width={wide.toFixed(1)}
            height={(STEPS.base - high).toFixed(1)}
            fill={here || after ? hue(LAST_HUE) : "currentColor"}
            fillOpacity={here ? 1 : 0.3}
            stroke={after ? hue(LAST_HUE) : "none"}
            strokeWidth={1.6}
          />
        );
      })}
      <polyline
        points={all.map((n) => `${x(n).toFixed(1)},${y(Math.max(0, dropLastMev(element, n))).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(DROP_HUE)}
        strokeWidth={1.6}
        strokeDasharray="4 3"
      />
      <path d={`M${STEPS.left},${STEPS.top}V${STEPS.base}H${STEPS.right}`} fill="none" stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        <text x={6} y={16}>
          {c("axis_mev")}
        </text>
        <path d="M288,12H308" stroke={hue(DROP_HUE)} strokeWidth={1.6} strokeDasharray="4 3" />
        <text x={313} y={16}>
          {c("drop")}
        </text>
        {[0, top / 2, top].map((mev) => (
          <text key={mev} x={STEPS.left - 5} y={y(mev) + 4} textAnchor="end">
            {formatNumber(mev, mev % 1 ? 1 : 0, locale)}
          </text>
        ))}
        {[...magic, ...ends].map((n) => (
          <text
            key={n}
            x={x(n).toFixed(1)}
            y={STEPS.base + 16}
            fontWeight={magic.includes(n) ? 700 : 400}
            textAnchor="middle"
          >
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        <text x={STEPS.right} y={STEPS.height - 10} textAnchor="end">
          {c("axis_neutrons")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart: the coupling across, none to one and a half times nature's. */
const TRICK = { left: 44, right: 392 };
/** The line of every level runs straight from no coupling to the strongest. */
const acrossOf = (coupling: number) => TRICK.left + (coupling / STRONGEST) * (TRICK.right - TRICK.left);

/**
 * Every level of the flat well over the coupling's strength. At the left, without it, the big gaps are at 40, 70 and 92
 * above the first three; to the right the levels part, those with the spin along the orbit fall, and at nature's strength,
 * the dashed line, the gaps stand at the seven magic numbers.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.magicnuclei.trick.${key}`);
  const [none, strongest] = [levels(0, "flat"), levels(STRONGEST, "flat")];
  const lines = none.flatMap((level) => {
    const end = strongest.find(
      ({ group, orbit, along }) => group === level.group && orbit === level.orbit && along === level.along,
    );
    return end && Math.min(level.energy, end.energy) <= ENERGY.high ? [{ level, end: end.energy }] : [];
  });
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.magicnuclei.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id="magicnuclei-trick">
          <rect x={TRICK.left} y={LADDER.top} width={TRICK.right - TRICK.left} height={LADDER.base - LADDER.top} />
        </clipPath>
      </defs>
      <path
        d={`M${acrossOf(1)},${LADDER.top - 6}V${LADDER.base}`}
        stroke="currentColor"
        strokeDasharray="3 3"
        fill="none"
      />
      <g clipPath="url(#magicnuclei-trick)" strokeWidth={1.7}>
        {lines.map(({ level, end }) => (
          <line
            key={`${level.group}-${level.orbit}-${level.along}`}
            x1={TRICK.left}
            y1={heightOf(level.energy).toFixed(1)}
            x2={TRICK.right}
            y2={heightOf(end).toFixed(1)}
            stroke={hue(level.along ? ALONG_HUE : AGAINST_HUE)}
          />
        ))}
      </g>
      <path d={`M${TRICK.left},${LADDER.top}V${LADDER.base}H${TRICK.right}`} fill="none" stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        {openings(none).map(({ count, under, over }) => (
          <text key={count} x={TRICK.left - 6} y={(heightOf((under + over) / 2) + 4).toFixed(1)} textAnchor="end">
            {formatNumber(count, 0, locale)}
          </text>
        ))}
        {openings(levels(1, "flat")).map(({ count, under, over }) => {
          const middle = heightOf((under + over) / 2);
          return (
            <g key={count}>
              <rect
                x={acrossOf(1) - 13}
                y={(middle - 5).toFixed(1)}
                width={26}
                height={10}
                style={{ fill: "var(--bg-surface-2)" }}
              />
              <text x={acrossOf(1)} y={(middle + 4.2).toFixed(1)} fontWeight={700} textAnchor="middle">
                {formatNumber(count, 0, locale)}
              </text>
            </g>
          );
        })}
        <text x={6} y={16}>
          {c("axis_energy")}
        </text>
        <text x={acrossOf(1)} y={34} textAnchor="middle">
          {c("nature")}
        </text>
        {[0, 0.5, 1, 1.5].map((coupling) => (
          <text
            key={coupling}
            x={acrossOf(coupling)}
            y={LADDER.base + 16}
            textAnchor={coupling === STRONGEST ? "end" : "middle"}
          >
            {`${formatNumber(100 * coupling, 0, locale)}\u00a0%`}
          </text>
        ))}
        <text x={TRICK.right} y={LADDER.base + 33} textAnchor="end">
          {c("axis_coupling")}
        </text>
      </g>
    </svg>
  );
}
