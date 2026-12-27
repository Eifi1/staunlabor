/**
 * The text below the play about petrol and batteries: `BatterycarModel`, `BatterycarComputed`, `BatterycarTrick`.
 * The page holds the state and the play, `batterycar-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { KiloBars } from "./batterycar-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Setup } from "./simulate/batterycar";

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.batterycar.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.batterycar.${key}`),
    symbol,
    battery: symbol(String.raw`m_\mathrm{A}`, "mA", "kg"),
    way: symbol("s", "s", "m"),
    air: symbol("F", "F", "N"),
    drag: symbol("c", "c"),
    gravity: symbol("g", "g", "m/s²"),
    rest: symbol("M", "M", "kg"),
    energy: symbol("w", "w", "J/kg"),
    share: symbol(String.raw`\eta`, "eta"),
  };
}

export function BatterycarModel() {
  const { p, symbol, battery, way, air, drag, gravity, rest, energy, share } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m_\mathrm{A} = \frac{s\,(F + c\,g\,M)}{w\,\eta - s\,c\,g}`}
        reads={p("model.battery")}
        symbols={[battery, way, air, drag, gravity, rest, energy, share]}
      />
      <Equation
        tex={String.raw`s_\mathrm{max} = \frac{w\,\eta}{c\,g}`}
        reads={p("model.furthest")}
        symbols={[symbol(String.raw`s_\mathrm{max}`, "smax", "m"), energy, share, drag, gravity]}
      />
      <Equation
        tex={String.raw`m_\mathrm{B} = \left(M + \frac{F}{c\,g}\right)\left(e^{\frac{s\,c\,g}{w\,\eta}} - 1\right)`}
        reads={p("model.fuel")}
        symbols={[symbol(String.raw`m_\mathrm{B}`, "mB", "kg"), rest, air, drag, gravity, way, energy, share]}
      />
    </>
  );
}

export function BatterycarComputed() {
  const { p, symbol, air } = useWords();
  return (
    <>
      <p>{p("computed.numbers")}</p>
      <Equation
        tex={String.raw`F = \tfrac{1}{2}\,\varrho\,A\,v^2`}
        reads={p("computed.air")}
        symbols={[air, symbol(String.raw`\varrho`, "rho", "kg/m³"), symbol("A", "A", "m²"), symbol("v", "v", "m/s")]}
      />
      <p>{p("computed.vehicles")}</p>
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BatterycarTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const shown = useMemo(() => start && figures(start), [start]);
  const link = (exhibit: "cruising" | "recuperation" | "lithium" | "engine") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <KiloBars setup={start} shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.kilo_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.engine")}</p>
      <p>{p("sweet.itself")}</p>
      <p>{p("sweet.plane")}</p>
      <p>{p("sweet.real")}</p>
      <p>
        {p("sweet.cruising")} {link("cruising")}
      </p>
      <p>
        {p("sweet.recuperation")} {link("recuperation")}
      </p>
      <p>
        {p("sweet.lithium")} {link("lithium")}
      </p>
      <p>
        {p("sweet.engine_link")} {link("engine")}
      </p>
    </>
  );
}
