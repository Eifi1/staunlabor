/**
 * The drawings of the page of the silver atoms between the magnets: `SceneView`, `PlateView`,
 * `DensityChart`, `AngleChart`.
 *
 * Apart from `spin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `spin-sections.tsx` the text below it, and this file the
 * drawings. Every place and share drawn is the port's (`simulate/spin.ts`); in the scene the
 * way aside is drawn some thousand times too large, on the plate it is to scale.
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  angles,
  density,
  HALF_LENGTH_MM,
  STRIP_MM,
  upShare,
  type Flight,
  type Kind,
  type Setup,
  type SpinFigures,
} from "./simulate/spin";
import { STAGE, VIEW_FRAME } from "./stage";

const UP_HUE = 0;
const DOWN_HUE = 4;
const ARROWS_HUE = 1;

/** The scene in its own units: how wide a magnet is, how far behind it the beams end, by how
 *  much the middle atom is drawn aside there, and the most any atom is. */
const SCENE = { width: 560, height: 300, magnet: 84, behind: 42, aside: 34, most: 62 };
/** Where the magnets begin, for one, two and three of them, and the first one's height. */
const STARTS: Record<number, readonly number[]> = { 1: [200], 2: [140, 276], 3: [88, 224, 360] };
/** The middle atom's way aside with 1922's data, mm: drawn as `SCENE.aside`. */
const MIDDLE_MM = 0.0963;

const startOf = (magnets: number, k: number) => STARTS[magnets][k];
const axisOf = (magnets: number, k: number) => 172 + 17 * (magnets - 1) - SCENE.aside * k;
const endOf = (magnets: number, k: number) => startOf(magnets, k) + SCENE.magnet + SCENE.behind;

/** How far aside, as a share of the whole, an atom is at `x` past the magnet's start: a
 *  parabola in the magnet, straight on behind it. */
function bend(x: number): number {
  if (x <= 0) return 0;
  const u = x / SCENE.magnet;
  return u < 1 ? (u * u) / 2 : Math.min(1, u - 0.5);
}

const px = (mm: number) => Math.min(SCENE.most, Math.max(-SCENE.most, (mm / MIDDLE_MM) * SCENE.aside));

/** Where an atom is, `share` of the way through the scene; past the end of its way, there. */
function placeOf(flight: Flight, magnets: number, share: number): readonly [number, number] {
  const x = Math.min(52 + share * (endOf(magnets, magnets - 1) - 52), endOf(magnets, flight.magnet - 1));
  let y = axisOf(magnets, 0);
  for (let k = 0; k < flight.magnet; k += 1) {
    const last = k === flight.magnet - 1;
    const aside =
      last && flight.place_mm !== null ? px(flight.place_mm) : last && !flight.up ? -SCENE.aside : SCENE.aside;
    y -= aside * bend(x - startOf(magnets, k));
  }
  return [x, y];
}

/** A beam from a magnet's start to where it ends, `aside` px there. */
function beam(magnets: number, k: number, aside: number): string {
  const x0 = startOf(magnets, k);
  return Array.from({ length: 22 }, (_, i) => i * 6)
    .map((x) => `${x0 + x},${(axisOf(magnets, k) - aside * bend(x)).toFixed(1)}`)
    .join(" ");
}

/** A magnet from the side, its two poles over and under the beam, and over it the dial: which
 *  way its arrow points, seen along the beam. */
function Magnet({ x, axis, angle }: { x: number; axis: number; angle: number }) {
  const locale = useLocale();
  const middle = x + SCENE.magnet / 2;
  const turn = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.sin(turn), -Math.cos(turn)];
  const [cx, cy] = [middle - 14, axis - 78];
  const tip = [cx + 16 * dx, cy + 16 * dy];
  return (
    <>
      {[axis - 50, axis + 34].map((y) => (
        <rect key={y} x={x} y={y} width={SCENE.magnet} height={16} rx={2} fill="currentColor" fillOpacity={0.45} />
      ))}
      <circle cx={cx} cy={cy} r={20} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={cx - 14 * dx}
        y1={cy - 14 * dy}
        x2={cx + 8 * dx}
        y2={cy + 8 * dy}
        stroke="currentColor"
        strokeWidth={3}
      />
      <path
        d={`M${tip[0]},${tip[1]} L${cx + 5 * dx - 6 * dy},${cy + 5 * dy + 6 * dx} L${cx + 5 * dx + 6 * dy},${cy + 5 * dy - 6 * dx} Z`}
        fill="currentColor"
      />
      <text x={cx + 26} y={cy + 6} fontSize={17} className="fill-current">
        {`${formatNumber(angle, 0, locale)}°`}
      </text>
    </>
  );
}

