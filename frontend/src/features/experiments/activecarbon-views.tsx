/**
 * The drawings of the charcoal's page: `FilterView`, the filter with its blue water, the wall as a football pitch, a look into
 * the pores and the blue that comes out; and `LayerChart`, six measured carbons against one layer of dye. The page
 * (`activecarbon-page.tsx`) holds the state and the play, `activecarbon-sections.tsx` the text. Every number drawn is the port's
 * (`simulate/activecarbon.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CARBONS, figures, layerMgG, moment, SPAN, type Filter, type FilterFigures } from "./simulate/activecarbon";
import { STAGE, VIEW_FRAME } from "./stage";

/** The dye's blue and the pitch's green in the palette. */
const DYE_HUE = 2;
const PITCH_HUE = 0;

const SCENE = { width: 560, height: 336 };
const BED = { left: 24, width: 80, top: 54, height: 180, layers: 12 };
const GLASS = { top: 256, height: 50 };
const PITCH = { left: 150, top: 24, width: 180, height: (180 * 68) / 105 };
const PORES = { left: 356, top: 24, width: 192, height: 116, perNm: 20, edge: 16 };
/** The dye's molecule as drawn, nm: its length (Lawtae and Tangsathitkulchai 2021) and a flat ring's thickness; its place, px. */
const MOLECULE = { long: 1.45, thick: 0.35, place: 32 };
const CURVE = { left: 190, right: 546, top: 186, bottom: 300, points: 64, room: 156 };

/** A round step that cuts `span` into four to ten parts. */
function roundStep(span: number): number {
  const ten = 10 ** Math.floor(Math.log10(span / 4));
  return ([5, 2, 1].find((k) => k * ten <= span / 4) ?? 1) * ten;
}

/** How many decimals a number of this size needs. */
export const digitsFor = (value: number) => (value >= 10 ? 0 : value >= 1 ? 1 : 2);

/** How blue the water looks: the more dye, the deeper. */
const blueness = (dyeMgL: number) => 0.3 + 0.3 * Math.log10(dyeMgL);

/** The places taken in each layer of the bed, the top one first. */
const layersOf = (filter: Filter, filled: number) =>
  Array.from({ length: BED.layers }, (_, i) => moment(filter, filled, (i + 0.5) / BED.layers)[1]);

/** The filter: blue water on top, the charcoal with its places taken layer by layer, the glass below. */
function Bed({ filter, layers, out }: { filter: Filter; layers: number[]; out: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.activecarbon.scene.${key}`);
  const blue = blueness(filter.dye_mg_l);
  const middle = BED.left + BED.width / 2;
  const high = BED.height / BED.layers;
  return (
    <g>
      <text x={middle} y={14} fontSize={14} textAnchor="middle" className="fill-current">
        {s("in")}
      </text>
      <rect x={BED.left} y={22} width={BED.width} height={BED.top - 22} fill={hue(DYE_HUE)} fillOpacity={blue} />
      {layers.map((taken, i) => (
        <g key={i}>
          <rect
            x={BED.left}
            y={BED.top + i * high}
            width={BED.width}
            height={high}
            fill={hue(DYE_HUE)}
            fillOpacity={0.9 * Math.min(1, Math.max(0, taken))}
          />
          {[0, 1, 2, 3, 4].map((j) => (
            <circle
              key={j}
              cx={BED.left + 8 + j * 16 + (i % 2 ? 3 : -2)}
              cy={BED.top + (i + 0.5) * high}
              r={5}
              fill="currentColor"
              fillOpacity={0.45}
            />
          ))}
        </g>
      ))}
      <path
        d={`M${BED.left} 18V${BED.top + BED.height}H${BED.left + BED.width}V18`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line
        x1={middle}
        y1={BED.top + BED.height}
        x2={middle}
        y2={GLASS.top + 20}
        stroke={hue(DYE_HUE)}
        strokeOpacity={0.12 + blue * out}
        strokeWidth={4}
      />
      <rect
        x={middle - 28}
        y={GLASS.top + 14}
        width={56}
        height={GLASS.height - 14}
        fill={hue(DYE_HUE)}
        fillOpacity={0.06 + blue * out}
      />
      <path
        d={`M${middle - 28} ${GLASS.top}v${GLASS.height}h56v${-GLASS.height}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={middle} y={326} fontSize={14} textAnchor="middle" className="fill-current">
        {s("out")}
      </text>
    </g>
  );
}

