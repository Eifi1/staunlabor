/**
 * The text below the pellet's play: `UraniumpelletModel`, `UraniumpelletComputed`, `UraniumpelletTrick`.
 * The page holds the state and the play, `uraniumpellet-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { figures, type Setup } from "./simulate/uraniumpellet";
import { TimesView } from "./uraniumpellet-views";

/** The page's words, and the symbols several equations share. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.uraniumpellet.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.uraniumpellet.${key}`),
    symbol,
    mass: symbol(String.raw`m_\mathrm{U}`, "mU", "g"),
    heat: symbol("Q", "Q", "GJ"),
    burnup: symbol("B", "B", "GWd/t"),
  };
}

export function UraniumpelletModel() {
  const { p, symbol, mass, heat, burnup } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m_\mathrm{U} = w\,\rho\,\frac{\pi\,d^2\,l}{4}`}
        reads={p("model.mass")}
        symbols={[
          mass,
          symbol("w", "w"),
          symbol(String.raw`\rho`, "rho", "g/cm³"),
          symbol("d", "d", "cm"),
          symbol("l", "l", "cm"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} Q = m_\mathrm{U}\,B \\ m_\mathrm{K} = \frac{1000\,Q}{H} \end{gathered}`}
        reads={p("model.heat")}
        symbols={[heat, mass, burnup, symbol(String.raw`m_\mathrm{K}`, "mK", "kg"), symbol("H", "H", "MJ/kg")]}
      />
      <p>{p("model.plutonium")}</p>
    </>
  );
}

export function UraniumpelletComputed() {
  const { p, symbol, heat, burnup } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`s = \frac{B\,M}{N_\mathrm{A}\,E_\mathrm{S}}`}
        reads={p("computed.split")}
        symbols={[
          symbol("s", "s"),
          burnup,
          symbol("M", "M", "g/mol"),
          symbol(String.raw`N_\mathrm{A}`, "NA", "1/mol"),
          symbol(String.raw`E_\mathrm{S}`, "ES", "J"),
        ]}
      />
      <Equation
        tex={String.raw`n = \frac{W}{\eta\,Q}`}
        reads={p("computed.household")}
        symbols={[symbol("n", "n"), symbol("W", "W", "GJ"), symbol(String.raw`\eta`, "eta"), heat]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.hundred")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function UraniumpelletTrick({ start }: { start: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const shown = useMemo(() => start && figures(start), [start]);
  const link = (exhibit: "binding" | "reactor" | "coolingtower") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.why")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TimesView shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.steps")}</p>
      <p>{p("sweet.tonne")}</p>
      <p>{p("sweet.rest")}</p>
      <p>
        {p("sweet.binding")} {link("binding")}
      </p>
      <p>
        {p("sweet.reactor")} {link("reactor")}
      </p>
      <p>
        {p("sweet.coolingtower")} {link("coolingtower")}
      </p>
    </>
  );
}