/** The shares of all atoms that reach the end of the beams, in words with their colour. */
function BeamShare({ x, y, share, anchor = "start" }: { x: number; y: number; share: number; anchor?: string }) {
  const locale = useLocale();
  const percent = 100 * share;
  return (
    <text x={x} y={y} fontSize={17} textAnchor={anchor as "start" | "middle"} className="fill-current">
      {`${formatNumber(percent, Math.abs(percent - Math.round(percent)) < 0.05 ? 0 : 1, locale)} %`}
    </text>
  );
}

/** The bins of the heap on the plate, px. */
const BIN = 6;

/** What has landed on the plate, seen from the side: a heap that grows to the right. An atom
 *  drawn further aside than the plate reaches is left out: at its edge it would look like a line. */
function Heap({ landed, x, axis }: { landed: readonly Flight[]; x: number; axis: number }) {
  const hue = useChartHue();
  const bins = new Map<number, number>();
  for (const { place_mm } of landed) {
    if (place_mm === null || Math.abs(px(place_mm)) === SCENE.most) continue;
    const bin = Math.round(px(place_mm) / BIN);
    bins.set(bin, (bins.get(bin) ?? 0) + 1);
  }
  const most = Math.max(12, ...bins.values());
  return (
    <>
      {[...bins].map(([bin, count]) => (
        <rect
          key={bin}
          x={x + 2}
          y={axis - bin * BIN - BIN / 2}
          width={(34 * count) / most}
          height={BIN - 1}
          fill={bin === 0 ? "currentColor" : hue(bin > 0 ? UP_HUE : DOWN_HUE)}
        />
      ))}
    </>
  );
}

/**
 * The beam from the side: the oven, the slit, one to three magnets, the beam against the arrow
 * stopped behind all but the last, the plate at the end with what has landed so far.
 */
export function SceneView({
  setup,
  shown,
  landed,
  flying,
}: {
  setup: Setup;
  shown: SpinFigures;
  landed: readonly Flight[];
  /** The atoms on their way, each with how far it is, 0 to 1. */
  flying: readonly { flight: Flight; share: number }[];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = setup.magnets;
  const turned = angles(setup);
  const plate = endOf(n, n - 1);
  const plateAxis = axisOf(n, n - 1);
  const aside = px(shown.deflection_mm);
  const first = axisOf(n, 0);
  /** The share of all atoms that reaches magnet `k`. */
  const reaching = (k: number) => shown.shares.slice(0, k).reduce((all, share) => all * share, 1);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spin.view_scene", { n })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={24} fontSize={17} className="fill-current">
        {`${t("experiments.spin.scene.atoms")} →`}
      </text>
      <rect x={8} y={first - 20} width={40} height={40} rx={4} fill={hue(ARROWS_HUE)} fillOpacity={0.7} />
      <text x={8} y={first + 42} fontSize={17} className="fill-current">
        {t("experiments.spin.scene.oven")}
      </text>
      <path d={`M66,${first - 22} v18 M66,${first + 4} v18`} stroke="currentColor" strokeWidth={4} />
      <line x1={48} y1={first} x2={startOf(n, 0)} y2={first} stroke="currentColor" strokeWidth={2} />
      {turned.map((angle, k) => {
        const last = k === n - 1;
        const reach = reaching(k);
        const [up, down] = [reach * shown.shares[k], reach * (1 - shown.shares[k])];
        const far = last ? aside : SCENE.aside;
        const [x, axis] = [endOf(n, k), axisOf(n, k)];
        return (
          <g key={k}>
            <Magnet x={startOf(n, k)} axis={axis} angle={angle} />
            {last && setup.kind === "arrows" ? (
              <polygon
                points={`${beam(n, k, far)} ${beam(n, k, -far).split(" ").reverse().join(" ")}`}
                fill="currentColor"
                fillOpacity={0.25}
              />
            ) : (
              <>
                {up > 0.0005 && (
                  <polyline points={beam(n, k, far)} fill="none" stroke={hue(UP_HUE)} strokeWidth={1 + 5 * up} />
                )}
                {down > 0.0005 && (
                  <polyline points={beam(n, k, -far)} fill="none" stroke={hue(DOWN_HUE)} strokeWidth={1 + 5 * down} />
                )}
              </>
            )}
            {!last && (
              <>
                <rect x={x - 3} y={axis + SCENE.aside - 12} width={7} height={24} fill="currentColor" />
                <line
                  x1={x}
                  y1={axis - SCENE.aside}
                  x2={startOf(n, k + 1)}
                  y2={axis - SCENE.aside}
                  stroke={hue(UP_HUE)}
                  strokeWidth={1 + 5 * up}
                />
                <BeamShare x={x} y={axis + SCENE.aside + 30} share={down} anchor="middle" />
              </>
            )}
          </g>
        );
      })}
      <line x1={plate} y1={plateAxis - 68} x2={plate} y2={plateAxis + 68} stroke="currentColor" strokeWidth={3} />
      <Heap landed={landed} x={plate} axis={plateAxis} />
      <BeamShare x={plate + 8} y={plateAxis - 76} share={shown.plate_up} />
      <BeamShare x={plate + 8} y={plateAxis + 88} share={shown.plate_down} />
      <text x={plate} y={plateAxis + 112} fontSize={17} textAnchor="middle" className="fill-current">
        {t("experiments.spin.scene.plate")}
      </text>
      {flying.map(({ flight, share }, i) => {
        const [x, y] = placeOf(flight, n, share);
        return <circle key={i} cx={x} cy={y} r={3.5} fill="currentColor" />;
      })}
    </svg>
  );
}