/** The charcoal's wall laid out on a football pitch, as far as it reaches; more than one stays one. */
function Pitch({ pitches }: { pitches: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, top, width, height } = PITCH;
  const n = pitches < 0.01 ? `< ${formatNumber(0.01, 2, locale)}` : formatNumber(pitches, digitsFor(pitches), locale);
  const box = { deep: (width * 16.5) / 105, high: (height * 40.3) / 68 };
  return (
    <g>
      <text x={left} y={14} fontSize={14} className="fill-current">
        {t("experiments.activecarbon.scene.pitches", { n })}
      </text>
      <rect
        x={left}
        y={top}
        width={width * Math.min(1, pitches)}
        height={height}
        fill={hue(PITCH_HUE)}
        fillOpacity={0.5}
      />
      <g fill="none" stroke="currentColor" strokeOpacity={0.7}>
        <rect x={left} y={top} width={width} height={height} />
        <line x1={left + width / 2} y1={top} x2={left + width / 2} y2={top + height} />
        <circle cx={left + width / 2} cy={top + height / 2} r={(width * 9.15) / 105} />
        <rect x={left} y={top + (height - box.high) / 2} width={box.deep} height={box.high} />
        <rect x={left + width - box.deep} y={top + (height - box.high) / 2} width={box.deep} height={box.high} />
      </g>
    </g>
  );
}

/** The slits that fit into the window: where each begins and ends, px. */
function slits(poreNm: number, wallNm: number): [number, number][] {
  const foot = PORES.top + PORES.height;
  const found: [number, number][] = [];
  let y = PORES.top + Math.min((wallNm / 2) * PORES.perNm, PORES.edge);
  while (y < foot) {
    found.push([y, y + poreNm * PORES.perNm]);
    y += (poreNm + wallNm) * PORES.perNm;
  }
  return found;
}

/** A look into a grain, to scale: carbon, slits, and the dye lying flat on the walls. */
function Pores({ filter, f, taken }: { filter: Filter; f: FilterFigures; taken: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, top, width, height, perNm } = PORES;
  const foot = top + height;
  const thick = MOLECULE.thick * perNm;
  const across = Math.floor(width / MOLECULE.place);
  const walls = slits(filter.pore_nm, f.wall_nm).flatMap(([from, to]) => [from, to - thick]);
  const covered = f.cover * taken;
  return (
    <g>
      <text x={left} y={14} fontSize={14} className="fill-current">
        {t("experiments.activecarbon.scene.pores", {
          nm: formatNumber(filter.pore_nm, digitsFor(filter.pore_nm), locale),
        })}
      </text>
      <rect x={left} y={top} width={width} height={height} fill="currentColor" fillOpacity={0.55} />
      {slits(filter.pore_nm, f.wall_nm).map(([from, to]) => (
        <rect
          key={from}
          x={left}
          y={from}
          width={width}
          height={Math.min(to, foot) - from}
          fill="var(--bg-surface-2)"
        />
      ))}
      {walls.flatMap((y, wall) =>
        y + thick > foot
          ? []
          : Array.from({ length: across }, (_, i) => i)
              // The golden ratio scatters the places evenly, whatever share of them is taken.
              .filter((i) => ((wall * across + i + 1) * 0.618034) % 1 < covered)
              .map((i) => (
                <rect
                  key={`${wall} ${i}`}
                  x={left + 1.5 + i * MOLECULE.place}
                  y={y}
                  width={MOLECULE.long * perNm}
                  height={thick}
                  rx={2.5}
                  fill={hue(DYE_HUE)}
                />
              )),
      )}
      <line x1={left} y1={foot + 12} x2={left + 2 * perNm} y2={foot + 12} stroke="currentColor" strokeWidth={2} />
      <text x={left + 2 * perNm + 6} y={foot + 16} fontSize={13} className="fill-current">
        {`${formatNumber(2, 0, locale)} nm`}
      </text>
    </g>
  );
}

