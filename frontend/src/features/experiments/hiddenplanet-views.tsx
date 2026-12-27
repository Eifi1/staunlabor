/**
 * The drawings of the page of the planet in its star's glare: `SkyView`, `ColourChart`, `TrickView`.
 *
 * Apart from `hiddenplanet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `hiddenplanet-sections.tsx` the text below it. Every light drawn is the port's (`simulate/hiddenplanet.ts`); the
 * telescope's picture is drawn with the root of its light, so that faint speckles show, and the page's words say where it is
 * white because it is overexposed.
 */

import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CLEAR,
  FINE,
  INNER,
  WAVE_UM,
  WINDOW,
  figures,
  middle,
  picture,
  rest,
  type HiddenFigures,
  type Setup,
} from "./simulate/hiddenplanet";
import { STAGE, VIEW_FRAME } from "./stage";

const PLANET_HUE = 1;
const REST_HUE = 0;
const EVEN_HUE = 2;

const f1 = (v: number) => v.toFixed(1);
type Point = readonly [number, number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");

/** The scene in its own units, drawn twice as fine: the telescope's picture, and a ruler under it. */
const SCENE = { width: 420, height: 440, sharp: 2, left: 12, top: 12, size: 396 } as const;
const PIXELS = WINDOW * FINE;
/** One blob width in the scene's units. */
const UNIT = SCENE.size / WINDOW;
const RULER_WIDTHS = 5;
/** Further than this from the picture's middle, in widths, the star is no longer marked but pointed at. */
const STAR_SEEN = 10;
/** The night's colours, the same in light and dark. */
const NIGHT = { ground: "#0b1020", ink: "#e8ecf5", planet: "#ff8a3d", disc: "#4f9dff", star: "#ffd166" } as const;

interface Words {
  star: string;
  planet: string;
  ruler: string;
}

/** The telescope's picture, a pixel a point. */
function paintLight(small: HTMLCanvasElement, light: readonly number[]): void {
  const ctx = small.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(PIXELS, PIXELS);
  light.forEach((value, n) => {
    const grey = Math.round(255 * Math.sqrt(value));
    image.data.set([grey, grey, grey, 255], 4 * n);
  });
  ctx.putImageData(image, 0, 0);
}

/** A word on a ground of its own, its middle at `x`: the picture under it is white or black. */
function paintWord(ctx: CanvasRenderingContext2D, word: string, x: number, y: number, colour: string): void {
  ctx.font = "600 14px sans-serif";
  ctx.textAlign = "center";
  const wide = ctx.measureText(word).width + 10;
  ctx.fillStyle = NIGHT.ground;
  ctx.fillRect(x - wide / 2, y - 14, wide, 20);
  ctx.fillStyle = colour;
  ctx.fillText(word, x, y + 1);
}

/** A circle that shows on white and on black: its colour on a dark rim. */
function paintRing(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colour: string,
  dash: number[],
): void {
  for (const [stroke, width] of [
    [NIGHT.ground, 5],
    [colour, 2.5],
  ] as const) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** What stands over the picture: the disc's edge, the star or the way to it, the planet's place, the ruler. */
function paintMarks(ctx: CanvasRenderingContext2D, setup: Setup, widths: number, words: Words): void {
  const off = middle(widths);
  const y = SCENE.top + SCENE.size / 2;
  const at = (q: number) => SCENE.left + SCENE.size / 2 + (q - off) * UNIT;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SCENE.left, SCENE.top, SCENE.size, SCENE.size);
  ctx.clip();
  if (setup.disc === "on") paintRing(ctx, at(0), y, INNER * UNIT, NIGHT.disc, [7, 5]);
  if (off <= STAR_SEEN) paintWord(ctx, words.star, at(0), y - INNER * UNIT - 14, NIGHT.star);
  paintRing(ctx, at(widths), y, 2 * UNIT, NIGHT.planet, []);
  paintWord(ctx, words.planet, at(widths), y + INNER * UNIT + 24, NIGHT.planet);
  ctx.restore();
  if (off > STAR_SEEN) {
    ctx.font = "600 14px sans-serif";
    const word = `← ${words.star}`;
    paintWord(ctx, word, SCENE.left + 8 + ctx.measureText(word).width / 2, y + 5, NIGHT.star);
  }
  ctx.fillStyle = NIGHT.ink;
  ctx.fillRect(SCENE.left, SCENE.height - 18, RULER_WIDTHS * UNIT, 3);
  ctx.textAlign = "left";
  ctx.font = "14px sans-serif";
  ctx.fillText(words.ruler, SCENE.left + RULER_WIDTHS * UNIT + 10, SCENE.height - 12);
}

/** Decimals that leave a small angle two digits. */
const digitsOf = (value: number) => Math.min(4, Math.max(1, 1 - Math.floor(Math.log10(value))));

/** What the telescope shows, exposed for the planet, and a circle where the planet stands. */
export function SkyView({ setup, shown }: { setup: Setup; shown: HiddenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    small.current ??= Object.assign(document.createElement("canvas"), { width: PIXELS, height: PIXELS });
    paintLight(small.current, picture(setup));
    ctx.setTransform(SCENE.sharp, 0, 0, SCENE.sharp, 0, 0);
    ctx.fillStyle = NIGHT.ground;
    ctx.fillRect(0, 0, SCENE.width, SCENE.height);
    ctx.drawImage(small.current, SCENE.left, SCENE.top, SCENE.size, SCENE.size);
    const s = (key: string, o?: Record<string, string>) => t(`experiments.hiddenplanet.scene.${key}`, o);
    const wide = RULER_WIDTHS * shown.width_arcsec;
    paintMarks(ctx, setup, shown.widths, {
      star: s("star"),
      planet: s("planet"),
      ruler: s("ruler", { arcsec: formatNumber(wide, digitsOf(wide), locale) }),
    });
  }, [setup, shown, t, locale]);
  return (
    <canvas
      ref={canvas}
      width={SCENE.width * SCENE.sharp}
      height={SCENE.height * SCENE.sharp}
      role="img"
      aria-label={t("experiments.hiddenplanet.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide} object-contain`}
    />
  );
}

/** Both charts' frame: brightness by powers of ten, the star's own on top. */
const CHART = { width: 420, height: 328, left: 52, right: 408, top: 94, bottom: 272 } as const;
const DECADES = 12;
const TICKS = [0, 3, 6, 9, 12] as const;
const POWERS = ["1", "10⁻³", "10⁻⁶", "10⁻⁹", "10⁻¹²"] as const;

/** Where a brightness stands in a chart; what runs out of it lies on its edge. */
function heightOf(value: number): number {
  const down = Math.min(DECADES, Math.max(0, -Math.log10(value)));
  return CHART.top + (down / DECADES) * (CHART.bottom - CHART.top);
}

interface Entry {
  key: string;
  words: string;
  stroke: string;
  dash?: string;
  /** Drawn as a filled patch or a dot instead of a line. */
  mark?: "patch" | "dot";
}

function LegendMark({ entry, y }: { entry: Entry; y: number }) {
  if (entry.mark === "patch")
    return <rect x={12} y={y - 6} width={24} height={12} fill={entry.stroke} opacity={0.18} />;
  if (entry.mark === "dot") return <circle cx={24} cy={y} r={5.5} fill={entry.stroke} />;
  return <line x1={12} y1={y} x2={36} y2={y} stroke={entry.stroke} strokeWidth={2.5} strokeDasharray={entry.dash} />;
}

/** The legend over a chart, its powers of ten and the words under it. */
function Frame({
  entries,
  across,
  ticks,
}: {
  entries: readonly Entry[];
  across: string;
  ticks: readonly [number, string][];
}) {
  return (
    <>
      {entries.map((entry, i) => (
        <g key={entry.key}>
          <LegendMark entry={entry} y={14 + 19 * i} />
          <text x={43} y={19 + 19 * i} fontSize={14} className="fill-current">
            {entry.words}
          </text>
        </g>
      ))}
      {TICKS.map((down, i) => (
        <g key={down}>
          <line
            x1={CHART.left}
            y1={heightOf(10 ** -down)}
            x2={CHART.right}
            y2={heightOf(10 ** -down)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text
            x={CHART.left - 6}
            y={heightOf(10 ** -down) + 5}
            fontSize={14}
            textAnchor="end"
            className="fill-current"
          >
            {POWERS[i]}
          </text>
        </g>
      ))}
      {ticks.map(([x, words]) => (
        <text key={words} x={x} y={CHART.bottom + 19} fontSize={14} textAnchor="middle" className="fill-current">
          {words}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {across}
      </text>
    </>
  );
}

/** The wavelengths the chart is worked out for, evenly on its logarithmic axis, and those it names. */
const SPAN = Math.log(WAVE_UM[1] / WAVE_UM[0]);
const WAVES = Array.from({ length: 81 }, (_, i) => WAVE_UM[0] * Math.exp((SPAN * i) / 80));
const NAMED_WAVES = [0.5, 1, 2, 5, 10, 20] as const;
const waveAt = (um: number) => CHART.left + (Math.log(um / WAVE_UM[0]) / SPAN) * (CHART.right - CHART.left);

/** The planet's light beside its star's, and what it would take to show, over the wavelength. */
export function ColourChart({ setup, shown }: { setup: Setup; shown: HiddenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.hiddenplanet.chart.${key}`);
  const rows = useMemo(
    () =>
      // The ends come out of the exponential a hair beyond the bounds.
      WAVES.map((um) => Math.min(WAVE_UM[1], Math.max(WAVE_UM[0], um))).map((wave_um) => ({
        wave_um,
        at: figures({ ...setup, wave_um }),
      })),
    [setup],
  );
  // Longwards of some wavelength the star's blob, or the disc, reaches the planet.
  const hidden = rows.find(({ at }) => at.state === "merged" || at.state === "covered");
  const needed = (at: HiddenFigures) => heightOf(CLEAR * at.rest);
  const x = waveAt(setup.wave_um);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hiddenplanet.view_colour")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {hidden && (
        <rect
          x={waveAt(hidden.wave_um)}
          y={CHART.top}
          width={CHART.right - waveAt(hidden.wave_um)}
          height={CHART.bottom - CHART.top}
          fill="currentColor"
          opacity={0.18}
        />
      )}
      <Frame
        entries={[
          { key: "planet", words: c("planet"), stroke: hue(PLANET_HUE) },
          { key: "needed", words: c("needed"), stroke: hue(REST_HUE), dash: "6 4" },
          { key: "hidden", words: c("hidden"), stroke: "currentColor", mark: "patch" },
        ]}
        across={c("wave")}
        ticks={NAMED_WAVES.map((um) => [waveAt(um), formatNumber(um, um < 1 ? 1 : 0, locale)] as [number, string])}
      />
      <line x1={x} y1={CHART.top} x2={x} y2={CHART.bottom} stroke="currentColor" strokeOpacity={0.6} />
      <polyline
        points={line(rows.map(({ wave_um, at }): Point => [waveAt(wave_um), needed(at)]))}
        fill="none"
        stroke={hue(REST_HUE)}
        strokeWidth={2.5}
        strokeDasharray="6 4"
      />
      <polyline
        points={line(rows.map(({ wave_um, at }): Point => [waveAt(wave_um), heightOf(at.contrast)]))}
        fill="none"
        stroke={hue(PLANET_HUE)}
        strokeWidth={2.5}
      />
      {[
        { key: "needed", y: needed(shown), fill: hue(REST_HUE) },
        { key: "planet", y: heightOf(shown.contrast), fill: hue(PLANET_HUE) },
      ].map(({ key, y, fill }) => (
        <circle key={key} cx={x} cy={y} r={5.5} fill={fill} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      ))}
    </svg>
  );
}

/** The trick's case: a planet like the Earth, and the star's light beside it in three steps. */
const EARTH: Setup = { planet: "earth", distance_ly: 33, telescope_m: 6, wave_um: 0.5, disc: "off", rough_nm: 5 };
const STEPS = [
  { key: "open", setup: EARTH, from: 0.6 },
  { key: "covered", setup: { ...EARTH, disc: "on" }, from: INNER },
  { key: "even", setup: { ...EARTH, disc: "on", rough_nm: 0.01 }, from: INNER },
] as const;
const FAR = 12;
const farAt = (widths: number) => CHART.left + (widths / FAR) * (CHART.right - CHART.left);

/** How much of the star's light lies beside it: without the disc, with it, and with it on an even wave. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.hiddenplanet.trick.${key}`);
  const planet = figures(EARTH);
  const strokes = [
    { stroke: "currentColor", dash: undefined },
    { stroke: hue(REST_HUE), dash: "6 4" },
    { stroke: hue(EVEN_HUE), dash: "2 4" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hiddenplanet.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Frame
        entries={[
          ...STEPS.map(({ key }, i) => ({ key, words: w(key), ...strokes[i] })),
          { key: "planet", words: w("planet"), stroke: hue(PLANET_HUE), mark: "dot" as const },
        ]}
        across={w("widths")}
        ticks={[0, 3, 6, 9, 12].map((q) => [farAt(q), formatNumber(q, 0, locale)] as [number, string])}
      />
      {STEPS.map(({ key, setup, from }, i) => (
        <polyline
          key={key}
          points={line(
            Array.from({ length: 61 }, (_, k): Point => {
              const widths = from + ((FAR - from) * k) / 60;
              const [glare, ripple] = rest(setup, widths);
              return [farAt(widths), heightOf(glare + ripple)];
            }),
          )}
          fill="none"
          stroke={strokes[i].stroke}
          strokeWidth={2.5}
          strokeDasharray={strokes[i].dash}
        />
      ))}
      <circle
        cx={farAt(planet.widths)}
        cy={heightOf(planet.contrast)}
        r={6}
        fill={hue(PLANET_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}
