/**
 * The text below the hydrogen store's play: `HydrogenstoreModel`, `HydrogenstoreComputed`, `HydrogenstoreTrick`.
 * The page holds the state and the play, `hydrogenstore-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BackBars, BuildChart } from "./hydrogenstore-views";
import { figures, type Setup } from "./simulate/hydrogenstore";

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.hydrogenstore.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.hydrogenstore.${key}`),
    symbol,
    trip: symbol(String.raw`\eta`, "eta"),
    build: symbol("B", "B", "$/kW"),
    hours: symbol("h", "h", "h"),
    fills: symbol("n", "n"),
    rate: symbol("r", "r"),
  };
}

export function HydrogenstoreModel() {
  const { p, symbol, trip, build, hours, fills, rate } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\eta = \frac{\eta_\mathrm{u}^2\;H\,\eta_\mathrm{z}}{H/\eta_\mathrm{e} + w}`}
        reads={p("model.trip")}
        symbols={[
          trip,
          symbol(String.raw`\eta_\mathrm{u}`, "etau"),
          symbol("H", "H", "kWh/kg"),
          symbol(String.raw`\eta_\mathrm{z}`, "etaz"),
          symbol(String.raw`\eta_\mathrm{e}`, "etae"),
          symbol("w", "w", "kWh/kg"),
        ]}
      />
      <Equation
        tex={String.raw`B = a + b\,h`}
        reads={p("model.build")}
        symbols={[build, symbol("a", "a", "$/kW"), symbol("b", "b", "$/kWh"), hours]}
      />
      <Equation
        tex={String.raw`c = \frac{r\,B}{n\,h} + \frac{p}{\eta}`}
        reads={p("model.cost")}
        symbols={[symbol("c", "c", "$/kWh"), rate, build, fills, hours, symbol("p", "p", "$/kWh"), trip]}
      />
    </>
  );
}

export function HydrogenstoreComputed() {
  const { p, symbol, trip, hours, fills, rate } = useWords();
  return (
    <>
      <p>{p("computed.numbers")}</p>
      <Equation
        tex={String.raw`r = \frac{i}{1 - (1 + i)^{-N}}`}
        reads={p("computed.rate")}
        symbols={[rate, symbol("i", "i"), symbol("N", "N")]}
      />
      <Equation
        tex={String.raw`n \le \frac{8766\ \mathrm{h}}{h + h/\eta}`}
        reads={p("computed.fills")}
        symbols={[fills, hours, trip]}
      />
      <p>{p("computed.search")}</p>
      <p>{p("computed.report")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HydrogenstoreTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const shown = useMemo(() => start && figures(start), [start]);
  const link = (exhibit: "electrolysis" | "fuelcell" | "reservoir" | "lithium") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BackBars shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.back_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.steps")}</p>
      <p>{p("sweet.why")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BuildChart setup={start} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.build_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.lull")}</p>
      <p>{p("sweet.when")}</p>
      <p>
        {p("sweet.electrolysis")} {link("electrolysis")}
      </p>
      <p>
        {p("sweet.fuelcell")} {link("fuelcell")}
      </p>
      <p>
        {p("sweet.reservoir")} {link("reservoir")}
      </p>
      <p>
        {p("sweet.lithium")} {link("lithium")}
      </p>
    </>
  );
}