/** The blue that comes out over the water that ran: the whole faint, bold as far as now. */
function Curve({ filter, f, filled, out }: { filter: Filter; f: FilterFigures; filled: number; out: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.activecarbon.scene.${key}`, o);
  const { left, right, top, bottom, points } = CURVE;
  const span = SPAN * f.full_l;
  const x = (litres: number) => left + (litres / span) * (right - left);
  const y = (share: number) => bottom - share * (bottom - top);
  const curve = useMemo(
    () => Array.from({ length: points + 1 }, (_, i) => (SPAN * i) / points).map((at) => [at, moment(filter, at, 1)[0]]),
    [filter, points],
  );
  const line = (list: number[][]) =>
    list.map(([at, v]) => `${x(at * f.full_l).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const step = roundStep(span);
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  const ticks = Array.from({ length: Math.floor(span / step + 1e-9) + 1 }, (_, i) => i * step);
  const now = filled * f.full_l;
  const litres = (v: number) => formatNumber(v, digitsFor(span), locale);
  return (
    <g>
      <text x={left} y={top - 10} fontSize={14} className="fill-current">
        {s("blue")}
      </text>
      <text x={right} y={top - 10} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
        {`${litres(now)} L`}
      </text>
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={left - 5} y={y(share) + 4} fontSize={13} textAnchor="end" className="fill-current">
          {formatNumber(100 * share, 0, locale)}
        </text>
      ))}
      {ticks.map((at) => (
        <text key={at} x={x(at)} y={bottom + 14} fontSize={13} textAnchor="middle" className="fill-current">
          {formatNumber(at, digits, locale)}
        </text>
      ))}
      <text x={right} y={SCENE.height - 5} fontSize={13} textAnchor="end" className="fill-current">
        {s("water")}
      </text>
      {x(f.clean_l) - left > CURVE.room && (
        <>
          <line x1={x(f.clean_l)} y1={top} x2={x(f.clean_l)} y2={bottom} stroke="currentColor" strokeOpacity={0.4} />
          <text x={x(f.clean_l) - 6} y={top + 14} fontSize={14} textAnchor="end" className="fill-current">
            {s("clean", { l: formatNumber(f.clean_l, digitsFor(f.clean_l), locale) })}
          </text>
        </>
      )}
      <polyline points={line(curve)} fill="none" stroke={hue(DYE_HUE)} strokeOpacity={0.4} strokeWidth={2} />
      <polyline
        points={line([...curve.filter(([at]) => at < filled), [filled, out]])}
        fill="none"
        stroke={hue(DYE_HUE)}
        strokeWidth={4}
      />
      <circle cx={x(now)} cy={y(out)} r={5} fill={hue(DYE_HUE)} stroke="currentColor" />
    </g>
  );
}

/** The filter once `filled` times the water that would fill it has run. */
export function FilterView({ filter, filled }: { filter: Filter; filled: number }) {
  const { t } = useTranslation();
  const f = useMemo(() => figures(filter), [filter]);
  const layers = layersOf(filter, filled);
  const out = moment(filter, filled, 1)[0];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.activecarbon.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Bed filter={filter} layers={layers} out={out} />
      <Pitch pitches={f.pitches} />
      <Pores filter={filter} f={f} taken={layers.reduce((sum, v) => sum + v, 0) / layers.length} />
      <Curve filter={filter} f={f} filled={filled} out={out} />
    </svg>
  );
}

const CHART = { width: 320, height: 200, left: 38, right: 308, top: 26, base: 162, m2: 2000, mg: 1100 };

/** Six measured carbons, the dye each holds over its surface, and the line of one layer of molecules. */
export function LayerChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.activecarbon.chart.${key}`);
  const x = (m2: number) => CHART.left + (m2 / CHART.m2) * (CHART.right - CHART.left);
  const y = (mg: number) => CHART.base - (mg / CHART.mg) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.activecarbon.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 500, 1000].map((mg) => (
        <text key={mg} x={CHART.left - 4} y={y(mg) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(mg, 0, locale)}
        </text>
      ))}
      {[0, 500, 1000, 1500, 2000].map((m2) => (
        <text
          key={m2}
          x={x(m2)}
          y={CHART.base + 13}
          fontSize={9}
          textAnchor={m2 === CHART.m2 ? "end" : "middle"}
          className="fill-current"
        >
          {formatNumber(m2, 0, locale)}
        </text>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(CHART.m2)} y2={y(layerMgG(CHART.m2))} stroke={hue(DYE_HUE)} strokeWidth={2} />
      {CARBONS.map(([m2, mg]) => (
        <circle key={m2} cx={x(m2)} cy={y(mg)} r={3.5} fill={hue(PITCH_HUE)} stroke="currentColor" />
      ))}
      <text x={x(1200)} y={y(790)} fontSize={9} textAnchor="end" className="fill-current">
        {c("carbons")}
      </text>
      <text x={x(1080)} y={y(330)} fontSize={9} className="fill-current">
        {c("layer")}
      </text>
      <text x={4} y={13} fontSize={9} className="fill-current">
        {c("dye")}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={9} textAnchor="end" className="fill-current">
        {c("surface")}
      </text>
    </svg>
  );
}
