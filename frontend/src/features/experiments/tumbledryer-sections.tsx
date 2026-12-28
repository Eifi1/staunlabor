/**
 * The text below the tumble dryer page's play: `TumbledryerModel`, `TumbledryerComputed`, `TumbledryerTrick`.
 *
 * Apart from `tumbledryer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tumbledryer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PerLitreChart } from "./tumbledryer-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.tumbledryer.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.tumbledryer.${key}`), symbol };
}

export function TumbledryerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`Q = m\,h`}
        reads={p("model.vapour")}
        symbols={[symbol("Q", "Q", "J"), symbol("m", "m", "kg"), symbol("h", "h", "J/kg")]}
      />
      <Equation
        tex={String.raw`\frac{E}{m} = \frac{v^2}{2}`}
        reads={p("model.fling")}
        symbols={[symbol("E", "Ek", "J"), symbol("m", "m_out", "kg"), symbol("v", "v", "m/s")]}
      />
      <p>{p("model.motor")}</p>
      <p>{p("model.dryers")}</p>
      <p>{p("model.pump")}</p>
    </>
  );
}

export function TumbledryerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.water")}</p>
      <Equation
        tex={String.raw`m = w\,M`}
        reads={p("computed.left")}
        symbols={[symbol("m", "m", "kg"), symbol("w", "w"), symbol("M", "M", "kg")]}
      />
      <p>{p("computed.spin")}</p>
      <Equation
        tex={String.raw`e = \frac{E}{w\,M\left(g_1 + \tfrac12 g_{1/2}\right)}`}
        reads={p("computed.cycle")}
        symbols={[
          symbol("e", "e", "J/kg"),
          symbol("E", "E", "J"),
          symbol("w", "w_cycle"),
          symbol("M", "M_rated", "kg"),
          symbol("g_1", "g1"),
          symbol(String.raw`g_{1/2}`, "g2"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} h &= \frac{1}{\mu}\bigl(50.09 \\ &\quad - 0.9298\,\tau \\ &\quad - 65.19\,\tau^2\bigr) \end{aligned}`}
        reads={p("computed.heat")}
        symbols={[
          symbol("h", "h", "kJ/g"),
          symbol(String.raw`\mu`, "mu", "g/mol"),
          symbol(String.raw`\tau`, "tau", "1000 K"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, the energy a litre by each way, and what the faster spin spares. */
export function TumbledryerTrick() {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "spindryer" | "heatpump" | "claycooler") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PerLitreChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.half")}</p>
      <Equation
        tex={String.raw`\Delta E = \Delta m\,(e_\text{d} - e_\text{s})`}
        reads={p("sweet.saved")}
        symbols={[
          symbol(String.raw`\Delta E`, "dE", "J"),
          symbol(String.raw`\Delta m`, "dm", "kg"),
          symbol(String.raw`e_\text{d}`, "ed", "J/kg"),
          symbol(String.raw`e_\text{s}`, "es", "J/kg"),
        ]}
      />
      <p>{p("sweet.line")}</p>
      <p>
        {p("sweet.links")} {link("spindryer")}, {link("heatpump")}, {link("claycooler")}
      </p>
    </>
  );
}
