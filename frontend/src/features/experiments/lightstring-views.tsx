/**
 * The drawings of the page on the string of lights with a gap: `StringsView` and `VoltageChart`.
 *
 * Apart from `lightstring-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `lightstring-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/lightstring.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { RULE_UP_TO, figures, lifeAt, lightAt, type Setup } from "./simulate/lightstring";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** The three strings in their own units: each its name, its lamps' voltage, and its wire from the plug at the left. */
const VIEW = { width: 360, height: 306, left: 34, right: 344 } as const;
const ROWS = { plain: 8, bridged: 108, parallel: 208 } as const;
/** From a row's top: the words, the wire with the lamps, the wire back. */
const DOWN = { words: 15, wire: 50, back: 76 } as const;
/** A lit filament, the same in the light and the dark appearance. */
const LIT = "#fbbf24";
/** The largest lamp drawn, and the light at which its halo grows no further. */
const LAMP_R = 7;
const HALO_LIGHT = 3;
/** Which lamps burn out first: scattered along the string by the golden section, the next intact one if that is taken. */
const GOLDEN = 0.618;

function burntOut(lamps: number, failed: number): ReadonlySet<number> {
  const gone = new Set<number>();
  for (let i = 1; i <= failed; i++) {
    let at = Math.floor(((i * GOLDEN) % 1) * lamps);
    while (gone.has(at)) at = (at + 1) % lamps;
    gone.add(at);
  }
  return gone;
}

const WIRE = { fill: "none", stroke: "currentColor", strokeWidth: 2 } as const;

/** One lamp: lit, with a halo that grows with its light; dark; or burnt out, with a cross in it. */
function Lamp({ x, y, r, light, gone }: { x: number; y: number; r: number; light: number; gone: boolean }) {
  const lit = light > 0 && !gone;
  // In a string of fifty the lamps are small; the cross stays large enough to see.
  const arm = Math.max(0.6 * r, 3);
  return (
    <g data-testid={gone ? "gone" : lit ? "lit" : "dark"}>
      {lit && <circle cx={x} cy={y} r={r * (1.3 + 0.35 * Math.min(light, HALO_LIGHT))} fill={LIT} fillOpacity={0.35} />}
      <circle
        cx={x}
        cy={y}
        r={r}
        fill={lit ? LIT : "var(--bg-surface-2)"}
        stroke={gone ? "var(--text-primary)" : "currentColor"}
        strokeWidth={1.2}
      />
      {gone && (
        <path
          d={`M${x - arm},${y - arm} l${2 * arm},${2 * arm} M${x - arm},${y + arm} l${2 * arm},${-2 * arm}`}
          stroke="var(--text-primary)"
          strokeWidth={1.6}
        />
      )}
    </g>
  );
}

/** The plug at a string's left end. */
function Plug({ top }: { top: number }) {
  const [wire, back] = [top + DOWN.wire, top + DOWN.back];
  return (
    <path
      d={`M${VIEW.left},${wire} h-8 M${VIEW.left},${back} h-8 M26,${wire - 6} v${back - wire + 12} h-6 q-6,0 -6,-6 v${wire - back} q0,-6 6,-6 Z`}
      fill="var(--bg-surface-2)"
      stroke="currentColor"
      strokeWidth={2}
    />
  );
}

/** One string: its words, its wires, its lamps. */
function Row({ way, setup, volts, light }: { way: keyof typeof ROWS; setup: Setup; volts: number; light: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = ROWS[way];
  const [wire, back] = [top + DOWN.wire, top + DOWN.back];
  const gap = (VIEW.right - VIEW.left) / setup.lamps;
  const r = Math.min(LAMP_R, 0.36 * gap);
  // The bridge's round corners.
  const bend = Math.min(4, r);
  const gone = burntOut(setup.lamps, setup.failed);
  const beside = way === "parallel";
  // Between the two wires when side by side, on the one wire otherwise.
  const at = beside ? (wire + back) / 2 : wire;
  const lamps = Array.from({ length: setup.lamps }, (_, i) => ({
    i,
    x: VIEW.left + (i + 0.5) * gap,
    gone: gone.has(i),
  }));
  const flows = light > 0;
  const home = beside ? `M${VIEW.left},${back} H${VIEW.right}` : `V${back} H${VIEW.left}`;
  return (
    <g data-testid={way}>
      <text x={14} y={top + DOWN.words} fontSize={13} className="fill-current">
        {t(`experiments.lightstring.scene.${way}`)}
      </text>
      <text
        x={VIEW.right}
        y={top + DOWN.words}
        fontSize={13}
        fontWeight={600}
        textAnchor="end"
        fill="var(--text-primary)"
      >
        {flows
          ? t("experiments.lightstring.scene.each", { volts: formatNumber(volts, 2, locale) })
          : t("experiments.lightstring.scene.dark")}
      </text>
      <path
        d={`M${VIEW.left},${wire} H${VIEW.right} ${home}`}
        {...WIRE}
        strokeOpacity={flows ? 1 : 0.35}
        strokeDasharray={flows ? undefined : "4 4"}
      />
      <Plug top={top} />
      {lamps.map(({ i, x, gone: out }) => (
        <g key={i}>
          {beside && <path d={`M${x},${wire} V${back}`} {...WIRE} strokeWidth={1.2} strokeOpacity={out ? 0.35 : 1} />}
          <Lamp x={x} y={at} r={r} light={light} gone={out} />
          {way === "bridged" && out && (
            <path
              data-testid="bridge"
              d={`M${x - r - 1},${wire} v${-r - 3} q0,${-bend} ${bend},${-bend} h${2 * (r + 1 - bend)} q${bend},0 ${bend},${bend} v${r + 3}`}
              fill="none"
              stroke={hue(0)}
              strokeWidth={2.2}
            />
          )}
        </g>
      ))}
    </g>
  );
}

/** The same lamps burnt out in three strings: in a row, in a row with bridges, side by side. */
export function StringsView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const shown = figures(setup);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.lightstring.view_strings")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Row way="plain" setup={setup} volts={shown.lamp_v} light={setup.failed > 0 ? 0 : 1} />
      <Row way="bridged" setup={setup} volts={shown.left_v} light={shown.light} />
      <Row way="parallel" setup={setup} volts={setup.supply_v} light={1} />
    </svg>
  );
}

