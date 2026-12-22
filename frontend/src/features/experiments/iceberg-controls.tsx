/**
 * The controls of the page "Why mountains have roots": the sliders of the thing
 * afloat (`IcebergSliders`) and its figures (`IcebergTiles`). The state is the
 * page's (`iceberg-page.tsx`), what follows from it `iceberg-setup.ts`'s.
 */

import { useTranslation } from "react-i18next";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { HIGHEST, sunkOf, timeOf, type Setup } from "./iceberg-setup";
import { blockFigures, sheetFigures, type Block, type Sheet } from "./simulate/iceberg";

/** The density sliders' ends, kg/m³: ice from snowy to clear, water from a lake to
 *  the saltiest sea, the crust's rocks and the mantle's. */
const DENSITY = {
  berg: { own: [830, 920], under: [1000, 1030] },
  mountain: { own: [2600, 2900], under: [3100, 3400] },
} as const;
const LOWEST = { berg: 1, mountain: 100 } as const;
const ICE_M = { lowest: 0, highest: 4000 } as const;
const WIDTH_KM = { lowest: 500, highest: 4000 } as const;
/** The mantle's viscosity in units of 10²⁰ Pa·s. */
const VISCOSITY = { lowest: 1, highest: 20, unit: 1e20 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Decimals for three figures of a value, at most three. */
const digitsFor = (v: number) => clamp(2 - Math.floor(Math.log10(Math.abs(v) || 1)), 0, 3);

/** An iceberg's or a mountain's height and the two densities. */
function BlockSliders({
  thing,
  block,
  onBlock,
}: {
  thing: "berg" | "mountain";
  block: Block;
  onBlock: (b: Block) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceberg.play.${key}`);
  const berg = thing === "berg";
  const per = berg ? 1 : 1000;
  const { own, under } = DENSITY[thing];
  const density = (key: "density" | "under", [lowest, highest]: readonly [number, number]) => (
    <SliderField
      label={p(`${key}_${thing}`)}
      unit="kg/m³"
      value={block[key]}
      min={lowest}
      max={highest}
      step={berg ? 1 : 10}
      digits={0}
      hint={p(`${key}_${thing}_hint`)}
      onChange={(v) => onBlock({ ...block, [key]: clamp(v, lowest, highest) })}
    />
  );
  return (
    <>
      <SliderField
        label={p(`height_${thing}`)}
        unit={berg ? "m" : "km"}
        value={block.height_m / per}
        min={LOWEST[thing] / per}
        max={HIGHEST[thing] / per}
        step={berg ? 1 : 0.1}
        digits={berg ? 0 : 1}
        hint={p(`height_${thing}_hint`)}
        onChange={(v) => onBlock({ ...block, height_m: clamp(v * per, LOWEST[thing], HIGHEST[thing]) })}
      />
      {density("density", own)}
      {density("under", under)}
    </>
  );
}

/** The ice's thickness, how wide it lies and how tough the mantle under it is. */
function SheetSliders({ sheet, onSheet }: { sheet: Sheet; onSheet: (s: Sheet) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceberg.play.${key}`);
  return (
    <>
      <SliderField
        label={p("ice")}
        unit="m"
        value={sheet.ice_m}
        min={ICE_M.lowest}
        max={ICE_M.highest}
        step={100}
        digits={0}
        hint={p("ice_hint")}
        onChange={(v) => onSheet({ ...sheet, ice_m: clamp(v, ICE_M.lowest, ICE_M.highest) })}
      />
      <SliderField
        label={p("width")}
        unit="km"
        value={sheet.width_km}
        min={WIDTH_KM.lowest}
        max={WIDTH_KM.highest}
        step={100}
        digits={0}
        hint={p("width_hint")}
        onChange={(v) => onSheet({ ...sheet, width_km: clamp(v, WIDTH_KM.lowest, WIDTH_KM.highest) })}
      />
      <SliderField
        label={p("viscosity")}
        unit="10²⁰ Pa·s"
        value={sheet.viscosity / VISCOSITY.unit}
        min={VISCOSITY.lowest}
        max={VISCOSITY.highest}
        step={0.5}
        digits={1}
        hint={p("viscosity_hint")}
        onChange={(v) =>
          onSheet({ ...sheet, viscosity: clamp(v, VISCOSITY.lowest, VISCOSITY.highest) * VISCOSITY.unit })
        }
      />
    </>
  );
}

/** The sliders of the thing afloat. A new setting is a new block at rest: nothing cut yet;
 *  the land keeps its years since the ice, so that one can look for today's rise. */
export function IcebergSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  if (setup.thing === "sheet") {
    return <SheetSliders sheet={setup.sheet} onSheet={(sheet) => onSetup({ ...setup, sheet })} />;
  }
  const { thing } = setup;
  return (
    <BlockSliders
      thing={thing}
      block={setup[thing]}
      onBlock={(block) => onSetup({ ...setup, [thing]: block, cut: 0, from: 0, years: 0 })}
    />
  );
}

/** The figures of the thing afloat, as it lies now. */
export function IcebergTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iceberg.play.${key}`);
  const tile = (key: string, value: number, unit: string, digits = digitsFor(value)) => ({
    key,
    label: p(`${key}_tile`),
    value,
    digits,
    unit,
  });
  const time = tile("time", timeOf(setup), p("years"), 0);
  if (setup.thing === "sheet") {
    const f = sheetFigures(setup.sheet, setup.melted ? setup.years : 0);
    const rate = setup.melted ? f.rate_mm_a : 0;
    return (
      <Figures
        tiles={[
          tile("dent", f.dent_m, "m", 0),
          tile("risen", f.risen_m, "m", 0),
          tile("left", f.left_m, "m", 0),
          tile("rate", rate, p("per_year"), 1),
          time,
        ]}
      />
    );
  }
  const berg = setup.thing === "berg";
  const block = setup[setup.thing];
  const f = blockFigures(block);
  const sunk = sunkOf(setup);
  const length = (key: string, metres: number) => tile(key, berg ? metres : metres / 1000, berg ? "m" : "km");
  const tiles = [
    length("above", block.height_m - sunk),
    length("below", f.root_m + sunk),
    tile("share", f.below_percent, "%", 1),
    length("whole", f.whole_m),
  ];
  const deep = [tile("foot", f.crust_foot_km, "km", 1), tile("crust", f.crust_km, "km", 1), time];
  return <Figures tiles={berg ? tiles : [...tiles, ...deep]} />;
}
