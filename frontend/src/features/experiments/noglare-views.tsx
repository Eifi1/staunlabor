/**
 * The drawings of the glasses' page: `GlassesView`, `WavesView`, `ColoursChart`, `ThicknessChart`.
 *
 * Apart from `noglare-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `noglare-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/noglare.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen, type Rgb } from "./simulate/colour";
import { WAVE_NM, shareAt, type NoglareFigures, type Setup } from "./simulate/noglare";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the front's wave, its orange for the one from the layer, a third for both together. */
const FRONT = 0;
const INSIDE = 3;
const BOTH = 2;

const line = (points: (readonly [number, number])[]) =>
  points.map(([x, y], k) => `${k === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The glasses in their own units: the lenses' corners and size, and the mirrored window's within a lens. */
const FACE = { width: 360, height: 196, top: 26, lens: [34, 196], wide: 130, high: 100 } as const;
const PANES = { x: 30, y: 18, wide: 32, high: 26, gap: 5 } as const;
/** The mirrored window is drawn so many times too bright: a tenth of the daylight is the screen's white. */
const BRIGHTER = 10;

/** One lens: the eye behind it and the window mirrored in it, its light added to what is behind. */
function Lens({ x, rgb, name }: { x: number; rgb: Rgb; name: string }) {
  const { top: y, wide, high } = FACE;
  const [cx, cy] = [x + wide / 2, y + high / 2];
  const light = css(onScreen(rgb.map((c) => BRIGHTER * c)));
  return (
    <>
      <path
        d={`M${cx - 40},${cy} Q${cx},${cy - 34} ${cx + 40},${cy} Q${cx},${cy + 30} ${cx - 40},${cy} Z`}
        fill="#a79d92"
      />
      <circle cx={cx} cy={cy - 1} r={15} fill="#3c5a52" />
      <circle cx={cx} cy={cy - 1} r={7} fill="#0d0d10" />
      <g fill={light} style={{ mixBlendMode: "screen" }} data-testid={`mirrored-${name}`}>
        {[0, 1].flatMap((i) =>
          [0, 1].map((j) => (
            <rect
              key={`${i}${j}`}
              x={x + PANES.x + i * (PANES.wide + PANES.gap)}
              y={y + PANES.y + j * (PANES.high + PANES.gap)}
              width={PANES.wide}
              height={PANES.high}
            />
          )),
        )}
      </g>
      <rect x={x} y={y} width={wide} height={high} rx={26} fill="none" stroke="#c8ab78" strokeWidth={5} />
    </>
  );
}

/** A face with glasses before a bright window: the left lens bare, the right one with the layer. */
export function GlassesView({ shown }: { shown: NoglareFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { lens, top, wide } = FACE;
  const percent = (share: number) => `${formatNumber(100 * share, 1, locale)}\u00a0%`;
  const sides = [
    ["bare", lens[0], shown.bare],
    ["coated", lens[1], shown.visible],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${FACE.width} ${FACE.height}`}
      role="img"
      aria-label={t("experiments.noglare.view_glasses")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={{ isolation: "isolate" }}
    >
      <rect width={FACE.width} height={FACE.height} fill="#191b24" />
      <ellipse cx={180} cy={62} rx={172} ry={150} fill="#57443a" />
      <Lens x={lens[0]} rgb={[shown.bare, shown.bare, shown.bare]} name="bare" />
      <Lens x={lens[1]} rgb={shown.rgb} name="coated" />
      <path
        d={`M${lens[0] + wide},${top + 40} Q180,${top + 22} ${lens[1]},${top + 40}`}
        fill="none"
        stroke="#c8ab78"
        strokeWidth={5}
      />
      <path
        d={`M${lens[0]},${top + 34} L0,${top + 26} M${lens[1] + wide},${top + 34} L${FACE.width},${top + 26}`}
        stroke="#c8ab78"
        strokeWidth={5}
      />
      <rect y={142} width={FACE.width} height={FACE.height - 142} fill="#191b24" />
      {sides.map(([key, x, share]) => (
        <g key={key} textAnchor="middle" fill="#ecebe6">
          <text x={x + wide / 2} y={163} fontSize={13}>
            {t(`experiments.noglare.scene.${key}`)}
          </text>
          <text x={x + wide / 2} y={184} fontSize={15} fontWeight={600}>
            {percent(share)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The cut through the glass and the waves under it, in the drawing's own units: where the layer begins, a nanometre's width in it. */
const CUT = { width: 360, height: 290, top: 8, foot: 104, front: 150, perNm: 0.3 } as const;
const ROWS = { left: 124, right: 350, first: 152, apart: 44, high: 17, waves: 2 } as const;

function Arrow({ from, to, y, colour }: { from: number; to: number; y: number; colour: string }) {
  const head = to > from ? -7 : 7;
  return (
    <path
      d={`M${from},${y} H${to} m${head},-4 L${to},${y} l${head},4`}
      fill="none"
      stroke={colour}
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
}

/** Air, layer and glass cut through, the layer's thickness magnified, and what comes back: from the front, from inside the layer. */
function Cut({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, foot, front } = CUT;
  const back = front + CUT.perNm * setup.thickness_nm;
  const s = (key: string) => t(`experiments.noglare.scene.${key}`);
  return (
    <>
      <rect x={front} y={top} width={back - front} height={foot - top} fill={hue(INSIDE)} fillOpacity={0.35} />
      <rect x={back} y={top} width={352 - back} height={foot - top} fill="currentColor" fillOpacity={0.2} />
      <Arrow from={16} to={346} y={26} colour="currentColor" />
      <Arrow from={front} to={16} y={56} colour={hue(FRONT)} />
      <Arrow from={back} to={16} y={84} colour={hue(INSIDE)} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={46} y={121}>
          {s("air")}
        </text>
        <text x={(front + back) / 2} y={121}>
          {`${s("layer")} ${formatNumber(setup.thickness_nm, 1, locale)}\u00a0nm`}
        </text>
        <text x={324} y={121}>
          {s("glass")}
        </text>
      </g>
    </>
  );
}

/** The layer cut through, and under it the wave from the front, the one from the layer and both together, all to one scale. */
export function WavesView({ setup, shown }: { setup: Setup; shown: NoglareFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { first, second_re, second_im } = shown;
  const rows = [
    ["front", FRONT, first, 0],
    ["inside", INSIDE, second_re, second_im],
    ["both", BOTH, first + second_re, second_im],
  ] as const;
  const highest = Math.max(...rows.map(([, , re, im]) => Math.hypot(re, im)));
  const long = (ROWS.right - ROWS.left) / ROWS.waves;
  // Where the front's wave, turned over, has its crests: half a wavelength on.
  const crests = Array.from({ length: ROWS.waves }, (_, k) => ROWS.left + (k + 0.5) * long);
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.noglare.view_waves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cut setup={setup} />
      {crests.map((x) => (
        <path key={x} d={`M${x},132 V276`} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
      ))}
      {rows.map(([key, colour, re, im], row) => {
        const y = ROWS.first + row * ROWS.apart + (row === 2 ? 14 : 0);
        const wave = Array.from({ length: 97 }, (_, k) => {
          const along = (k / 96) * ROWS.waves * 2 * Math.PI;
          const height = (re * Math.cos(along) + im * Math.sin(along)) / highest;
          return [ROWS.left + (k / 96) * (ROWS.right - ROWS.left), y - ROWS.high * height] as const;
        });
        return (
          <g key={key}>
            <path d={`M${ROWS.left},${y} H${ROWS.right}`} stroke="currentColor" strokeOpacity={0.3} />
            <path d={line(wave)} fill="none" stroke={hue(colour)} strokeWidth={2.5} data-testid={`wave-${key}`} />
            <text x={8} y={y + 4} fontSize={12} className="fill-current">
              {t(`experiments.noglare.scene.${key}`)}
            </text>
          </g>
        );
      })}
      <path d={`M8,221 H${ROWS.right}`} stroke="currentColor" strokeOpacity={0.5} />
    </svg>
  );
}

const CHART = { width: 360, height: 226, left: 46, right: 346, top: 12, bottom: 184 } as const;
/** The tops the scale can have, as shares, each cut in so many steps. */
const TOPS = [
  [0.05, 5],
  [0.1, 5],
  [0.2, 4],
  [0.4, 4],
] as const;

/** The scale of shares at the left: a line and a per cent at every step. */
function Shares({ top, steps }: { top: number; steps: number }) {
  const locale = useLocale();
  return Array.from({ length: steps + 1 }, (_, k) => {
    const y = CHART.bottom - ((CHART.bottom - CHART.top) * k) / steps;
    return (
      <g key={k}>
        <path d={`M${CHART.left},${y} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.2} />
        <text x={CHART.left - 6} y={y + 4} fontSize={12} textAnchor="end" className="fill-current">
          {`${formatNumber((100 * top * k) / steps, 0, locale)}\u00a0%`}
        </text>
      </g>
    );
  });
}

function Legend({ lines }: { lines: (readonly [key: string, colour: string])[] }) {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {lines.map(([key, colour]) => (
        <li key={key} className="flex items-center gap-1.5">
          <span aria-hidden className="h-1 w-4 rounded-full" style={{ background: colour }} />
          {t(`experiments.noglare.chart.${key}`)}
        </li>
      ))}
    </ul>
  );
}

const STEP_NM = 5;
const COLOURS_NM = Array.from({ length: 61 }, (_, k) => WAVE_NM[0] + STEP_NM * k);
/** The strip of the spectrum under the chart. */
const SPECTRUM = COLOURS_NM.slice(0, -1).map((nm) => css(onScreen(linearRgb(matching(nm + STEP_NM / 2)))));

/** What comes back of every colour from violet to red, with the layer and without, and the light followed. */
export function ColoursChart({ setup, shown }: { setup: Setup; shown: NoglareFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shares = COLOURS_NM.map((nm) => shareAt(setup, nm));
  const most = Math.max(shown.bare, shown.share, ...shares);
  const [top, steps] = TOPS.find(([end]) => end >= most) ?? TOPS[3];
  const across = (nm: number) =>
    CHART.left + ((CHART.right - CHART.left) * (nm - WAVE_NM[0])) / (WAVE_NM[1] - WAVE_NM[0]);
  const down = (share: number) => CHART.bottom - ((CHART.bottom - CHART.top) * share) / top;
  const now = across(setup.wave_nm);
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.noglare.view_colours")}
        data-no-dock
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <Shares top={top} steps={steps} />
        {SPECTRUM.map((colour, k) => (
          <rect key={COLOURS_NM[k]} x={across(COLOURS_NM[k])} y={CHART.bottom} width={5.2} height={12} fill={colour} />
        ))}
        {[400, 500, 600, 700].map((nm) => (
          <text
            key={nm}
            x={Math.min(across(nm), 336)}
            y={215}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {nm === 700 ? `${nm}\u00a0nm` : nm}
          </text>
        ))}
        <path d={`M${now},${CHART.top} V${CHART.bottom}`} stroke="currentColor" strokeDasharray="3 3" />
        <path
          d={`M${CHART.left},${down(shown.bare)} H${CHART.right}`}
          stroke={hue(FRONT)}
          strokeWidth={2.5}
          strokeDasharray="7 4"
        />
        <path
          d={line(COLOURS_NM.map((nm, k) => [across(nm), down(shares[k])] as const))}
          fill="none"
          stroke={hue(BOTH)}
          strokeWidth={2.5}
        />
        <circle cx={now} cy={down(shown.share)} r={4.5} fill={hue(BOTH)} stroke="var(--bg-surface-2)" />
      </svg>
      <Legend
        lines={[
          ["coated", hue(BOTH)],
          ["bare", hue(FRONT)],
        ]}
      />
    </>
  );
}

/** The trick's glass and light, and its two layers: magnesium fluoride's index and the ideal one. */
const GLASS = 1.52;
const GREEN_NM = 550;
const LAYERS = [
  ["fluoride", INSIDE, 1.38],
  ["ideal", BOTH, Math.sqrt(GLASS)],
] as const;
/** The thickness in waves inside the layer, to three quarters. */
const QUARTERS = ["0", "¼", "½", "¾"] as const;

/** What comes back at every thickness, counted in waves: least at a quarter, the bare glass's again at a half. */
export function ThicknessChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [top, steps] = TOPS[0];
  const across = (waves: number) => CHART.left + ((CHART.right - CHART.left) * waves) / 0.75;
  const down = (share: number) => CHART.bottom - ((CHART.bottom - CHART.top) * share) / top;
  return (
    <>
      <svg
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={t("experiments.noglare.view_thickness")}
        data-no-dock
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <Shares top={top} steps={steps} />
        {QUARTERS.map((name, k) => (
          <g key={name}>
            <path
              d={`M${across(k / 4)},${CHART.top} V${CHART.bottom}`}
              stroke="currentColor"
              strokeOpacity={0.4}
              strokeDasharray="3 3"
            />
            <text x={Math.min(across(k / 4), 338)} y={206} fontSize={14} textAnchor="middle" className="fill-current">
              {name}
            </text>
          </g>
        ))}
        {LAYERS.map(([key, colour, layer_n]) => (
          <path
            key={key}
            d={line(
              Array.from({ length: 121 }, (_, k) => {
                const waves = (0.75 * k) / 120;
                const thickness_nm = (waves * GREEN_NM) / layer_n;
                const at = { layer_n, thickness_nm, glass_n: GLASS, wave_nm: GREEN_NM };
                return [across(waves), down(shareAt(at, GREEN_NM))] as const;
              }),
            )}
            fill="none"
            stroke={hue(colour)}
            strokeWidth={2.5}
          />
        ))}
      </svg>
      <Legend lines={LAYERS.map(([key, colour]) => [key, hue(colour)] as const)} />
    </>
  );
}
