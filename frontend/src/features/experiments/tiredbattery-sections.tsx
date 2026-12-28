/**
 * The text below the tired battery's play: `TiredbatteryModel`, `TiredbatteryComputed`, `TiredbatteryTrick`.
 *
 * Apart from `tiredbattery-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tiredbattery-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/tiredbattery";
import { VoltageChart } from "./tiredbattery-views";

const REST = String.raw`V_0`;
const TEST = String.raw`P_\text{T}`;
const UNDER = String.raw`V_\text{T}`;
const MOST = String.raw`P_\text{max}`;
const LEAST = String.raw`V_\text{min}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tiredbattery.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.tiredbattery.${key}`), symbol };
}

export function TiredbatteryModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`V = V_0 - r\,I`}
        reads={p("model.drop")}
        symbols={[symbol("V", "V", "V"), symbol(REST, "V0", "V"), symbol("r", "r", "Ω"), symbol("I", "I", "A")]}
      />
      <Equation
        tex={String.raw`P = V\,I = V_0\,I - r\,I^2`}
        reads={p("model.power")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("V", "V", "V"),
          symbol("I", "I", "A"),
          symbol(REST, "V0", "V"),
          symbol("r", "r", "Ω"),
        ]}
      />
      <Equation
        tex={String.raw`P_\text{max} = \frac{V_\text{min}\,(V_0 - V_\text{min})}{r}`}
        reads={p("model.most")}
        symbols={[
          symbol(MOST, "Pmax", "W"),
          symbol(LEAST, "Vmin", "V"),
          symbol(REST, "V0", "V"),
          symbol("r", "r", "Ω"),
        ]}
      />
      <p>{p("model.cold")}</p>
      <p>{p("model.chemistry")}</p>
    </>
  );
}

export function TiredbatteryComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`r = \frac{(V_0 - V_\text{T})\,V_\text{T}}{P_\text{T}}`}
        reads={p("computed.inner")}
        symbols={[symbol("r", "r", "Ω"), symbol(REST, "V0", "V"), symbol(UNDER, "VT", "V"), symbol(TEST, "PT", "W")]}
      />
      <Equation
        tex={String.raw`V = \tfrac12\left(V_0 + \sqrt{V_0^2 - 4\,r\,P}\right)`}
        reads={p("computed.under")}
        symbols={[symbol("V", "V", "V"), symbol(REST, "V0", "V"), symbol("r", "r", "Ω"), symbol("P", "P", "W")]}
      />
      <p>{p("computed.hours")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, the two voltages over the charge, and how long the clock still goes. */
export function TiredbatteryTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "voltaic" | "lithium" | "standbypower") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <VoltageChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.torch")}</p>
      <Equation
        tex={String.raw`t = \frac{Q}{I}`}
        reads={p("sweet.clock")}
        symbols={[symbol("t", "t", "h"), symbol("Q", "Q", "Ah"), symbol("I", "I", "A")]}
      />
      <p>{p("sweet.tester")}</p>
      <p>
        {p("sweet.links")} {link("voltaic")}, {link("lithium")}, {link("standbypower")}
      </p>
    </>
  );
}
