/**
 * The drawings on the gas that swallows heat: `MoleculeView`, `GlowChart`, `ModesView`.
 *
 * Apart from `carbondioxide-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `carbondioxide-sections.tsx` the text below it. Every number drawn is the port's (`simulate/carbondioxide.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CARBON_U,
  glow,
  OXYGEN_U,
  WAVELENGTH_UM,
  WIDTH_CM,
  type Light,
  type LightFigures,
  type Mode,
  type ModeKey,
  type Molecule,
  type Swing,
} from "./simulate/carbondioxide";
import { STAGE, VIEW_FRAME } from "./stage";

const OXYGEN_HUE = 4;
const NITROGEN_HUE = 1;
const LIGHT_HUE = 2;
const CHARGE_HUE = 3;

/** The scene in its own units: the molecule's middle, units a picometre, the two dials. */
const SCENE = { width: 560, height: 260, cx: 280, cy: 168, perPm: 1.15, ball: 25, dialY: 52, dialR: 40, dialX: 58 };
/** From the middle to an outer atom at rest, pm: carbon dioxide's bond (116.3, Wikipedia), and for N₂ and O₂ a drawing's length. */
const REST_PM = { three: 116.3, two: 58 } as const;
/** The charge's arrow: as long as this for the largest shift, debye, and the shorter ones drawn out by the square root. */
const CHARGE = { longest: 34, debye: 3.3 } as const;

/** An arrow from the middle of a dial, its head as long as the arrow allows. */
function DialArrow({ x, y, dx, dy, colour }: { x: number; y: number; dx: number; dy: number; colour: string }) {
  const long = Math.hypot(dx, dy);
  if (long < 1) return <circle cx={x} cy={y} r={2.5} fill={colour} />;
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(9, long * 0.6);
  const [bx, by] = [x + dx - ux * head, y + dy - uy * head];
  const half = head * 0.5;
  return (
    <g>
      <line x1={x} y1={y} x2={bx} y2={by} stroke={colour} strokeWidth={3} />
      <polygon
        points={`${x + dx},${y + dy} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`}
        fill={colour}
      />
    </g>
  );
}