/** The plate in its own units: 200 to a millimetre, round, what falls outside not drawn. */
const PLATE = { width: 360, height: 244, cx: 122, cy: 122, r: 112, perMm: 200 };

/** A dot's place along the slit, −1 to 1, even and always the same for the same atom. */
const along = (i: number) => 2 * ((i * 0.6180339887498949) % 1) - 1;

/** The dots as one path of round points, for atoms with or against the arrow. */
function dots(landed: readonly Flight[], up: boolean): string {
  const out: string[] = [];
  landed.forEach(({ place_mm, up: with_ }, i) => {
    if (place_mm === null || with_ !== up) return;
    const [x, y] = [along(i) * HALF_LENGTH_MM * PLATE.perMm, -place_mm * PLATE.perMm];
    if (Math.hypot(x, y) < PLATE.r - 3) out.push(`M${x.toFixed(1)},${y.toFixed(1)}h0`);
  });
  return out.join("");
}

/**
 * The plate seen along the beam, to scale: a dot for every atom that landed, turned with the
 * last magnet; dashed, the strip in which all would land without a gradient.
 */
export const PlateView = memo(function PlateView({
  landed,
  angle,
  counts,
}: {
  landed: readonly Flight[];
  angle: number;
  counts: { up: number; down: number; middle: number };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r, perMm } = PLATE;
  const w = (key: string) => t(`experiments.spin.plate.${key}`);
  const half = HALF_LENGTH_MM * perMm;
  const rows = [
    { key: "up", count: counts.up, colour: hue(UP_HUE) },
    { key: "down", count: counts.down, colour: hue(DOWN_HUE) },
    { key: "middle", count: counts.middle, colour: "none" },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLATE.width} ${PLATE.height}`}
      role="img"
      aria-label={t("experiments.spin.view_plate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <g transform={`translate(${cx},${cy}) rotate(${angle})`}>
        <path d={dots(landed, true)} stroke={hue(UP_HUE)} strokeWidth={2.6} strokeLinecap="round" />
        <path d={dots(landed, false)} stroke={hue(DOWN_HUE)} strokeWidth={2.6} strokeLinecap="round" />
        <rect
          x={-half}
          y={(-STRIP_MM / 2) * perMm}
          width={2 * half}
          height={STRIP_MM * perMm}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
        <path d={`M${half + 22},22 V-14`} stroke="currentColor" strokeWidth={3} />
        <path d={`M${half + 22},-24 l-6,12 h12 Z`} fill="currentColor" />
      </g>
      {rows.map(({ key, count, colour }, i) => (
        <g key={key}>
          {colour === "none" ? (
            <rect
              x={240}
              y={36 + 46 * i}
              width={12}
              height={6}
              fill="none"
              stroke="currentColor"
              strokeDasharray="3 2"
            />
          ) : (
            <circle cx={246} cy={39 + 46 * i} r={5} fill={colour} />
          )}
          <text x={257} y={43 + 46 * i} fontSize={11.5} className="fill-current">
            {w(key)}
          </text>
          <text x={257} y={60 + 46 * i} fontSize={15} className="fill-current">
            {formatNumber(count, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={240} y1={208} x2={240 + 0.1 * perMm} y2={208} stroke="currentColor" strokeWidth={2} />
      <text x={240} y={226} fontSize={11.5} className="fill-current">
        {`${formatNumber(0.1, 1, locale)} mm`}
      </text>
    </svg>
  );
});

/** The chart of what lands where: the place to the right, mm, how thickly up, % a hundredth of a mm. */
const DENSITY = { width: 320, height: 200, left: 30, right: 310, base: 166, top: 18, reach: 0.4, high: 7 };

const placeX = (mm: number) =>
  DENSITY.left + ((mm + DENSITY.reach) / (2 * DENSITY.reach)) * (DENSITY.right - DENSITY.left);
const thickY = (v: number) => DENSITY.base - (v / DENSITY.high) * (DENSITY.base - DENSITY.top);

/** How thickly the plate is covered from one side of the middle to the other: the atoms' two
 *  humps against the one hump little arrows would make, with 1922's data. */
export function DensityChart({ gradient, oven }: { gradient: number; oven: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = (kind: Kind) =>
    Array.from({ length: 161 }, (_, i) => -DENSITY.reach + i * 0.005)
      .map((mm) => `${placeX(mm).toFixed(1)},${thickY(density(kind, mm, gradient, oven)).toFixed(1)}`)
      .join(" ");
  const kinds = [
    { kind: "arrows", colour: ARROWS_HUE },
    { kind: "atoms", colour: UP_HUE },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${DENSITY.width} ${DENSITY.height}`}
      role="img"
      aria-label={t("experiments.spin.view_density")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={DENSITY.left} y1={DENSITY.base} x2={DENSITY.right} y2={DENSITY.base} stroke="currentColor" />
      <line
        x1={placeX(0)}
        y1={DENSITY.top}
        x2={placeX(0)}
        y2={DENSITY.base}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 3"
      />
      {[-0.4, -0.2, 0, 0.2, 0.4].map((mm) => (
        <text key={mm} x={placeX(mm)} y={DENSITY.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(mm, mm === 0 ? 0 : 1, locale)}
        </text>
      ))}
      {kinds.map(({ kind, colour }, i) => (
        <g key={kind}>
          <polyline points={curve(kind)} fill="none" stroke={hue(colour)} strokeWidth={2.5} />
          <line x1={212} y1={26 + 15 * i} x2={226} y2={26 + 15 * i} stroke={hue(colour)} strokeWidth={3} />
          <text x={231} y={30 + 15 * i} fontSize={11} className="fill-current">
            {t(`experiments.spin.density.${kind}`)}
          </text>
        </g>
      ))}
      <text x={DENSITY.right} y={DENSITY.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.spin.density.axis")}
      </text>
    </svg>
  );
}

/** The chart of the chance over the angle between two magnets, %. */
const TURN = { width: 320, height: 190, left: 40, right: 308, base: 156, top: 14 };

const turnX = (deg: number) => TURN.left + (deg / 180) * (TURN.right - TURN.left);
const shareY = (share: number) => TURN.base - share * (TURN.base - TURN.top);

/** How many of the atoms that left one magnet with its arrow leave the next with its arrow, over
 *  the angle between the two. */
export function AngleChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curve = Array.from({ length: 91 }, (_, i) => 2 * i)
    .map((deg) => `${turnX(deg).toFixed(1)},${shareY(upShare(0, deg)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${TURN.width} ${TURN.height}`}
      role="img"
      aria-label={t("experiments.spin.view_angle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TURN.left} y1={TURN.base} x2={TURN.right} y2={TURN.base} stroke="currentColor" />
      <line x1={TURN.left} y1={TURN.top} x2={TURN.left} y2={TURN.base} stroke="currentColor" />
      {[0, 0.5, 1].map((share) => (
        <text
          key={share}
          x={TURN.left - 5}
          y={shareY(share) + 4}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {`${100 * share} %`}
        </text>
      ))}
      {[0, 60, 90, 120, 180].map((deg) => (
        <g key={deg}>
          <circle cx={turnX(deg)} cy={shareY(upShare(0, deg))} r={3.5} fill={hue(UP_HUE)} />
          <text x={turnX(deg)} y={TURN.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
            {`${deg}°`}
          </text>
        </g>
      ))}
      <polyline points={curve} fill="none" stroke={hue(UP_HUE)} strokeWidth={2.5} />
      <text x={TURN.right} y={TURN.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.spin.angle.axis")}
      </text>
    </svg>
  );
}
