/**
 * The controls of the page "How old is Ötzi?": whose carbon and how it is counted
 * (`CarbonChoices`), the sliders (`CarbonSliders`) and the figures (`CarbonTiles`).
 * The state is the page's (`carbon-page.tsx`), what follows from it `carbon-setup.ts`'s.
 */

import { useTranslation } from "react-i18next";
import { ToggleGroup } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import { PEOPLE, sampleOf, WAYS, type Setup } from "./carbon-setup";
import { ageOf, atomsIn, METHODS, oldest, shareIn, STEPS, type Dated, type Run } from "./simulate/carbon";
import { SIDE } from "./stage";

const AGE = { lowest: 0, highest: 60_000 } as const;
const GRAMS = { lowest: 0.1, highest: 5 } as const;
const FRESH = { lowest: 0, highest: 5 } as const;
/** The accelerator's sample, g. */
const TARGET_G = 0.001;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Another sample or another way to count is a new measurement. */
type Change = (next: Partial<Setup>) => void;

/** Whose carbon is counted, and whether its decays or its atoms. */
export function CarbonChoices({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.carbon.play.${key}`);
  return (
    <div className={`${SIDE.top} space-y-3`}>
      <ToggleGroup
        label={p("who")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.who}
        onChange={(v: string) => onChange({ who: PEOPLE.find((one) => one === v) ?? setup.who })}
        options={PEOPLE.map((one) => ({ value: one, label: p(`who_${one}`) }))}
      />
      <ToggleGroup
        label={p("method")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.method}
        onChange={(v: string) => onChange({ method: WAYS.find((one) => one === v) ?? setup.method })}
        options={WAYS.map((one) => ({ value: one, label: p(`method_${one}`) }))}
      />
    </div>
  );
}

export function CarbonSliders({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.carbon.play.${key}`);
  return (
    <>
      {setup.who === "own" && (
        <SliderField
          label={p("age")}
          unit={p("years")}
          value={setup.age}
          min={AGE.lowest}
          max={AGE.highest}
          step={500}
          digits={0}
          hint={p("age_hint")}
          onChange={(v) => onChange({ age: clamp(v, AGE.lowest, AGE.highest) })}
        />
      )}
      {setup.method === "decays" && (
        <SliderField
          label={p("grams")}
          unit="g"
          value={setup.grams}
          min={GRAMS.lowest}
          max={GRAMS.highest}
          step={0.1}
          digits={1}
          hint={p("grams_hint")}
          onChange={(v) => onChange({ grams: clamp(v, GRAMS.lowest, GRAMS.highest) })}
        />
      )}
      <SliderField
        label={p("fresh")}
        unit="%"
        value={setup.fresh_percent}
        min={FRESH.lowest}
        max={FRESH.highest}
        step={0.1}
        digits={1}
        hint={p("fresh_hint")}
        onChange={(v) => onChange({ fresh_percent: clamp(v, FRESH.lowest, FRESH.highest) })}
      />
    </>
  );
}

/** What has been counted, what it says, and what this way of counting can say at all. */
export function CarbonTiles({ setup, counted, dated }: { setup: Setup; counted: Run; dated: Dated | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.carbon.play.${key}`);
  const years = p("years");
  const sample = sampleOf(setup);
  const method = METHODS[setup.method];
  const none = setup.lab || setup.steps === 0;
  const has = dated !== null && dated.kind !== "nothing" && dated.kind !== "older";
  const millions = atomsIn(method.by_mass ? setup.grams : TARGET_G, 1) / 1e6;
  // Three digits: the engine's activity is no better known.
  const atoms = Number(millions.toPrecision(3));
  const tiles = [
    { key: "counts", value: none ? null : counted.counts[setup.steps], digits: 0 },
    { key: "blanks", value: none ? null : counted.blanks[setup.steps], digits: 0 },
    { key: "share", value: dated ? 100 * Math.max(0, dated.share) : null, digits: 1, unit: "%" },
    { key: "age", value: has ? dated.age : null, digits: 0, unit: years },
    { key: "error", value: has ? dated.age_error : null, digits: 0, unit: years },
    { key: "limit", value: oldest(sample, method, setup.lab ? STEPS : setup.steps || STEPS), digits: 0, unit: years },
    { key: "atoms", value: atoms, digits: atoms < 100 ? 1 : 0, unit: p("million") },
  ];
  if (setup.fresh_percent > 0 && !sample.dead) {
    const young = sample.age - ageOf(shareIn(sample));
    tiles.push({ key: "young", value: young, digits: 0, unit: years });
  }
  return <Figures tiles={tiles.map((tile) => ({ ...tile, label: p(`${tile.key}_tile`) }))} />;
}