function Ball({ x, y, r, colour, name }: { x: number; y: number; r: number; colour: string; name: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface-2)" />
      <circle cx={x} cy={y} r={r} fill={colour} fillOpacity={0.3} stroke={colour} strokeWidth={2} />
      <text x={x} y={y + r * 0.28} fontSize={r * 0.76} fontWeight={600} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Where the atoms are, pm from the middle, up positive: the weights leave the molecule's centre of mass where it is. */
function places(molecule: Molecule, swung: Swing) {
  if (molecule === "n2" || molecule === "o2") {
    const x = REST_PM.two + swung.bond / 2;
    return { left: [-x, 0], middle: null, right: [x, 0] } as const;
  }
  const carbon = CARBON_U[molecule];
  const oxygenPart = carbon / (carbon + 2 * OXYGEN_U);
  const [ox, oy] = [swung.along * oxygenPart, swung.across * oxygenPart];
  const reach = REST_PM.three + swung.bond;
  return {
    left: [ox - reach, oy],
    middle: [ox - swung.along, oy - swung.across],
    right: [ox + reach, oy],
  } as const;
}

/**
 * The molecule at this moment, `femtoseconds` after the light began: its atoms as balls, as far apart as the scale has them; at
 * the top left the light's field, at the top right the way the positive charge has shifted. The oxygen atoms are the negative
 * ends, so the field pushes them against its arrow: the engine counts their way, hence the two minus signs.
 */
export function MoleculeView({
  light,
  shown,
  swung,
  femtoseconds,
}: {
  light: Light;
  shown: LightFigures;
  swung: Swing;
  femtoseconds: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.carbondioxide.scene.${key}`);
  const { left, middle, right } = places(light.molecule, swung);
  const at = ([x, y]: readonly [number, number]) => [SCENE.cx + SCENE.perPm * x, SCENE.cy - SCENE.perPm * y] as const;
  const [ends, core] = [[at(left), at(right)], middle ? at(middle) : null];
  const outer = light.molecule === "n2" ? "N" : "O";
  const outerColour = hue(outer === "N" ? NITROGEN_HUE : OXYGEN_HUE);
  const field = -Math.cos(2 * Math.PI * shown.terahertz * 1e-3 * femtoseconds) * 30 * Math.SQRT1_2;
  const [px, py] = [-swung.charge_along, -swung.charge_across];
  const shift = Math.hypot(px, py);
  const longer = shift > 0 ? (CHARGE.longest * Math.min(1, Math.sqrt(shift / CHARGE.debye))) / shift : 0;
  const far = SCENE.width - SCENE.dialX;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.carbondioxide.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[SCENE.dialX, far].map((x) => (
        <circle key={x} cx={x} cy={SCENE.dialY} r={SCENE.dialR} fill="none" stroke="currentColor" strokeOpacity={0.4} />
      ))}
      <DialArrow x={SCENE.dialX} y={SCENE.dialY} dx={field} dy={-field} colour={hue(LIGHT_HUE)} />
      <DialArrow x={far} y={SCENE.dialY} dx={px * longer} dy={-py * longer} colour={hue(CHARGE_HUE)} />
      <text x={SCENE.dialX + SCENE.dialR + 8} y={24} fontSize={14} className="fill-current">
        {word("field")}
      </text>
      <text x={far - SCENE.dialR - 8} y={SCENE.dialY + 32} fontSize={14} textAnchor="end" className="fill-current">
        {word("charge")}
      </text>
      {ends.map(([x, y], i) => {
        const [tx, ty] = core ?? ends[1 - i];
        return [-5, 5].map((off) => (
          <line
            key={`${i}${off}`}
            x1={x}
            y1={y + off}
            x2={tx}
            y2={ty + off}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeWidth={3}
          />
        ));
      })}
      {core && (
        <Ball
          x={core[0]}
          y={core[1]}
          r={SCENE.ball}
          colour="currentColor"
          name={light.molecule === "c13o2" ? "¹³C" : "C"}
        />
      )}
      {ends.map(([x, y], i) => (
        <Ball key={i} x={x} y={y} r={SCENE.ball} colour={outerColour} name={outer} />
      ))}
      {shown.note && (
        <text
          x={SCENE.cx}
          y={SCENE.height - 12}
          fontSize={15}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {t(`experiments.carbondioxide.play.modes.${shown.note}`)}
        </text>
      )}
    </svg>
  );
}

/** The chart's frame, in its own units, and the marks along its logarithmic axis, µm. */
const CHART = { width: 320, height: 182, left: 14, right: 306, base: 144, top: 40 };
const TICKS_UM = [3, 5, 10, 20, 30];

/**
 * The ground's glow over the wavelength, and in it the molecule's notes: filled where the swing moves the charge and the
 * molecule takes heat out, dashed where it does not. The triangle under the axis is the light that is set.
 */
export function GlowChart({ light, shown }: { light: Light; shown: LightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = WAVELENGTH_UM;
  const x = (um: number) => CHART.left + (Math.log(um / low) / Math.log(high / low)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const word = (key: string) => t(`experiments.carbondioxide.glow.${key}`);
  const here = x(light.wavelength_um);
  const band = (mode: Mode) => {
    const [from, to] = [1e4 / (mode.wavenumber_cm + WIDTH_CM / 2), 1e4 / (mode.wavenumber_cm - WIDTH_CM / 2)];
    const top = [from, mode.wavelength_um, to].map((um) => `${x(um)},${y(glow(um, light.celsius))}`).join(" ");
    return `${x(from)},${CHART.base} ${top} ${x(to)},${CHART.base}`;
  };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.carbondioxide.view_glow")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={CHART.left} y={12} fontSize={10} className="fill-current">
        {word("up")}
      </text>
      {shown.modes.map((mode) => (
        <g key={mode.key}>
          {mode.charge_e > 0 && <polygon points={band(mode)} fill={hue(CHARGE_HUE)} />}
          <line
            x1={x(mode.wavelength_um)}
            y1={CHART.top - 10}
            x2={x(mode.wavelength_um)}
            y2={CHART.base}
            stroke={mode.charge_e > 0 ? hue(CHARGE_HUE) : "currentColor"}
            strokeDasharray={mode.charge_e > 0 ? undefined : "3 3"}
          />
          <text x={x(mode.wavelength_um)} y={CHART.top - 13} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(mode.wavelength_um, mode.wavelength_um < 10 ? 2 : 1, locale)}
          </text>
        </g>
      ))}
      <polyline
        points={shown.curve.map(([um, share]) => `${x(um).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(LIGHT_HUE)}
        strokeWidth={2}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polygon
        points={`${here},${CHART.base + 1} ${here - 5},${CHART.base + 10} ${here + 5},${CHART.base + 10}`}
        className="fill-current"
      />
      {TICKS_UM.map((um) => (
        <text key={um} x={x(um)} y={CHART.base + 21} fontSize={10} textAnchor="middle" className="fill-current">
          {um}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={10} textAnchor="end" className="fill-current">
        {word("along")}
      </text>
    </svg>
  );
}

/** The four swings' drawing in its own units: a row's height, the atoms' places, the charge's arrow, the words. */
const ROWS = { width: 320, row: 48, atoms: [24, 62, 100], r: 11, step: 17, charge: 140, words: 162 };
/** Which way the atoms go in each swing (left, middle, right; right and up positive), and the positive charge with them. */
const MOVES: { key: ModeKey; atoms: [number, number][]; charge: [number, number] | null }[] = [
  {
    key: "bend",
    atoms: [
      [0, 1],
      [0, -1],
      [0, 1],
    ],
    charge: [0, -1],
  },
  {
    key: "against",
    atoms: [
      [1, 0],
      [-1, 0],
      [1, 0],
    ],
    charge: [-1, 0],
  },
  {
    key: "in_step",
    atoms: [
      [-1, 0],
      [0, 0],
      [1, 0],
    ],
    charge: null,
  },
  {
    key: "pair",
    atoms: [
      [-1, 0],
      [1, 0],
    ],
    charge: null,
  },
];

/** The four ways to swing side by side: where each atom is going, and whether the charge goes anywhere with it. */
export function ModesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.carbondioxide.${key}`);
  return (
    <svg
      viewBox={`0 0 ${ROWS.width} ${ROWS.row * MOVES.length + 4}`}
      role="img"
      aria-label={word("view_modes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MOVES.map(({ key, atoms, charge }, row) => {
        const y = ROWS.row * row + ROWS.row / 2 + 2;
        const pair = atoms.length === 2;
        const xs = pair ? [ROWS.atoms[0] + 19, ROWS.atoms[2] - 19] : ROWS.atoms;
        return (
          <g key={key}>
            <line
              x1={xs[0]}
              y1={y}
              x2={xs[xs.length - 1]}
              y2={y}
              stroke="currentColor"
              strokeWidth={3}
              strokeOpacity={0.5}
            />
            {atoms.map(([dx, dy], i) => (
              <g key={i}>
                <circle cx={xs[i]} cy={y} r={ROWS.r} fill="var(--bg-surface-2)" />
                <circle
                  cx={xs[i]}
                  cy={y}
                  r={ROWS.r}
                  fill={pair || i !== 1 ? hue(OXYGEN_HUE) : "currentColor"}
                  fillOpacity={0.35}
                />
                {(dx !== 0 || dy !== 0) && (
                  <DialArrow x={xs[i]} y={y} dx={dx * ROWS.step} dy={-dy * ROWS.step} colour="currentColor" />
                )}
              </g>
            ))}
            {charge ? (
              <DialArrow
                x={ROWS.charge - charge[0] * 11}
                y={y + charge[1] * 11}
                dx={charge[0] * 22}
                dy={-charge[1] * 22}
                colour={hue(CHARGE_HUE)}
              />
            ) : (
              <circle cx={ROWS.charge} cy={y} r={4} fill={hue(CHARGE_HUE)} />
            )}
            <text x={ROWS.words} y={y - 3} fontSize={11} fontWeight={600} className="fill-current">
              {word(`modes_view.${key}`)}
            </text>
            <text x={ROWS.words} y={y + 12} fontSize={10} className="fill-current">
              {word(charge ? "modes_view.moves" : "modes_view.stays")}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
