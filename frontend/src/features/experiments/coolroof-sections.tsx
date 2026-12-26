/**
 * The text below the cool roof's play: `CoolroofModel`, `CoolroofComputed`, `CoolroofTrick`.
 *
 * Apart from `coolroof-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `coolroof-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SpectrumChart } from "./coolroof-views";
import { exhibitEntry } from "./exhibits";
import type { Roof } from "./simulate/coolroof";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.coolroof.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.coolroof.${key}`), symbol };
}

/** The symbols more than one formula names. */
function useSymbols() {
  const { symbol } = useWords();
  return {
    roof: symbol("T", "T", "K"),
    air: symbol("T_a", "Ta", "K"),
    reflects: symbol("R", "R"),
    emits: symbol(String.raw`\varepsilon`, "eps"),
    sky: symbol(String.raw`\varepsilon_\text{sky}`, "sky"),
    sun: symbol("G", "G", "W/m²"),
    sigma: symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
    airHeat: symbol("h", "h", "W/(m²·K)"),
  };
}

export function CoolroofModel() {
  const { p, symbol } = useWords();
  const { roof, air, reflects, emits, sky, sun, sigma, airHeat } = useSymbols();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (1-R)\,G + \varepsilon\,\varepsilon_\text{sky}\,\sigma T_a^4 \\ {} + h\,(T_a - T) = \varepsilon\,\sigma T^4 \end{gathered}`}
        reads={p("model.balance")}
        symbols={[reflects, sun, emits, sky, sigma, air, airHeat, roof]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\varepsilon_\text{sky} = 0.727 + 0.0060\,T_d`}
        reads={p("model.sky")}
        symbols={[sky, symbol("T_d", "Td", "°C")]}
      />
      <p>{p("model.damp")}</p>
      <Equation
        tex={String.raw`R_\text{min} = 1 - \frac{\varepsilon\,(1-\varepsilon_\text{sky})\,\sigma T_a^4}{G}`}
        reads={p("model.least")}
        symbols={[symbol(String.raw`R_\text{min}`, "Rmin"), emits, sky, sigma, air, sun]}
      />
      <p>{p("model.wind")}</p>
    </>
  );
}

export function CoolroofComputed() {
  const { p, symbol } = useWords();
  const { airHeat } = useSymbols();
  return (
    <>
      <p>{p("computed.solve")}</p>
      <Equation
        tex={String.raw`h = \begin{cases} 8.3 + 2.5\,v & \text{(1)} \\ 2.5 + 2.0\,v & \text{(2)} \end{cases}`}
        reads={p("computed.air")}
        symbols={[airHeat, symbol("v", "v", "m/s")]}
      />
      <p>{p("computed.day")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CoolroofTrick({ roof }: { roof: Roof | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "greenhouse" | "claycooler") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {roof && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SpectrumChart roof={roof} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.both")}</p>
      <p>{p("sweet.wind")}</p>
      <p>
        {p("sweet.greenhouse")} {link("greenhouse")}
      </p>
      <p>
        {p("sweet.clay")} {link("claycooler")}
      </p>
    </>
  );
}