/** The chart in its own units: a lamp's voltage along, 100 to 120 % of its own; light and life up, naught to 200 %. */
const CHART = { width: 360, height: 280, left: 52, right: 342, top: 34, base: 222 } as const;
const MOST_UP = 2;
const VOLTS = [1, 1.05, 1.1, 1.15, 1.2] as const;
const LEVELS = [0, 0.5, 1, 1.5, 2] as const;
const POINTS = 40;
/** The voltage at which the curves carry their names: the light's to its left, the life's to its right, both clear of the curve. */
const NAMED = 1.1;
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

const along = (ratio: number) => CHART.left + ((ratio - 1) / (RULE_UP_TO - 1)) * (CHART.right - CHART.left);
const up = (share: number) => CHART.base - (share / MOST_UP) * (CHART.base - CHART.top);

function curve(of: (ratio: number) => number): string {
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const ratio = 1 + (i / POINTS) * (RULE_UP_TO - 1);
    return `${i ? "L" : "M"}${along(ratio).toFixed(2)},${up(of(ratio)).toFixed(2)}`;
  }).join(" ");
}

/** The axes with their numbers: every tick in per cent. */
function Scales() {
  const { t } = useTranslation();
  const locale = useLocale();
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  return (
    <g fontSize={13} className="fill-current">
      {LEVELS.map((share) => (
        <g key={share}>
          <path d={`M${CHART.left},${up(share)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 7} y={up(share) + 4} textAnchor="end">
            {percent(share)}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {VOLTS.map((ratio) => (
        <text key={ratio} x={along(ratio)} y={CHART.base + 18} textAnchor="middle">
          {percent(ratio)}
        </text>
      ))}
      <text x={12} y={20}>
        {t("experiments.lightstring.chart.up")}
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 42} textAnchor="middle">
        {t("experiments.lightstring.chart.along")}
      </text>
    </g>
  );
}

/** A lamp's light and life over its voltage, and where the lamps left in the string with bridges stand. */
export function VoltageChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { ratio, light, life, rough } = figures(setup);
  const curves = [
    { key: "light", of: lightAt, colour: hue(0), x: along(NAMED) - 6, y: up(lightAt(NAMED)) - 10, anchor: "end" },
    { key: "life", of: lifeAt, colour: hue(1), x: along(NAMED) + 6, y: up(lifeAt(NAMED)) - 10, anchor: "start" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lightstring.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Scales />
      {curves.map(({ key, of, colour }) => (
        <path key={key} d={curve(of)} fill="none" stroke={colour} strokeWidth={2.5} />
      ))}
      {!rough && (
        <g data-testid="setting">
          <path d={`M${along(ratio)},${CHART.top} V${CHART.base}`} stroke="currentColor" strokeDasharray="4 4" />
          <circle cx={along(ratio)} cy={up(light)} r={5} fill={hue(0)} stroke="var(--text-primary)" />
          <circle cx={along(ratio)} cy={up(life)} r={5} fill={hue(1)} stroke="var(--text-primary)" />
        </g>
      )}
      {curves.map(({ key, x, y, anchor }) => (
        <text key={key} x={x} y={y} fontSize={13} textAnchor={anchor} fill="var(--text-primary)" {...HALO}>
          {t(`experiments.lightstring.chart.${key}`)}
        </text>
      ))}
    </svg>
  );
}
