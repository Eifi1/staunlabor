/**
 * The text below the beta decay's play: `BetadecayModel`, `BetadecayComputed`, `BetadecayTrick`.
 *
 * Apart from `betadecay-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `betadecay-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { HeatView } from "./betadecay-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures } from "./simulate/betadecay";

/** Radium E, the nucleus of the experiment of 1927, whatever the reader has chosen above. */
const RADIUM = figures({ nucleus: "radium", partner: "shared", mass_ev: 0, seed: 1 });

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.betadecay.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.betadecay.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The balance, the spectrum, the nucleus's pull and the end. */
export function BetadecayModel() {
  const { p, symbol } = useWords();
  const electron = symbol("T", "T", "keV");
  const whole = symbol("E_0", "E0", "keV");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`E_0 = T + E_\nu`}
        reads={p("model.balance")}
        symbols={[whole, electron, symbol(String.raw`E_\nu`, "Enu", "keV")]}
      />
      <p>{p("model.balance_numbers")}</p>
      <p>{p("model.room")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N(T) &= C\,F\,p\,W\,(E_0 - T)^2 \\ W &= 1 + \frac{T}{m_e c^2}, \quad p = \sqrt{W^2 - 1} \end{aligned}`}
        reads={p("model.spectrum")}
        symbols={[
          symbol("N", "N"),
          electron,
          whole,
          symbol("C", "C"),
          symbol("F", "F"),
          symbol("p", "p"),
          symbol("W", "W"),
          symbol("m_e c^2", "rest", "keV"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} F &= 4\,(2pR)^{2\gamma - 2}\,e^{\pi\eta}\,\frac{|\Gamma(\gamma + i\eta)|^2}{\Gamma(2\gamma + 1)^2} \\ \gamma &= \sqrt{1 - (\alpha Z)^2}, \quad \eta = \frac{\alpha Z W}{p} \end{aligned}`}
        reads={p("model.fermi")}
        symbols={[
          symbol("F", "F"),
          symbol("p", "p"),
          symbol("W", "W"),
          symbol("R", "R"),
          symbol("Z", "Z"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol(String.raw`\eta`, "eta"),
          symbol(String.raw`\Gamma`, "Gamma"),
          symbol("i", "i"),
        ]}
      />
      <p>{p("model.end")}</p>
      <Equation
        tex={String.raw`K = \sqrt{\varepsilon\,\sqrt{\varepsilon^2 - m^2}}, \qquad \varepsilon = E_0 - T`}
        reads={p("model.kurie")}
        symbols={[
          symbol("K", "K", "eV"),
          symbol(String.raw`\varepsilon`, "eps", "eV"),
          symbol("m", "m", "eV"),
          symbol("E_0", "E0", "eV"),
          symbol("T", "T", "eV"),
        ]}
      />
      <p>{p("model.katrin")}</p>
    </>
  );
}

export function BetadecayComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\frac{\int_0^{T} N(T')\,\mathrm{d}T'}{\int_0^{E_0} N(T')\,\mathrm{d}T'} = u`}
        reads={p("computed.draw")}
        symbols={[
          symbol("T", "T", "keV"),
          symbol("T'", "Tp", "keV"),
          symbol("N", "N"),
          symbol("E_0", "E0", "keV"),
          symbol("u", "u"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BetadecayTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <HeatView shown={RADIUM} />
        <figcaption className="text-center text-caption text-muted">{p("heat.caption")}</figcaption>
      </figure>
      <p>{p("sweet.letter")}</p>
      <Linked text={p("sweet.neutrino")} exhibit="neutrino" />
      <Linked text={p("sweet.decay")} exhibit="decay" />
    </>
  );
}
